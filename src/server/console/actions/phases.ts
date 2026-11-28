"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { phase, submission, submissionQuestion } from "@/db/schema";
import { fromLocalInput } from "@/lib/utils";

import { ConsoleError, hackathonAction } from "../action";

const checkbox = z
  .literal("on")
  .optional()
  .transform((v) => v === "on");
const localDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Pick a date and time")
  .transform(fromLocalInput);

const phaseFields = z
  .object({
    title: z.string().trim().min(2, "Name the phase").max(100),
    description: z.string().trim().max(2000).default(""),
    startsAt: localDate,
    endsAt: localDate,
    mode: z.enum(["online", "offline", "hybrid"]),
    position: z.coerce.number().int().min(0).max(100).default(0),
    elimination: checkbox,
    showInTimeline: checkbox,
    acceptsSubmissions: checkbox,
  })
  .refine((p) => p.endsAt > p.startsAt, { message: "A phase must end after it starts." });

async function ensurePhase(phaseId: string, hackathonId: string) {
  const row = await db.query.phase.findFirst({
    where: and(eq(phase.id, phaseId), eq(phase.hackathonId, hackathonId)),
  });
  if (!row) throw new ConsoleError("That phase doesn't belong to this hackathon.");
  return row;
}

export const createPhaseAction = hackathonAction(
  "program",
  phaseFields,
  async (data, { hackathon: h }) => {
    await db.insert(phase).values({ hackathonId: h.id, ...data });
    return "Phase added";
  },
);

export const updatePhaseAction = hackathonAction(
  "program",
  z.intersection(phaseFields, z.object({ phaseId: z.string().min(1) })),
  async ({ phaseId, ...data }, { hackathon: h }) => {
    await ensurePhase(phaseId, h.id);
    await db.update(phase).set(data).where(eq(phase.id, phaseId));
    return "Phase updated";
  },
);

export const deletePhaseAction = hackathonAction(
  "program",
  z.object({ phaseId: z.string().min(1) }),
  async ({ phaseId }, { hackathon: h }) => {
    await ensurePhase(phaseId, h.id);
    // Deleting a phase cascades to its submissions and their awards; never do that silently.
    const submitted = await db.query.submission.findFirst({
      where: eq(submission.phaseId, phaseId),
      columns: { id: true },
    });
    if (submitted) {
      throw new ConsoleError(
        "This phase has submissions, so it can't be deleted. Change its dates instead.",
      );
    }
    await db.delete(phase).where(eq(phase.id, phaseId));
    return "Phase deleted";
  },
);

const questionFields = z.object({
  phaseId: z.string().min(1),
  label: z.string().trim().min(2, "Write the question").max(200),
  helpText: z.string().trim().max(300).optional().or(z.literal("")),
  type: z.enum(["text", "textarea", "url", "select", "number"]),
  required: checkbox,
  options: z.string().trim().max(2000).optional().or(z.literal("")),
  position: z.coerce.number().int().min(0).max(100).default(0),
});

/** Options are typed one per line in the console. */
const parseOptions = (type: string, raw?: string) =>
  type === "select"
    ? (raw ?? "")
        .split("\n")
        .map((o) => o.trim())
        .filter(Boolean)
        .slice(0, 50)
    : null;

export const addQuestionAction = hackathonAction(
  "program",
  questionFields,
  async (q, { hackathon: h }) => {
    await ensurePhase(q.phaseId, h.id);
    const options = parseOptions(q.type, q.options);
    if (q.type === "select" && !options?.length)
      throw new ConsoleError("Add at least one option, one per line.");
    await db.insert(submissionQuestion).values({ ...q, helpText: q.helpText || null, options });
    return "Question added";
  },
);

export const updateQuestionAction = hackathonAction(
  "program",
  questionFields.omit({ position: true }).extend({ questionId: z.string().min(1) }),
  async ({ questionId, phaseId, ...q }, { hackathon: h }) => {
    await ensurePhase(phaseId, h.id);
    const options = parseOptions(q.type, q.options);
    if (q.type === "select" && !options?.length)
      throw new ConsoleError("Add at least one option, one per line.");
    await db
      .update(submissionQuestion)
      .set({ ...q, helpText: q.helpText || null, options })
      .where(and(eq(submissionQuestion.id, questionId), eq(submissionQuestion.phaseId, phaseId)));
    return "Question updated";
  },
);

export const deleteQuestionAction = hackathonAction(
  "program",
  z.object({ phaseId: z.string().min(1), questionId: z.string().min(1) }),
  async ({ phaseId, questionId }, { hackathon: h }) => {
    await ensurePhase(phaseId, h.id);
    await db
      .delete(submissionQuestion)
      .where(and(eq(submissionQuestion.id, questionId), eq(submissionQuestion.phaseId, phaseId)));
    return "Question removed";
  },
);
