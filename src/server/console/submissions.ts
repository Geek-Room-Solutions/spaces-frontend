import "server-only";

import { and, asc, eq, ilike, inArray, or } from "drizzle-orm";

import { db } from "@/db";
import { phase, registration, submission, team, user } from "@/db/schema";

import { ConsoleError } from "./action";

export type SubmissionStatus =
  | "submitted"
  | "under_review"
  | "shortlisted"
  | "waitlisted"
  | "rejected";

export async function listSubmissionPhases(hackathonId: string) {
  return db.query.phase.findMany({
    where: and(eq(phase.hackathonId, hackathonId), eq(phase.acceptsSubmissions, true)),
    orderBy: [asc(phase.position), asc(phase.startsAt)],
  });
}

export async function listSubmissions(
  hackathonId: string,
  opts: { phaseId?: string; status?: SubmissionStatus; q?: string },
) {
  const like = opts.q ? `%${opts.q.replace(/[%_\\]/g, "")}%` : null;
  return db
    .select({
      id: submission.id,
      title: submission.title,
      status: submission.status,
      phaseId: submission.phaseId,
      teamName: team.name,
      author: user.name,
      authorEmail: user.email,
      updatedAt: submission.updatedAt,
    })
    .from(submission)
    .innerJoin(user, eq(user.id, submission.submittedBy))
    .leftJoin(team, eq(team.id, submission.teamId))
    .where(
      and(
        eq(submission.hackathonId, hackathonId),
        opts.phaseId ? eq(submission.phaseId, opts.phaseId) : undefined,
        opts.status ? eq(submission.status, opts.status) : undefined,
        like
          ? or(
              ilike(submission.title, like),
              ilike(team.name, like),
              ilike(user.name, like),
              ilike(user.email, like),
            )
          : undefined,
      ),
    )
    .orderBy(asc(submission.createdAt));
}

export async function getSubmissionDetail(hackathonId: string, submissionId: string) {
  const s = await db.query.submission.findFirst({
    where: and(eq(submission.id, submissionId), eq(submission.hackathonId, hackathonId)),
    with: {
      author: { columns: { name: true, email: true } },
      team: true,
      phase: { with: { questions: { orderBy: (q, { asc }) => [asc(q.position)] } } },
    },
  });
  if (!s) return null;
  const members = s.teamId
    ? await db
        .select({ name: user.name, email: user.email })
        .from(registration)
        .innerJoin(user, eq(user.id, registration.userId))
        .where(and(eq(registration.teamId, s.teamId), eq(registration.status, "registered")))
    : [s.author];
  return { ...s, members };
}

export type SubmissionDetail = NonNullable<Awaited<ReturnType<typeof getSubmissionDetail>>>;

export async function setSubmissionStatus(
  hackathonId: string,
  ids: string[],
  status: SubmissionStatus,
) {
  if (!ids.length) throw new ConsoleError("Select at least one submission.");
  const rows = await db
    .update(submission)
    .set({ status })
    .where(and(eq(submission.hackathonId, hackathonId), inArray(submission.id, ids)))
    .returning({ id: submission.id });
  return rows.length;
}

/** Rows for one round's CSV: every submission with its answers. */
export async function exportSubmissions(hackathonId: string, phaseId: string) {
  const p = await db.query.phase.findFirst({
    where: and(eq(phase.id, phaseId), eq(phase.hackathonId, hackathonId)),
    with: { questions: { orderBy: (q, { asc }) => [asc(q.position)] } },
  });
  if (!p) return null;
  const rows = await db.query.submission.findMany({
    where: and(eq(submission.hackathonId, hackathonId), eq(submission.phaseId, phaseId)),
    with: {
      team: { columns: { name: true } },
      author: { columns: { name: true, email: true } },
    },
    orderBy: [asc(submission.createdAt)],
  });
  return { phase: p, rows };
}
