import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNotNull,
  isNull,
  not,
  or,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";
import { hackathon, phase, registration, submission, team, track, user } from "@/db/schema";
import { ownerKeyOf, qualified } from "@/db/sql";

export const PAGE_SIZE = 30;

export const PROGRESS_STATES = [
  { value: "submitted", label: "Submitted" },
  { value: "not_submitted", label: "Not submitted" },
  { value: "awaiting", label: "Under review" },
  { value: "shortlisted", label: "Selected" },
  { value: "waitlisted", label: "Waitlisted" },
  { value: "rejected", label: "Rejected" },
] as const;

export const TEAM_STATES = [
  { value: "with", label: "In a team" },
  { value: "without", label: "Solo / no team" },
  { value: "complete", label: "Team meets the minimum size" },
  { value: "incomplete", label: "Team below the minimum size" },
  { value: "full", label: "Team is full" },
] as const;

export const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
  { value: "team", label: "Team name" },
] as const;

const REVIEWS = ["pending", "approved", "waitlisted", "rejected", "withdrawn"] as const;
const ROLES = ["student", "professional", "founder", "other"] as const;
const GENDER_FILTERS = ["female", "male", "non_binary", "prefer_not", "unspecified"] as const;

type Values<T extends readonly { value: string }[]> = T[number]["value"];

export type ParticipantFilters = {
  q?: string;
  review?: (typeof REVIEWS)[number];
  /** Round view: approved builders who cleared every earlier round. */
  round?: string;
  /** Submission state, in one round (`progressPhase`) or any. */
  progressPhase?: string;
  progressState?: Values<typeof PROGRESS_STATES>;
  team?: Values<typeof TEAM_STATES>;
  /** Track id, or "none". */
  track?: string;
  role?: (typeof ROLES)[number];
  gender?: (typeof GENDER_FILTERS)[number];
  checkedIn?: "yes" | "no";
  sort?: Values<typeof SORTS>;
  page?: number;
};

/** Reads filters from the URL; shared by the list and its CSV export. */
export function parseParticipantFilters(sp: URLSearchParams): ParticipantFilters {
  const pick = <T extends string>(key: string, values: readonly T[]) =>
    values.find((v) => v === sp.get(key));
  const id = (key: string) => {
    const v = sp.get(key)?.trim();
    return v && v.length <= 64 ? v : undefined;
  };
  return {
    q: sp.get("q")?.trim().slice(0, 100) || undefined,
    review: pick("review", REVIEWS),
    round: id("round"),
    // In a round view the result tabs are about that round (also for the CSV export).
    progressPhase: id("progressPhase") ?? id("round"),
    progressState: pick(
      "progressState",
      PROGRESS_STATES.map((s) => s.value),
    ),
    team: pick(
      "team",
      TEAM_STATES.map((s) => s.value),
    ),
    track: id("track"),
    role: pick("role", ROLES),
    gender: pick("gender", GENDER_FILTERS),
    checkedIn: pick("checkedIn", ["yes", "no"] as const),
    sort: pick(
      "sort",
      SORTS.map((s) => s.value),
    ),
    page: Math.max(1, Number(sp.get("page")) || 1),
  };
}

/**
 * What a view lists: a round view is everyone in that round (review status doesn't apply),
 * the all-participants view ignores round-only filters.
 */
export function viewFilters(parsed: ParticipantFilters, roundId?: string): ParticipantFilters {
  return roundId
    ? { ...parsed, round: roundId, review: undefined, progressPhase: roundId }
    : { ...parsed, round: undefined, progressPhase: undefined, progressState: undefined };
}

/** Filters that narrow the list (search, sort and page don't count). */
export function activeFilterCount(f: ParticipantFilters) {
  return [f.review, f.progressState, f.team, f.track, f.role, f.gender, f.checkedIn].filter(Boolean)
    .length;
}

type Round = { id: string; title: string; elimination: boolean };

export type RoundSummary = Round & { startsAt: Date; endsAt: Date; count: number };

/** What filtering needs to know about the hackathon: its submission rounds and team sizes. */
async function filterContext(hackathonId: string) {
  const [rounds, h] = await Promise.all([
    db
      .select({
        id: phase.id,
        title: phase.title,
        elimination: phase.elimination,
        startsAt: phase.startsAt,
        endsAt: phase.endsAt,
      })
      .from(phase)
      .where(and(eq(phase.hackathonId, hackathonId), eq(phase.acceptsSubmissions, true)))
      .orderBy(asc(phase.position), asc(phase.startsAt)),
    db.query.hackathon.findFirst({
      where: eq(hackathon.id, hackathonId),
      columns: { teamMin: true, teamMax: true },
    }),
  ]);
  return { hackathonId, rounds, teamMin: h?.teamMin ?? 1, teamMax: h?.teamMax ?? 1 };
}

