import "server-only";

import { randomBytes } from "node:crypto";

import { and, count, eq, inArray, isNotNull, isNull, notExists, sql, type SQL } from "drizzle-orm";

import { siteConfig } from "@/config/site";
import { db } from "@/db";
import { checkInPass, hackathon, phase, registration, team, user } from "@/db/schema";
import { createEmailOutboxStore } from "@/lib/server/email-outbox-store";

import { ConsoleError } from "./action";
import { inRoundCondition } from "./participants";

/** Round key for events checked in as a whole (no submission rounds, or the whole event). */
export const EVENT_ROUND = "event";

const TOKEN = /^[A-Za-z0-9_-]{32}$/;

export function validPassToken(token: string) {
  return TOKEN.test(token);
}

export function passUrl(token: string) {
  return `${siteConfig.url}/pass/${token}`;
}

/** Who should hold a pass for the round: active, approved, and (for a round) in it. */
async function eligible(hackathonId: string, roundKey: string): Promise<SQL> {
  const base = and(
    eq(registration.hackathonId, hackathonId),
    eq(registration.status, "registered"),
    eq(registration.review, "approved"),
  )!;
  if (roundKey === EVENT_ROUND) return base;
  const inRound = await inRoundCondition(hackathonId, roundKey);
  if (!inRound) throw new ConsoleError("That round no longer exists.");
  return and(base, inRound)!;
}

const hasPass = (hackathonId: string, roundKey: string) =>
  sql`exists (select 1 from ${checkInPass} p where p.hackathon_id = ${hackathonId} and p.round_key = ${roundKey} and p.registration_id = ${registration.id})`;

export async function passStats(hackathonId: string, roundKey: string) {
  const [[people], [passes]] = await Promise.all([
    db
      .select({ value: count() })
      .from(registration)
      .where(await eligible(hackathonId, roundKey)),
    db
      .select({
        total: count(),
        emailed: sql<number>`count(${checkInPass.emailedAt})`.mapWith(Number),
        checkedIn: sql<number>`count(${checkInPass.checkedInAt})`.mapWith(Number),
      })
      .from(checkInPass)
      .where(and(eq(checkInPass.hackathonId, hackathonId), eq(checkInPass.roundKey, roundKey))),
  ]);
  return {
    eligible: people?.value ?? 0,
    passes: passes?.total ?? 0,
    emailed: passes?.emailed ?? 0,
    checkedIn: passes?.checkedIn ?? 0,
  };
}

/**
 * Makes the round's passes match who is in it: a fresh unique token for everyone eligible
 * without one, and unused passes withdrawn from people no longer eligible. Passes already
 * used at the desk are kept as the record of arrival.
 */
