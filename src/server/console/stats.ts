import "server-only";

import { and, count, desc, eq, gte, isNull, ne, sql } from "drizzle-orm";

import { db } from "@/db";
import { ownerKeyOf, qualifiedId } from "@/db/sql";
import {
  hackathon,
  phase,
  prize,
  referralLink,
  registration,
  submission,
  team,
  user,
} from "@/db/schema";

const active = (hackathonId: string) =>
  and(eq(registration.hackathonId, hackathonId), eq(registration.status, "registered"));

export async function getDashboardStats(hackathonId: string) {
  const [h, [regs], [teams], [subs], [solo], reviews] = await Promise.all([
    db.query.hackathon.findFirst({
      where: eq(hackathon.id, hackathonId),
      columns: { views: true },
    }),
    db.select({ value: count() }).from(registration).where(active(hackathonId)),
    db.select({ value: count() }).from(team).where(eq(team.hackathonId, hackathonId)),
    db.select({ value: count() }).from(submission).where(eq(submission.hackathonId, hackathonId)),
    db
      .select({ value: count() })
      .from(registration)
      .where(and(active(hackathonId), isNull(registration.teamId))),
    db
      .select({ review: registration.review, value: count() })
      .from(registration)
      .where(active(hackathonId))
      .groupBy(registration.review),
  ]);
  const views = h?.views ?? 0;
  const participants = regs?.value ?? 0;
  const entries = (teams?.value ?? 0) + (solo?.value ?? 0);
  const submissions = subs?.value ?? 0;
  return {
    views,
    participants,
    teams: teams?.value ?? 0,
    submissions,
    // Direct links to the register page skip the view beacon, so cap at 100%.
    conversion: views ? Math.min(100, Math.round((participants / views) * 100)) : 0,
    submissionRate: entries ? Math.round((submissions / entries) * 100) : 0,
    review: Object.fromEntries(reviews.map((r) => [r.review, r.value])) as Partial<
      Record<"pending" | "approved" | "rejected", number>
    >,
  };
}

export async function getRecentRegistrations(hackathonId: string, limit = 6) {
  return db
    .select({
      id: registration.id,
      name: user.name,
      email: user.email,
      organisation: registration.organisation,
      review: registration.review,
      createdAt: registration.createdAt,
    })
    .from(registration)
    .innerJoin(user, eq(user.id, registration.userId))
    .where(active(hackathonId))
    .orderBy(desc(registration.createdAt))
    .limit(limit);
}

/** Registrations per day for the last `days` days (IST calendar days). */
export async function getRegistrationSeries(hackathonId: string, days = 30) {
  const since = new Date(Date.now() - days * 86_400_000);
  const day = sql<string>`to_char(${registration.createdAt} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`;
  const rows = await db
    .select({ day, value: count() })
    .from(registration)
    .where(and(active(hackathonId), gte(registration.createdAt, since)))
    .groupBy(day)
    .orderBy(day);
  const byDay = new Map(rows.map((r) => [r.day, r.value]));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(since.getTime() + (i + 1) * 86_400_000 + 5.5 * 3_600_000);
    const key = d.toISOString().slice(0, 10);
    return { day: key, value: byDay.get(key) ?? 0 };
  });
}

export async function getBreakdowns(hackathonId: string) {
  const [roles, orgs, referrals, phases] = await Promise.all([
    db
      .select({ key: registration.role, value: count() })
      .from(registration)
      .where(active(hackathonId))
      .groupBy(registration.role)
      .orderBy(desc(count())),
    db
      .select({ key: registration.organisation, value: count() })
      .from(registration)
      .where(active(hackathonId))
      .groupBy(registration.organisation)
      .orderBy(desc(count()))
      .limit(8),
    db
      .select({
        code: referralLink.code,
        label: referralLink.label,
        clicks: referralLink.clicks,
        registrations: count(registration.id),
      })
      .from(referralLink)
      .leftJoin(
        registration,
        and(
          eq(registration.hackathonId, referralLink.hackathonId),
          eq(registration.referral, referralLink.code),
          eq(registration.status, "registered"),
        ),
      )
      .where(eq(referralLink.hackathonId, hackathonId))
      .groupBy(referralLink.id),
    db
      .select({ id: phase.id, title: phase.title, submissions: count(submission.id) })
      .from(phase)
      .leftJoin(submission, eq(submission.phaseId, phase.id))
      .where(and(eq(phase.hackathonId, hackathonId), eq(phase.acceptsSubmissions, true)))
      .groupBy(phase.id)
      .orderBy(phase.position),
  ]);
  return { roles, orgs, referrals, phases };
}

export type AttentionItem = {
  tone: "orange" | "teal" | "neutral";
  title: string;
  href: string;
};