type FilterContext = Awaited<ReturnType<typeof filterContext>>;

/** A submission by the outer registration's team (or the builder solo) matching `extra`. */
function ownSubmission(hackathonId: string, extra: SQL) {
  return sql`exists (select 1 from ${submission} s where s.hackathon_id = ${hackathonId} and s.owner_key = ${ownerKeyOf(registration)} and ${extra})`;
}

/**
 * A round is cleared once the team is shortlisted there (elimination rounds) or has a
 * submission that wasn't rejected or waitlisted (other rounds). The current round is the first one
 * not yet cleared, or the last round once all are.
 */
function cleared(ctx: FilterContext, round: Round) {
  return ownSubmission(
    ctx.hackathonId,
    round.elimination
      ? sql`s.phase_id = ${round.id} and s.status = 'shortlisted'`
      : sql`s.phase_id = ${round.id} and s.status not in ('rejected', 'waitlisted')`,
  );
}

/**
 * Who is in a round: approved builders who cleared every earlier round. The first round
 * holds everyone approved; selecting a team in one round moves it into the next.
 */
function reached(ctx: FilterContext, roundId: string) {
  const index = ctx.rounds.findIndex((r) => r.id === roundId);
  if (index < 0) return sql`false`;
  return and(
    eq(registration.review, "approved"),
    ...ctx.rounds.slice(0, index).map((r) => cleared(ctx, r)),
  );
}

/** SQL for "this registration is in the round" (see `reached`), or null for an unknown round. */
export async function inRoundCondition(hackathonId: string, roundId: string) {
  const ctx = await filterContext(hackathonId);
  return ctx.rounds.some((r) => r.id === roundId) ? reached(ctx, roundId) : null;
}

/** The first round a builder has not cleared yet (or the last one), from loaded submissions. */
export function currentRound<R extends Round>(rounds: R[], statusByPhase: Map<string, string>) {
  for (const r of rounds) {
    const status = statusByPhase.get(r.id);
    const done = r.elimination
      ? status === "shortlisted"
      : !!status && status !== "rejected" && status !== "waitlisted";
    if (!done) return r;
  }
  return rounds.at(-1) ?? null;
}

function progress(ctx: FilterContext, f: ParticipantFilters) {
  const inPhase = f.progressPhase ? sql`s.phase_id = ${f.progressPhase}` : sql`true`;
  switch (f.progressState) {
    case "not_submitted":
      return not(ownSubmission(ctx.hackathonId, inPhase));
    case "awaiting":
      return ownSubmission(
        ctx.hackathonId,
        sql`${inPhase} and s.status in ('submitted', 'under_review')`,
      );
    case "shortlisted":
    case "waitlisted":
    case "rejected":
      return ownSubmission(ctx.hackathonId, sql`${inPhase} and s.status = ${f.progressState}`);
    case "submitted":
      return ownSubmission(ctx.hackathonId, inPhase);
    default:
      // A round picked without a result narrows nothing; it only chooses the round.
      return undefined;
  }
}

function teamCondition(ctx: FilterContext, value: ParticipantFilters["team"]) {
  const size = sql`(select count(*) from ${registration} r2 where r2.team_id = ${qualified(registration, "team_id")} and r2.status = 'registered')`;
  switch (value) {
    case "with":
      return isNotNull(registration.teamId);
    case "without":
      return isNull(registration.teamId);
    case "complete":
      return and(isNotNull(registration.teamId), sql`${size} >= ${ctx.teamMin}`);
    case "incomplete":
      return and(isNotNull(registration.teamId), sql`${size} < ${ctx.teamMin}`);
    case "full":
      return and(isNotNull(registration.teamId), sql`${size} >= ${ctx.teamMax}`);
    default:
      return undefined;
  }
}

