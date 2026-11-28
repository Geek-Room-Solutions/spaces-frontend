"use server";

import { z } from "zod";

import { assertBulkEmailQuota, ConsoleError, hackathonAction } from "../action";
import { checkInWithPass, emailPasses, generatePasses, passHolderIds } from "../checkin-passes";

const roundKey = z.string().trim().min(1).max(64);

/** Creates a unique QR pass for everyone in the round who doesn't have one yet. */
export const generatePassesAction = hackathonAction(
  "participants",
  z.object({ roundKey }),
  async ({ roundKey }, { hackathon: h }) => {
    const { created, removed } = await generatePasses(h.id, roundKey);
    const parts = [
      created
        ? `Created ${created} ${created === 1 ? "pass" : "passes"}`
        : "Everyone already has a pass",
    ];
    if (removed) parts.push(`withdrew ${removed} no longer in this round`);
    return parts.join("; ");
  },
);

const ids = z.preprocess(
  (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]),
  z.array(z.string().min(1).max(64)).max(1000, "Select fewer people at a time."),
);

/**
 * Emails passes in the round: every not-yet-sent one, or (scope "selected") exactly the
 * ticked people's, or everyone in the round when "select all" covers every page.
 */
export const emailPassesAction = hackathonAction(
  "participants",
  z.object({
    roundKey,
    scope: z.enum(["unsent", "selected"]).default("unsent"),
    ids,
    allMatching: z.literal("1").optional(),
  }),
  async ({ roundKey, scope, ids, allMatching }, access) => {
    const h = access.hackathon;
    const who =
      scope === "selected"
        ? allMatching === "1"
          ? await passHolderIds(h.id, roundKey)
          : ids
        : undefined;
    if (who && !who.length) throw new ConsoleError("Select at least one person.");
    await assertBulkEmailQuota(h.id);
    const queued = await emailPasses(h.id, roundKey, access.org?.id, who);
    if (!queued)
      throw new ConsoleError(
        who
          ? "None of them has a pass yet. Generate passes first."
          : "Every pass in this round has already been emailed.",
      );
    return `Emailed ${queued} ${queued === 1 ? "pass" : "passes"}`;
  },
);

/** Check-in from a scanned QR pass. */
export const passCheckInAction = hackathonAction(
  "participants",
  z.object({ token: z.string().min(1).max(64), undo: z.literal("1").optional() }),
  async ({ token, undo }, { hackathon: h }) => checkInWithPass(h.id, token, !!undo),
);