/** What the organizer should look at next, most urgent first. */
export async function getAttention(hackathonId: string): Promise<AttentionItem[]> {
  const h = await db.query.hackathon.findFirst({ where: eq(hackathon.id, hackathonId) });
  if (!h) return [];
  const now = new Date();
  const [[pending], [undecided], [small], [prizes], [seats]] = await Promise.all([
    db
      .select({ value: count() })
      .from(registration)
      .where(and(active(hackathonId), eq(registration.review, "pending"))),
    db
      .select({ value: count() })
      .from(submission)
      .where(and(eq(submission.hackathonId, hackathonId), eq(submission.status, "submitted"))),
    db
      .select({ value: count() })
      .from(team)
      .where(
        and(
          eq(team.hackathonId, hackathonId),
          sql`(select count(*) from ${registration} r where r.team_id = ${qualifiedId(team)} and r.status = 'registered') < ${h.teamMin}`,
        ),
      ),
    db.select({ value: count() }).from(prize).where(eq(prize.hackathonId, hackathonId)),
    db
      .select({ value: count() })
      .from(registration)
      .where(and(active(hackathonId), ne(registration.review, "rejected"))),
  ]);

  const items: AttentionItem[] = [];
  const n = (v: number, one: string, many: string) => `${v} ${v === 1 ? one : many}`;
  if (pending?.value) {
    items.push({
      tone: "orange",
      title: `${n(pending.value, "registration", "registrations")} waiting for review`,
      href: "participants?review=pending",
    });
  }
  if (undecided?.value) {
    items.push({
      tone: "orange",
      title: `${n(undecided.value, "submission needs", "submissions need")} a decision`,
      href: "submissions?status=submitted",
    });
  }
  if (h.participation === "team" && small?.value && h.endDate > now) {
    items.push({
      tone: "teal",
      title: `${n(small.value, "team is", "teams are")} below ${h.teamMin} members`,
      href: "teams?size=incomplete",
    });
  }
  const closes = h.registrationDeadline ?? h.endDate;
  const hoursLeft = (closes.getTime() - now.getTime()) / 3_600_000;
  if (h.status === "published" && !h.registrationsPaused && hoursLeft > 0 && hoursLeft < 48) {
    items.push({
      tone: "teal",
      title: `Registrations close in ${Math.max(1, Math.round(hoursLeft))} hours`,
      href: "registration",
    });
  }
  if (h.capacity && (seats?.value ?? 0) >= h.capacity * 0.9) {
    items.push({
      tone: "teal",
      title: `${seats?.value} of ${h.capacity} seats taken`,
      href: "registration",
    });
  }
  if (h.endDate < now && prizes?.value && !h.resultsPublishedAt) {
    items.push({
      tone: "orange",
      title: "The event is over: publish the results",
      href: "results",
    });
  }
  if (h.endDate < now && !h.certificates.enabled) {
    items.push({
      tone: "neutral",
      title: "Turn on certificates for participants",
      href: "certificates",
    });
  }
  return items;
}

/** Small counters shown next to sidebar items. */
export async function getSidebarCounts(hackathonId: string) {
  const [[pending], [undecided]] = await Promise.all([
    db
      .select({ value: count() })
      .from(registration)
      .where(and(active(hackathonId), eq(registration.review, "pending"))),
    db
      .select({ value: count() })
      .from(submission)
      .where(and(eq(submission.hackathonId, hackathonId), eq(submission.status, "submitted"))),
  ]);
  return { participants: pending?.value ?? 0, submissions: undecided?.value ?? 0 };
}

/** From page view to winner, for the analytics funnel. */
export async function getFunnel(hackathonId: string) {
  const [h, [regs], [approved], [inTeam], [submitted], [shortlisted], [winners], [checkedIn]] =
    await Promise.all([
      db.query.hackathon.findFirst({
        where: eq(hackathon.id, hackathonId),
        columns: { views: true, participation: true },
      }),
      db.select({ value: count() }).from(registration).where(active(hackathonId)),
      db
        .select({ value: count() })
        .from(registration)
        .where(and(active(hackathonId), eq(registration.review, "approved"))),
      db
        .select({ value: count() })
        .from(registration)
        .where(and(active(hackathonId), sql`${registration.teamId} is not null`)),
      ownersWhere(hackathonId),
      ownersWhere(hackathonId, sql`s.status = 'shortlisted'`),
      db
        .select({
          value: sql<number>`count(distinct ${registration.id})`.mapWith(Number),
        })
        .from(registration)
        .where(
          and(
            active(hackathonId),
            sql`exists (select 1 from award a join ${submission} s on s.id = a.submission_id where a.hackathon_id = ${hackathonId} and s.owner_key = ${ownerKeyOf(registration)})`,
          ),
        ),
      db
        .select({ value: count() })
        .from(registration)
        .where(and(active(hackathonId), sql`${registration.checkedInAt} is not null`)),
    ]);
  return {
    teams: h?.participation === "team",
    checkedIn: checkedIn?.value ?? 0,
    steps: [
      { label: "Page views", value: h?.views ?? 0 },
      { label: "Registered", value: regs?.value ?? 0 },
      { label: "Approved", value: approved?.value ?? 0 },
      ...(h?.participation === "team" ? [{ label: "In a team", value: inTeam?.value ?? 0 }] : []),
      { label: "Submitted", value: submitted?.value ?? 0 },
      { label: "Shortlisted", value: shortlisted?.value ?? 0 },
      { label: "Won", value: winners?.value ?? 0 },
    ],
  };
}