export async function generatePasses(hackathonId: string, roundKey: string) {
  const who = await eligible(hackathonId, roundKey);
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`checkin-pass:${hackathonId}:${roundKey}`}, 0))`,
    );
    const missing = await tx
      .select({ id: registration.id })
      .from(registration)
      .where(and(who, sql`not ${hasPass(hackathonId, roundKey)}`));
    if (missing.length)
      await tx
        .insert(checkInPass)
        .values(
          missing.map((r) => ({
            token: randomBytes(24).toString("base64url"),
            hackathonId,
            roundKey,
            registrationId: r.id,
          })),
        )
        .onConflictDoNothing();
    const removed = await tx
      .delete(checkInPass)
      .where(
        and(
          eq(checkInPass.hackathonId, hackathonId),
          eq(checkInPass.roundKey, roundKey),
          isNull(checkInPass.checkedInAt),
          notExists(
            tx
              .select({ id: registration.id })
              .from(registration)
              .where(and(who, eq(registration.id, checkInPass.registrationId))),
          ),
        ),
      )
      .returning({ id: checkInPass.id });
    return { created: missing.length, removed: removed.length };
  });
}

/**
 * Emails each pass in the round that hasn't been sent yet (still-eligible holders only), as
 * essential event mail with the QR inline and a link to the pass page. Sending again only
 * reaches passes created since. With `registrationIds`, emails exactly those holders'
 * passes, sending again to anyone who already got theirs.
 */
export async function emailPasses(
  hackathonId: string,
  roundKey: string,
  organizationId: string | undefined,
  registrationIds?: string[],
) {
  const who = await eligible(hackathonId, roundKey);
  const [event] = await db
    .select({ title: hackathon.title, slug: hackathon.slug })
    .from(hackathon)
    .where(eq(hackathon.id, hackathonId));
  if (!event) throw new ConsoleError("Event not found.");
  const round =
    roundKey === EVENT_ROUND
      ? null
      : (
          await db
            .select({ title: phase.title })
            .from(phase)
            .where(and(eq(phase.id, roundKey), eq(phase.hackathonId, hackathonId)))
        )[0];
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`checkin-pass:${hackathonId}:${roundKey}`}, 0))`,
    );
    const pending = await tx
      .select({
        id: checkInPass.id,
        token: checkInPass.token,
        emailedAt: checkInPass.emailedAt,
        email: user.email,
        name: user.name,
      })
      .from(checkInPass)
      .innerJoin(registration, eq(registration.id, checkInPass.registrationId))
      .innerJoin(user, eq(user.id, registration.userId))
      .where(
        and(
          eq(checkInPass.hackathonId, hackathonId),
          eq(checkInPass.roundKey, roundKey),
          registrationIds
            ? inArray(checkInPass.registrationId, registrationIds.length ? registrationIds : [""])
            : isNull(checkInPass.emailedAt),
          who,
        ),
      );
    if (!pending.length) return 0;
    const label = round ? `${event.title} · ${round.title}` : event.title;
    const queued = await createEmailOutboxStore(tx).enqueue(
      pending.map((p) => ({
        to: p.email,
        // A deliberate resend is a new message; the first send stays deduplicated.
        deduplicationKey: p.emailedAt
          ? `checkin-pass:${p.id}:${Date.now()}`
          : `checkin-pass:${p.id}`,
        context: {
          purpose: "service" as const,
          template: "checkin-pass" as const,
          eventId: hackathonId,
          eventTitle: event.title,
          eventSlug: event.slug,
          ...(organizationId ? { organizationId } : {}),
          relationship: "registered" as const,
          qrUrl: `${siteConfig.url}/api/passes/${p.token}/qr`,
          actionUrl: passUrl(p.token),
          actionLabel: "Open your entry pass",
        },
        subject: `Your entry pass: ${label}`,
        text: `Hi ${p.name},\n\nHere is your entry pass for ${label}. Show this QR code at the check-in desk; it's unique to you, so please don't share it.\n\nIf the image doesn't load, open your pass with the button below.`,
      })),
    );
    await tx
      .update(checkInPass)
      .set({ emailedAt: new Date() })
      .where(
        inArray(
          checkInPass.id,
          pending.map((p) => p.id),
        ),
      );
    return queued;
  });
}

export const HOLDERS_PAGE = 50;

/** Everyone who should hold a pass in the round, with where their pass stands. */
export async function passHolders(hackathonId: string, roundKey: string, page = 1) {
  const who = await eligible(hackathonId, roundKey);
  const pass = and(
    eq(checkInPass.registrationId, registration.id),
    eq(checkInPass.hackathonId, hackathonId),
    eq(checkInPass.roundKey, roundKey),
  );
  return db
    .select({
      id: registration.id,
      name: user.name,
      email: user.email,
      teamName: team.name,
      hasPass: sql<boolean>`${checkInPass.id} is not null`.mapWith(Boolean),
      emailedAt: checkInPass.emailedAt,
      checkedInAt: checkInPass.checkedInAt,
    })
    .from(registration)
    .innerJoin(user, eq(user.id, registration.userId))
    .leftJoin(team, eq(team.id, registration.teamId))
    .leftJoin(checkInPass, pass)
    .where(who)
    .orderBy(sql`lower(${user.name})`)
    .limit(HOLDERS_PAGE)
    .offset((Math.max(1, page) - 1) * HOLDERS_PAGE);
}

/** Registration ids of everyone in the round, for "select all" across pages. */
export async function passHolderIds(hackathonId: string, roundKey: string) {
  const rows = await db
    .select({ id: registration.id })
    .from(registration)
    .where(await eligible(hackathonId, roundKey))
    .limit(5000);
  return rows.map((r) => r.id);
}

/** One pass with what the pass page and desk need. */
export async function findPass(token: string) {
  if (!validPassToken(token)) return null;
  const [row] = await db
    .select({
      id: checkInPass.id,
      token: checkInPass.token,
      roundKey: checkInPass.roundKey,
      checkedInAt: checkInPass.checkedInAt,
      hackathonId: checkInPass.hackathonId,
      registrationId: registration.id,
      registrationStatus: registration.status,
      review: registration.review,
      name: user.name,
      email: user.email,
      organisation: registration.organisation,
      teamName: team.name,
      eventTitle: hackathon.title,
      eventSlug: hackathon.slug,
      roundTitle: phase.title,
    })
    .from(checkInPass)
    .innerJoin(registration, eq(registration.id, checkInPass.registrationId))
    .innerJoin(user, eq(user.id, registration.userId))
    .innerJoin(hackathon, eq(hackathon.id, checkInPass.hackathonId))
    .leftJoin(team, eq(team.id, registration.teamId))
    .leftJoin(
      phase,
      and(eq(phase.id, checkInPass.roundKey), eq(phase.hackathonId, checkInPass.hackathonId)),
    )
    .where(eq(checkInPass.token, token));
  return row ?? null;
}

