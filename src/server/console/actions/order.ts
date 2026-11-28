"use server";

import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";

import type { FormState } from "@/components/forms/action-form";
import { db } from "@/db";
import {
  phase,
  prize,
  registrationQuestion,
  resource,
  sponsor,
  submissionQuestion,
  track,
} from "@/db/schema";
import { publicReadCache } from "@/lib/server/public-read-cache";

import { checkHackathonAccess, revalidateHackathon, type Requirement } from "../action";

/** Ordered collections and the responsibility needed to reorder them. */
const KINDS = {
  track: { table: track, scope: "hackathon", needs: "program" },
  resource: { table: resource, scope: "hackathon", needs: "program" },
  registrationQuestion: { table: registrationQuestion, scope: "hackathon", needs: "program" },
  prize: { table: prize, scope: "hackathon", needs: "content" },
  sponsor: { table: sponsor, scope: "hackathon", needs: "content" },
  submissionQuestion: { table: submissionQuestion, scope: "phase", needs: "program" },
} as const satisfies Record<
  string,
  { table: unknown; scope: "hackathon" | "phase"; needs: Requirement }
>;

const schema = z.object({
  hackathonId: z.string().min(1),
  kind: z.enum(Object.keys(KINDS) as [keyof typeof KINDS, ...(keyof typeof KINDS)[]]),
  itemId: z.string().min(1),
  dir: z.enum(["up", "down"]),
});

type Row = { id: string; position: number };

/** Moves an item one place up or down, renumbering its siblings 0..n. */
export async function moveItemAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Invalid move." };
  const { hackathonId, kind, itemId, dir } = parsed.data;
  const spec = KINDS[kind];
  const check = await checkHackathonAccess(hackathonId, spec.needs);
  if ("error" in check) return { error: check.error };

  // Drizzle can't type a union of tables, so the shared columns are accessed loosely.
  const table = spec.table as unknown as typeof track & {
    phaseId: typeof submissionQuestion.phaseId;
  };
  let siblings: Row[];
  if (spec.scope === "hackathon") {
    siblings = await db
      .select({ id: table.id, position: table.position })
      .from(table)
      .where(eq(table.hackathonId, hackathonId))
      .orderBy(asc(table.position), asc(table.id));
  } else {
    const [item] = await db
      .select({ phaseId: table.phaseId })
      .from(table)
      .innerJoin(phase, eq(phase.id, table.phaseId))
      .where(and(eq(table.id, itemId), eq(phase.hackathonId, hackathonId)));
    if (!item) return { error: "Item not found." };
    siblings = await db
      .select({ id: table.id, position: table.position })
      .from(table)
      .where(eq(table.phaseId, item.phaseId))
      .orderBy(asc(table.position), asc(table.id));
  }

  const from = siblings.findIndex((s) => s.id === itemId);
  const to = dir === "up" ? from - 1 : from + 1;
  if (from < 0) return { error: "Item not found." };
  if (to < 0 || to >= siblings.length) return { ok: true };
  const ordered = [...siblings];
  [ordered[from], ordered[to]] = [ordered[to]!, ordered[from]!];
  await db.transaction(async (tx) => {
    for (const [position, row] of ordered.entries()) {
      if (row.position !== position) {
        await tx.update(table).set({ position }).where(eq(table.id, row.id));
      }
    }
  });
  await publicReadCache.invalidate();
  revalidateHackathon(check.access.hackathon.slug, check.access.org.id, hackathonId);
  return { ok: true, message: "Order updated" };
}

const reorderSchema = z.object({
  hackathonId: z.string().min(1),
  kind: z.enum(["prize"]),
  ids: z.array(z.string().min(1)).min(1).max(200),
});

/**
 * Saves a whole new order (from drag and drop). The ids must be exactly this event's items, so a
 * stale or forged list can't move anything else.
 */
export async function reorderItemsAction(input: {
  hackathonId: string;
  kind: "prize";
  ids: string[];
}): Promise<FormState> {
  const parsed = reorderSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid order." };
  const { hackathonId, kind, ids } = parsed.data;
  const spec = KINDS[kind];
  const check = await checkHackathonAccess(hackathonId, spec.needs);
  if ("error" in check) return { error: check.error };

  const result = await db.transaction(async (tx) => {
    const siblings = await tx
      .select({ id: prize.id, position: prize.position })
      .from(prize)
      .where(eq(prize.hackathonId, hackathonId))
      .for("update");
    const known = new Set(siblings.map((s) => s.id));
    if (
      new Set(ids).size !== ids.length ||
      ids.length !== known.size ||
      ids.some((i) => !known.has(i))
    )
      return "stale" as const;
    const current = new Map(siblings.map((s) => [s.id, s.position]));
    for (const [position, rowId] of ids.entries()) {
      if (current.get(rowId) !== position) {
        await tx
          .update(prize)
          .set({ position })
          .where(and(eq(prize.id, rowId), eq(prize.hackathonId, hackathonId)));
      }
    }
    return "ok" as const;
  });
  if (result === "stale") return { error: "The list changed. Reload and try again." };
  await publicReadCache.invalidate();
  revalidateHackathon(check.access.hackathon.slug, check.access.org.id, hackathonId);
  return { ok: true, message: "Order updated" };
}