/** Builders whose team (or solo entry) has a submission matching `extra`. */
function ownersWhere(hackathonId: string, extra = sql`true`) {
  return db
    .select({ value: sql<number>`count(distinct ${registration.id})`.mapWith(Number) })
    .from(registration)
    .where(
      and(
        active(hackathonId),
        sql`exists (select 1 from ${submission} s where s.hackathon_id = ${hackathonId} and s.owner_key = ${ownerKeyOf(registration)} and ${extra})`,
      ),
    );
}

/** How many teams have 1, 2, 3… members. */
export async function getTeamSizes(hackathonId: string) {
  const rows = await db.execute<{ size: number; teams: number }>(sql`
    select size::int, count(*)::int as teams from (
      select count(r.id) as size from ${team} t
      left join ${registration} r on r.team_id = t.id and r.status = 'registered'
      where t.hackathon_id = ${hackathonId}
      group by t.id
    ) sizes group by size order by size`);
  return [...rows].map((r) => ({
    key: `${r.size} ${r.size === 1 ? "member" : "members"}`,
    value: r.teams,
  }));
}

/** Where builders are from, by the city on their profile. */
export async function getCities(hackathonId: string) {
  return db
    .select({ key: sql<string>`coalesce(nullif(${user.city}, ''), 'Not set')`, value: count() })
    .from(registration)
    .innerJoin(user, eq(user.id, registration.userId))
    .where(active(hackathonId))
    .groupBy(sql`coalesce(nullif(${user.city}, ''), 'Not set')`)
    .orderBy(desc(count()))
    .limit(8);
}

/** Where a registrant is based: what they told this registration, else their profile. */
const registrantCountry = sql<string | null>`coalesce(${registration.country}, ${user.country})`;

/** Registrations per country (ISO alpha-2); `null` collects people who haven't said. */
export async function getCountries(hackathonId: string) {
  const rows = await db
    .select({ code: registrantCountry, value: count() })
    .from(registration)
    .innerJoin(user, eq(user.id, registration.userId))
    .where(active(hackathonId))
    .groupBy(registrantCountry)
    .orderBy(desc(count()));
  return rows.map((r) => ({ code: r.code, value: Number(r.value) }));
}

/** Top cities among registrants based in one country. */
export async function getCitiesIn(hackathonId: string, country: string, limit = 8) {
  const city = sql<string>`coalesce(nullif(trim(${user.city}), ''), 'Not set')`;
  return db
    .select({ key: city, value: count() })
    .from(registration)
    .innerJoin(user, eq(user.id, registration.userId))
    .where(and(active(hackathonId), sql`${registrantCountry} = ${country}`))
    .groupBy(city)
    .orderBy(desc(count()))
    .limit(limit);
}

/**
 * Unique builders per country across every event an organization runs (each person once, at
 * their most recent answer), plus how many of its events are global vs single-country.
 */
export async function getOrgCountries(organizationId: string) {
  const latest = db
    .selectDistinctOn([registration.userId], {
      userId: registration.userId,
      code: sql<string | null>`coalesce(${registration.country}, ${user.country})`.as("code"),
    })
    .from(registration)
    .innerJoin(hackathon, eq(hackathon.id, registration.hackathonId))
    .innerJoin(user, eq(user.id, registration.userId))
    .where(and(eq(hackathon.organizationId, organizationId), eq(registration.status, "registered")))
    .orderBy(registration.userId, desc(registration.createdAt))
    .as("latest");
  const [rows, scopes] = await Promise.all([
    db
      .select({ code: latest.code, value: count() })
      .from(latest)
      .groupBy(latest.code)
      .orderBy(desc(count())),
    db
      .select({ audience: hackathon.audience, value: count() })
      .from(hackathon)
      .where(and(eq(hackathon.organizationId, organizationId), ne(hackathon.status, "archived")))
      .groupBy(hackathon.audience),
  ]);
  return {
    countries: rows.map((r) => ({ code: r.code, value: Number(r.value) })),
    global: Number(scopes.find((s) => s.audience === "global")?.value ?? 0),
    country: Number(scopes.find((s) => s.audience === "country")?.value ?? 0),
  };
}