/** Marks a scanned pass as used (and the person as arrived), or undoes it. */
export async function checkInWithPass(hackathonId: string, token: string, undo: boolean) {
  const pass = await findPass(token);
  if (!pass || pass.hackathonId !== hackathonId) throw new ConsoleError("This pass isn't valid.");
  if (undo) {
    await db.update(checkInPass).set({ checkedInAt: null }).where(eq(checkInPass.id, pass.id));
    return "Check-in undone";
  }
  if (pass.registrationStatus !== "registered" || pass.review !== "approved")
    throw new ConsoleError("This participant isn't approved, so the pass can't be used.");
  if (pass.checkedInAt) throw new ConsoleError("This pass was already used.");
  await db.transaction(async (tx) => {
    await tx
      .update(checkInPass)
      .set({ checkedInAt: sql`coalesce(${checkInPass.checkedInAt}, now())` })
      .where(eq(checkInPass.id, pass.id));
    await tx
      .update(registration)
      .set({ checkedInAt: sql`coalesce(${registration.checkedInAt}, now())` })
      .where(eq(registration.id, pass.registrationId));
  });
  return `${pass.name} checked in`;
}

/**
 * Desk check-in by search for one round: only builders in that round can be admitted, and
 * it records their round pass (making one if passes weren't generated yet). Undo clears
 * only the round's pass; their arrival at the event stays recorded.
 */
export async function roundCheckIn(
  hackathonId: string,
  roundKey: string,
  registrationId: string,
  checkedIn: boolean,
) {
  if (!checkedIn) {
    await db
      .update(checkInPass)
      .set({ checkedInAt: null })
      .where(
        and(
          eq(checkInPass.hackathonId, hackathonId),
          eq(checkInPass.roundKey, roundKey),
          eq(checkInPass.registrationId, registrationId),
        ),
      );
    return;
  }
  const who = await eligible(hackathonId, roundKey);
  const [member] = await db
    .select({ id: registration.id })
    .from(registration)
    .where(and(who, eq(registration.id, registrationId)));
  if (!member) throw new ConsoleError("They aren't in this round, so they can't check in here.");
  await db.transaction(async (tx) => {
    await tx
      .insert(checkInPass)
      .values({
        token: randomBytes(24).toString("base64url"),
        hackathonId,
        roundKey,
        registrationId,
        checkedInAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [checkInPass.hackathonId, checkInPass.roundKey, checkInPass.registrationId],
        set: { checkedInAt: sql`coalesce(${checkInPass.checkedInAt}, now())` },
      });
    await tx
      .update(registration)
      .set({ checkedInAt: sql`coalesce(${registration.checkedInAt}, now())` })
      .where(eq(registration.id, registrationId));
  });
}

/** Whole-event desk check-in also marks the event pass, when there is one. */
export async function markEventPass(
  hackathonId: string,
  registrationId: string,
  checkedIn: boolean,
) {
  await db
    .update(checkInPass)
    .set({ checkedInAt: checkedIn ? sql`coalesce(${checkInPass.checkedInAt}, now())` : null })
    .where(
      and(
        eq(checkInPass.hackathonId, hackathonId),
        eq(checkInPass.roundKey, EVENT_ROUND),
        eq(checkInPass.registrationId, registrationId),
      ),
    );
}

/** SQL selecting when a registration used its pass for the round. */
export function roundCheckedInAt(hackathonId: string, roundKey: string) {
  return sql<Date | null>`(select p.checked_in_at from ${checkInPass} p where p.hackathon_id = ${hackathonId} and p.round_key = ${roundKey} and p.registration_id = ${registration.id})`;
}

/** SQL: the registration is in the round (always true for the whole event). */
export async function inRoundSql(hackathonId: string, roundKey: string) {
  if (roundKey === EVENT_ROUND) return sql<boolean>`true`;
  return (await inRoundCondition(hackathonId, roundKey)) ?? sql<boolean>`false`;
}

/** Latest scans in one round, for the desk. */
export async function recentPassCheckIns(hackathonId: string, roundKey: string) {
  return db
    .select({
      id: checkInPass.id,
      name: user.name,
      teamName: team.name,
      checkedInAt: checkInPass.checkedInAt,
    })
    .from(checkInPass)
    .innerJoin(registration, eq(registration.id, checkInPass.registrationId))
    .innerJoin(user, eq(user.id, registration.userId))
    .leftJoin(team, eq(team.id, registration.teamId))
    .where(
      and(
        eq(checkInPass.hackathonId, hackathonId),
        eq(checkInPass.roundKey, roundKey),
        isNotNull(checkInPass.checkedInAt),
      ),
    )
    .orderBy(sql`${checkInPass.checkedInAt} desc`)
    .limit(8);
}
