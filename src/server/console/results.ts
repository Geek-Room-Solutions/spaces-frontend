import "server-only";

import { and, asc, desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { award, hackathon, phase, prize, registration, submission, team, user } from "@/db/schema";

import { ConsoleError } from "./action";

/** Prizes with the submissions awarded each one. */
export async function listResults(hackathonId: string) {
  const [prizes, awards] = await Promise.all([
    db.query.prize.findMany({
      where: eq(prize.hackathonId, hackathonId),
      orderBy: [asc(prize.position), asc(prize.id)],
    }),
    db
      .select({
        id: award.id,
        prizeId: award.prizeId,
        note: award.note,
        submissionId: submission.id,
        project: submission.title,
        team: sql<string>`coalesce(${team.name}, ${user.name})`,
      })
      .from(award)
      .innerJoin(submission, eq(submission.id, award.submissionId))
      .innerJoin(user, eq(user.id, submission.submittedBy))
      .leftJoin(team, eq(team.id, submission.teamId))
      .where(eq(award.hackathonId, hackathonId))
      .orderBy(asc(award.createdAt)),
  ]);
  return prizes.map((p) => ({ ...p, awards: awards.filter((a) => a.prizeId === p.id) }));
}

/** Every submission for the winner pickers: shortlisted first, later rounds first. */
export async function listCandidates(hackathonId: string) {
  return db
    .select({
      id: submission.id,
      title: submission.title,
      phaseId: submission.phaseId,
      phase: phase.title,
      status: submission.status,
      team: sql<string>`coalesce(${team.name}, ${user.name})`,
    })
    .from(submission)
    .innerJoin(phase, eq(phase.id, submission.phaseId))
    .innerJoin(user, eq(user.id, submission.submittedBy))
    .leftJoin(team, eq(team.id, submission.teamId))
    .where(eq(submission.hackathonId, hackathonId))
    .orderBy(
      sql`${submission.status} = 'shortlisted' desc`,
      desc(phase.position),
      asc(submission.title),
    );
}

async function ensurePrize(hackathonId: string, prizeId: string) {
  const p = await db.query.prize.findFirst({
    where: and(eq(prize.id, prizeId), eq(prize.hackathonId, hackathonId)),
  });
  if (!p) throw new ConsoleError("That prize doesn't belong to this hackathon.");
  return p;
}

export async function addAward(
  hackathonId: string,
  prizeId: string,
  submissionId: string,
  note?: string,
) {
  await ensurePrize(hackathonId, prizeId);
  const s = await db.query.submission.findFirst({
    where: and(eq(submission.id, submissionId), eq(submission.hackathonId, hackathonId)),
  });
  if (!s) throw new ConsoleError("Pick a submission from this hackathon.");
  await db
    .insert(award)
    .values({ hackathonId, prizeId, submissionId, note: note || null })
    .onConflictDoUpdate({
      target: [award.prizeId, award.submissionId],
      set: { note: note || null },
    });
  return s.title;
}

export async function removeAward(hackathonId: string, awardId: string) {
  await db.delete(award).where(and(eq(award.id, awardId), eq(award.hackathonId, hackathonId)));
}

export async function setResultsPublished(hackathonId: string, published: boolean) {
  await db
    .update(hackathon)
    .set({ resultsPublishedAt: published ? new Date() : null })
    .where(eq(hackathon.id, hackathonId));
}

/** Members of every winning team (or solo winners), with what they won. */
export async function winnerRecipients(hackathonId: string) {
  const rows = await db
    .select({
      email: user.email,
      name: user.name,
      prize: prize.title,
      project: submission.title,
    })
    .from(award)
    .innerJoin(prize, eq(prize.id, award.prizeId))
    .innerJoin(submission, eq(submission.id, award.submissionId))
    .innerJoin(
      registration,
      and(
        eq(registration.hackathonId, award.hackathonId),
        eq(registration.status, "registered"),
        sql`(${registration.teamId} = ${submission.teamId} or ${registration.id} = ${submission.ownerKey})`,
      ),
    )
    .innerJoin(user, eq(user.id, registration.userId))
    .where(eq(award.hackathonId, hackathonId));
  const byEmail = new Map<string, { name: string; wins: string[] }>();
  for (const r of rows) {
    const entry = byEmail.get(r.email) ?? { name: r.name, wins: [] };
    entry.wins.push(`${r.prize} for ${r.project}`);
    byEmail.set(r.email, entry);
  }
  return [...byEmail].map(([email, v]) => ({ email, ...v }));
}