function where(ctx: FilterContext, f: ParticipantFilters) {
  const parts: (SQL | undefined)[] = [
    eq(registration.hackathonId, ctx.hackathonId),
    f.review === "withdrawn"
      ? eq(registration.status, "withdrawn")
      : eq(registration.status, "registered"),
  ];
  if (f.review && f.review !== "withdrawn") parts.push(eq(registration.review, f.review));
  if (f.round) parts.push(reached(ctx, f.round));
  parts.push(progress(ctx, f));
  parts.push(teamCondition(ctx, f.team));
  if (f.track === "none") parts.push(isNull(team.trackId));
  else if (f.track) parts.push(eq(team.trackId, f.track));
  if (f.role) parts.push(eq(registration.role, f.role));
  if (f.gender === "unspecified") parts.push(isNull(registration.gender));
  else if (f.gender) parts.push(eq(registration.gender, f.gender));
  if (f.checkedIn === "yes") parts.push(isNotNull(registration.checkedInAt));
  if (f.checkedIn === "no") parts.push(isNull(registration.checkedInAt));
  if (f.q) {
    const like = `%${f.q.replace(/[%_\\]/g, "")}%`;
    parts.push(
      or(
        ilike(user.name, like),
        ilike(user.email, like),
        ilike(registration.organisation, like),
        ilike(team.name, like),
      ),
    );
  }
  return and(...parts);
}

function orderFor(sort: ParticipantFilters["sort"]) {
  switch (sort) {
    case "oldest":
      return [asc(registration.createdAt)];
    case "name":
      return [asc(sql`lower(${user.name})`), asc(registration.createdAt)];
    case "name_desc":
      return [desc(sql`lower(${user.name})`), asc(registration.createdAt)];
    case "team":
      return [sql`lower(${team.name}) asc nulls last`, asc(sql`lower(${user.name})`)];
    default:
      return [desc(registration.createdAt)];
  }
}

export async function listParticipants(hackathonId: string, filters: ParticipantFilters) {
  const page = Math.max(1, filters.page ?? 1);
  const ctx = await filterContext(hackathonId);
  const condition = where(ctx, filters);
  const rows = await db
    .select({
      id: registration.id,
      userId: user.id,
      teamId: registration.teamId,
      name: user.name,
      email: user.email,
      organisation: registration.organisation,
      role: registration.role,
      gender: registration.gender,
      phone: registration.phone,
      review: registration.review,
      status: registration.status,
      referral: registration.referral,
      answers: registration.answers,
      motivation: registration.motivation,
      teamName: team.name,
      checkedInAt: registration.checkedInAt,
      graduationYear: registration.graduationYear,
      jobTitle: user.jobTitle,
      skills: user.skills,
      city: user.city,
      country: sql<string | null>`coalesce(${registration.country}, ${user.country})`,
      githubUrl: user.githubUrl,
      linkedinUrl: user.linkedinUrl,
      portfolioUrl: user.portfolioUrl,
      hasResume: sql<boolean>`${user.resumeKey} is not null`,
      createdAt: registration.createdAt,
    })
    .from(registration)
    .innerJoin(user, eq(user.id, registration.userId))
    .leftJoin(team, eq(team.id, registration.teamId))
    .where(condition)
    .orderBy(...orderFor(filters.sort))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const [total] = await db
    .select({ value: count() })
    .from(registration)
    .innerJoin(user, eq(user.id, registration.userId))
    .leftJoin(team, eq(team.id, registration.teamId))
    .where(condition);

  // Where each builder stands, from their team's submissions.
  const keys = [...new Set(rows.map((r) => r.teamId ?? r.id))];
  const subs = keys.length
    ? await db
        .select({
          ownerKey: submission.ownerKey,
          phaseId: submission.phaseId,
          status: submission.status,
        })
        .from(submission)
        .where(and(eq(submission.hackathonId, hackathonId), inArray(submission.ownerKey, keys)))
    : [];
  const byOwner = new Map<string, Map<string, string>>();
  for (const s of subs) {
    if (!byOwner.has(s.ownerKey)) byOwner.set(s.ownerKey, new Map());
    byOwner.get(s.ownerKey)!.set(s.phaseId, s.status);
  }
  const withProgress = rows.map((r) => {
    const statuses = byOwner.get(r.teamId ?? r.id) ?? new Map<string, string>();
    // In a round view, the result there; otherwise the round they're working on now.
    const round =
      ctx.rounds.find((x) => x.id === filters.round) ?? currentRound(ctx.rounds, statuses);
    return { ...r, round, roundStatus: round ? (statuses.get(round.id) ?? null) : null };
  });
  const tracks = await db
    .select({ id: track.id, title: track.title })
    .from(track)
    .where(eq(track.hackathonId, hackathonId))
    .orderBy(asc(track.position));
  return { rows: withProgress, total: total?.value ?? 0, page, rounds: ctx.rounds, tracks };
}

