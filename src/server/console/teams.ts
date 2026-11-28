import "server-only";

import { and, asc, desc, eq, ilike, inArray, isNull, ne, or, sql } from "drizzle-orm";

import { db } from "@/db";
import { ownerKeyOf, qualifiedId } from "@/db/sql";
import { phase, registration, submission, team, track, user } from "@/db/schema";

import { ConsoleError } from "./action";
import { inRoundCondition } from "./participants";

export type TeamFilters = { q?: string; trackId?: string; size?: "incomplete" | "full" };

export async function listTeams(hackathonId: string, f: TeamFilters = {}) {
  const members =
    sql<number>`(select count(*) from ${registration} r where r.team_id = ${qualifiedId(team)} and r.status = 'registered')`.mapWith(
      Number,
    );
  const submissions =
    sql<number>`(select count(*) from ${submission} s where s.team_id = ${qualifiedId(team)})`.mapWith(
      Number,
    );
  // Each round's submission status for the team, keyed by phase id.
  const results = sql<Record<
    string,
    string
  > | null>`(select json_object_agg(s.phase_id, s.status) from ${submission} s where s.hackathon_id = ${hackathonId} and s.owner_key = ${qualifiedId(team)})`;
  const roster = sql<
    { name: string; email: string; organisation: string }[] | null
  >`(select json_agg(json_build_object('name', u.name, 'email', u.email, 'organisation', r.organisation) order by r.created_at) from ${registration} r join ${user} u on u.id = r.user_id where r.team_id = ${qualifiedId(team)} and r.status = 'registered')`;
  const rows = await db
    .select({
      id: team.id,
      name: team.name,
      inviteCode: team.inviteCode,
      createdAt: team.createdAt,
      trackId: team.trackId,
      leaderName: user.name,
      leaderEmail: user.email,
      track: track.title,
      members,
      submissions,
      results,
      roster,
    })
    .from(team)
    .innerJoin(user, eq(user.id, team.leaderId))
    .leftJoin(track, eq(track.id, team.trackId))
    .where(
      and(
        eq(team.hackathonId, hackathonId),
        f.q
          ? or(
              ilike(team.name, `%${f.q.replace(/[%_\\]/g, "")}%`),
              ilike(user.name, `%${f.q.replace(/[%_\\]/g, "")}%`),
            )
          : undefined,
        f.trackId === "none"
          ? isNull(team.trackId)
          : f.trackId
            ? eq(team.trackId, f.trackId)
            : undefined,
      ),
    )
    .orderBy(desc(team.createdAt));
  return rows;
}

/** Submission rounds, in timeline order. */
export function listRounds(hackathonId: string) {
  return db
    .select({ id: phase.id, title: phase.title })
    .from(phase)
    .where(and(eq(phase.hackathonId, hackathonId), eq(phase.acceptsSubmissions, true)))
    .orderBy(asc(phase.position), asc(phase.startsAt));
}

/** Organizer override for a team's track. */
export async function setTeamTrack(hackathonId: string, teamIds: string[], trackId: string | null) {
  if (trackId) {
    const t = await db.query.track.findFirst({
      where: and(eq(track.id, trackId), eq(track.hackathonId, hackathonId)),
    });
    if (!t) throw new ConsoleError("Pick a track from this hackathon.");
  }
  const rows = await db
    .update(team)
    .set({ trackId })
    .where(and(eq(team.hackathonId, hackathonId), inArray(team.id, teamIds)))
    .returning({ id: team.id });
  return rows.length;
}

/** Emails of every active member of the given teams. */
export async function teamMemberEmails(hackathonId: string, teamIds: string[]) {
  if (!teamIds.length) return [];
  return db
    .selectDistinct({ email: user.email, name: user.name })
    .from(registration)
    .innerJoin(user, eq(user.id, registration.userId))
    .where(
      and(
        eq(registration.hackathonId, hackathonId),
        eq(registration.status, "registered"),
        inArray(registration.teamId, teamIds),
      ),
    );
}

export type Audience = "everyone" | "approved" | "pending" | "shortlisted" | "track" | "round";

/** Who an audience means; `targetId` is the track (audience "track") or round ("round"). */
async function audienceWhere(hackathonId: string, audience: Audience, targetId?: string | null) {
  const shortlisted = sql`exists (select 1 from ${submission} s where s.hackathon_id = ${hackathonId} and s.status = 'shortlisted' and s.owner_key = ${ownerKeyOf(registration)})`;
  const round =
    audience === "round"
      ? ((await inRoundCondition(hackathonId, targetId ?? "")) ?? sql`false`)
      : undefined;
  return and(
    eq(registration.hackathonId, hackathonId),
    eq(registration.status, "registered"),
    ne(registration.review, "rejected"),
    audience === "approved"
      ? eq(registration.review, "approved")
      : audience === "pending"
        ? eq(registration.review, "pending")
        : audience === "shortlisted"
          ? shortlisted
          : audience === "track"
            ? eq(team.trackId, targetId ?? "")
            : round,
  );
}

/** Registered people an announcement reaches. */
export async function audienceRecipients(
  hackathonId: string,
  audience: Audience,
  targetId?: string | null,
) {
  return db
    .selectDistinct({ email: user.email, name: user.name })
    .from(registration)
    .innerJoin(user, eq(user.id, registration.userId))
    .leftJoin(team, eq(team.id, registration.teamId))
    .where(await audienceWhere(hackathonId, audience, targetId));
}

async function audienceCount(hackathonId: string, audience: Audience, targetId?: string) {
  const [row] = await db
    .select({ value: sql<number>`count(distinct ${registration.userId})`.mapWith(Number) })
    .from(registration)
    .leftJoin(team, eq(team.id, registration.teamId))
    .where(await audienceWhere(hackathonId, audience, targetId));
  return row?.value ?? 0;
}

/** Recipient counts per audience, for the composer. */
export async function audienceSizes(
  hackathonId: string,
  trackIds: string[],
  roundIds: string[] = [],
) {
  const audiences = ["everyone", "approved", "pending", "shortlisted"] as const;
  const [sizes, tracks, rounds] = await Promise.all([
    Promise.all(audiences.map(async (a) => [a, await audienceCount(hackathonId, a)] as const)),
    Promise.all(
      trackIds.map(async (t) => [t, await audienceCount(hackathonId, "track", t)] as const),
    ),
    Promise.all(
      roundIds.map(async (r) => [r, await audienceCount(hackathonId, "round", r)] as const),
    ),
  ]);
  return {
    ...(Object.fromEntries(sizes) as Record<(typeof audiences)[number], number>),
    tracks: Object.fromEntries(tracks) as Record<string, number>,
    rounds: Object.fromEntries(rounds) as Record<string, number>,
  };
}