/** Every submission round with how many builders are in it, for the round sidebar. */
export async function roundSummaries(hackathonId: string): Promise<RoundSummary[]> {
  const ctx = await filterContext(hackathonId);
  const sizes = await Promise.all(
    ctx.rounds.map(async (r) => {
      const [row] = await db
        .select({ value: count() })
        .from(registration)
        .where(
          and(
            eq(registration.hackathonId, hackathonId),
            eq(registration.status, "registered"),
            reached(ctx, r.id),
          ),
        );
      return row?.value ?? 0;
    }),
  );
  return ctx.rounds.map((r, i) => ({ ...r, count: sizes[i] ?? 0 }));
}

/** Round results (not submitted, under review, selected, waitlisted, rejected) under the other filters. */
export async function roundResultCounts(
  hackathonId: string,
  roundId: string,
  filters: ParticipantFilters,
) {
  const ctx = await filterContext(hackathonId);
  const [notSubmitted, awaiting, shortlisted, waitlisted, rejected] = await Promise.all(
    (["not_submitted", "awaiting", "shortlisted", "waitlisted", "rejected"] as const).map(
      async (state) => {
        const [row] = await db
          .select({ value: count() })
          .from(registration)
          .innerJoin(user, eq(user.id, registration.userId))
          .leftJoin(team, eq(team.id, registration.teamId))
          .where(where(ctx, { ...filters, progressPhase: roundId, progressState: state }));
        return row?.value ?? 0;
      },
    ),
  );
  return {
    not_submitted: notSubmitted!,
    awaiting: awaiting!,
    shortlisted: shortlisted!,
    waitlisted: waitlisted!,
    rejected: rejected!,
  };
}

/** Registration counts by review status (plus withdrawals), for the filter tabs. */
export async function reviewCounts(hackathonId: string) {
  const rows = await db
    .select({ status: registration.status, review: registration.review, value: count() })
    .from(registration)
    .where(eq(registration.hackathonId, hackathonId))
    .groupBy(registration.status, registration.review);
  const active = rows.filter((r) => r.status === "registered");
  const by = Object.fromEntries(active.map((r) => [r.review, r.value])) as Partial<
    Record<"pending" | "approved" | "waitlisted" | "rejected", number>
  >;
  return {
    ...by,
    all: active.reduce((n, r) => n + r.value, 0),
    withdrawn: rows.filter((r) => r.status === "withdrawn").reduce((n, r) => n + r.value, 0),
  };
}

/** Every registration id in a view (all pages), for "select all" in the bulk bar. */
export async function participantIds(hackathonId: string, filters: ParticipantFilters, cap = 5000) {
  const ctx = await filterContext(hackathonId);
  const rows = await db
    .select({ id: registration.id })
    .from(registration)
    .innerJoin(user, eq(user.id, registration.userId))
    .leftJoin(team, eq(team.id, registration.teamId))
    .where(where(ctx, filters))
    .limit(cap);
  return rows.map((r) => r.id);
}

/** Participants for CSV export (no pagination), honouring the list filters and sort. */
export async function exportParticipants(hackathonId: string, filters: ParticipantFilters = {}) {
  const ctx = await filterContext(hackathonId);
  return db
    .select({
      name: user.name,
      email: user.email,
      phone: registration.phone,
      organisation: registration.organisation,
      role: registration.role,
      gender: registration.gender,
      team: team.name,
      review: registration.review,
      referral: registration.referral,
      answers: registration.answers,
      userId: user.id,
      graduationYear: registration.graduationYear,
      degree: user.degree,
      jobTitle: user.jobTitle,
      skills: user.skills,
      city: user.city,
      country: sql<string | null>`coalesce(${registration.country}, ${user.country})`,
      githubUrl: user.githubUrl,
      linkedinUrl: user.linkedinUrl,
      portfolioUrl: user.portfolioUrl,
      hasResume: sql<boolean>`${user.resumeKey} is not null`,
      checkedInAt: registration.checkedInAt,
      registeredAt: registration.createdAt,
    })
    .from(registration)
    .innerJoin(user, eq(user.id, registration.userId))
    .leftJoin(team, eq(team.id, registration.teamId))
    .where(where(ctx, filters))
    .orderBy(...orderFor(filters.sort ?? "oldest"));
}

export async function setReview(
  hackathonId: string,
  ids: string[],
  review: "approved" | "rejected" | "waitlisted" | "pending",
) {
  if (!ids.length) return [];
  return db
    .update(registration)
    .set({ review })
    .where(and(eq(registration.hackathonId, hackathonId), inArray(registration.id, ids)))
    .returning({ userId: registration.userId });
}

/**
 * Selects (or rejects) the selected builders' team submissions in one round. Teams with
 * nothing submitted there are counted, not invented.
 */
export async function decideRound(
  hackathonId: string,
  roundId: string,
  registrationIds: string[],
  status: "shortlisted" | "waitlisted" | "rejected",
) {
  if (!registrationIds.length) return { updated: 0, missing: 0 };
  const rows = await db
    .select({ id: registration.id, teamId: registration.teamId })
    .from(registration)
    .where(
      and(
        eq(registration.hackathonId, hackathonId),
        eq(registration.status, "registered"),
        inArray(registration.id, registrationIds),
      ),
    );
  const keys = [...new Set(rows.map((r) => r.teamId ?? r.id))];
  if (!keys.length) return { updated: 0, missing: 0 };
  const updated = await db
    .update(submission)
    .set({ status })
    .where(
      and(
        eq(submission.hackathonId, hackathonId),
        eq(submission.phaseId, roundId),
        inArray(submission.ownerKey, keys),
      ),
    )
    .returning({ ownerKey: submission.ownerKey });
  return { updated: updated.length, missing: keys.length - updated.length };
}

export async function emailsForUsers(userIds: string[]) {
  if (!userIds.length) return [];
  return db
    .select({ email: user.email, name: user.name })
    .from(user)
    .where(inArray(user.id, userIds));
}

/** Marks participants as arrived (or not) at the venue. */
export async function setCheckedIn(hackathonId: string, ids: string[], checkedIn: boolean) {
  if (!ids.length) return 0;
  const rows = await db
    .update(registration)
    // A repeat check-in keeps the first arrival time.
    .set({ checkedInAt: checkedIn ? sql`coalesce(${registration.checkedInAt}, now())` : null })
    .where(
      and(
        eq(registration.hackathonId, hackathonId),
        inArray(registration.id, ids),
        ...(checkedIn
          ? [eq(registration.status, "registered"), eq(registration.review, "approved")]
          : []),
      ),
    )
    .returning({ id: registration.id });
  return rows.length;
}

/**
 * Check-in desk search: name, email, team or entry-pass code. With no search it
 * lists the latest arrivals.
 */
export async function checkInSearch(
  hackathonId: string,
  q: string,
  /** A round desk: arrival is that round's pass, and who is in the round. */
  round?: { checkedInAt: SQL<Date | null>; inRound: SQL },
) {
  const term = q.trim();
  const code = term.replace(/\s/g, "").toLowerCase();
  const like = `%${term.replace(/[%_\\]/g, "")}%`;
  const arrived = round?.checkedInAt ?? sql<Date | null>`${registration.checkedInAt}`;
  return db
    .select({
      id: registration.id,
      name: user.name,
      email: user.email,
      organisation: registration.organisation,
      review: registration.review,
      teamName: team.name,
      checkedInAt: arrived.mapWith((v: string | Date | null) => (v ? new Date(v) : null)),
      inRound: (round ? sql<boolean>`(${round.inRound})` : sql<boolean>`true`).mapWith(Boolean),
    })
    .from(registration)
    .innerJoin(user, eq(user.id, registration.userId))
    .leftJoin(team, eq(team.id, registration.teamId))
    .where(
      and(
        eq(registration.hackathonId, hackathonId),
        eq(registration.status, "registered"),
        term
          ? or(
              ilike(user.name, like),
              ilike(user.email, like),
              ilike(team.name, like),
              code.length >= 4
                ? sql`replace(${registration.id}, '-', '') like ${`${code.replace(/[^a-z0-9]/g, "")}%`}`
                : undefined,
            )
          : sql`${arrived} is not null`,
      ),
    )
    .orderBy(...(term ? [asc(user.name)] : [sql`${arrived} desc`]))
    .limit(term ? 25 : 12);
}

export async function checkInCounts(hackathonId: string) {
  const [row] = await db
    .select({
      total: count(),
      arrived: sql<number>`count(${registration.checkedInAt})`.mapWith(Number),
    })
    .from(registration)
    .where(
      and(
        eq(registration.hackathonId, hackathonId),
        eq(registration.status, "registered"),
        eq(registration.review, "approved"),
      ),
    );
  return { total: row?.total ?? 0, arrived: row?.arrived ?? 0 };
}
