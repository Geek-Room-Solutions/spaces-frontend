"use server";

import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { registration } from "@/db/schema";
import { composerFields, composerResult, composerScope } from "@/lib/server/email-composer";

import { assertBulkEmailQuota, ConsoleError, hackathonAction } from "../action";
import {
  decideRound,
  emailsForUsers,
  parseParticipantFilters,
  participantIds,
  setCheckedIn,
  setReview,
  viewFilters,
} from "../participants";

const ids = z.preprocess(
  (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]),
  z.array(z.string().min(1).max(64)).max(1000, "Select fewer items at a time."),
);

async function userIdsOf(hackathonId: string, registrationIds: string[]) {
  const rows = await db
    .select({ userId: registration.userId })
    .from(registration)
    .where(
      and(eq(registration.hackathonId, hackathonId), inArray(registration.id, registrationIds)),
    );
  return rows.map((r) => r.userId);
}

const view = {
  /** "1" when the bulk bar's "select all" covers every page of the current view. */
  allMatching: z.literal("1").optional(),
  /** The view's query string, to list everyone in it again on the server. */
  view: z.string().max(2000).optional(),
};

/** The ticked rows, or everyone in the view when "select all" covers every page. */
async function selection(hackathonId: string, ticked: string[], allMatching?: "1", query?: string) {
  if (allMatching !== "1") return ticked;
  const parsed = parseParticipantFilters(new URLSearchParams(query ?? ""));
  return participantIds(hackathonId, viewFilters(parsed, parsed.round));
}

/**
 * Bulk bar on the participants table: decisions, check-in, or an email. Decisions never
 * email anyone; the organizer sends the matching email from the view afterwards.
 */
export const participantsBulkAction = hackathonAction(
  "participants",
  z.object({
    ids,
    ...view,
    intent: z.enum([
      "approved",
      "rejected",
      "waitlisted",
      "pending",
      "checkin",
      "checkout",
      "email",
      "advance",
      "waitlist",
      "eliminate",
    ]),
    roundId: z.string().min(1).max(64).optional(),
    subject: z.string().trim().max(140).optional(),
    message: z.string().trim().max(5000).optional(),
    emailPurpose: z.enum(["event_update", "marketing"]).optional(),
    ...composerFields,
  }),
  async (
    {
      ids: ticked,
      allMatching,
      view: query,
      intent,
      roundId,
      subject,
      message,
      emailPurpose,
      ...draft
    },
    access,
  ) => {
    const { hackathon: h } = access;
    const ids = await selection(h.id, ticked, allMatching, query);
    if (!ids.length) throw new ConsoleError("Select at least one participant.");
    const plural = (n: number) => `${n} ${n === 1 ? "participant" : "participants"}`;

    if (intent === "advance" || intent === "waitlist" || intent === "eliminate") {
      // Round results are submission decisions, so they need the submissions permission too.
      if (!access.permissions.includes("submissions"))
        throw new ConsoleError("You need access to submissions to decide round results.");
      if (!roundId) throw new ConsoleError("Open a round first.");
      const { updated, missing } = await decideRound(
        h.id,
        roundId,
        ids,
        intent === "advance" ? "shortlisted" : intent === "waitlist" ? "waitlisted" : "rejected",
      );
      if (!updated)
        throw new ConsoleError(
          "None of them has a submission in this round yet, so there's nothing to decide.",
        );
      const entries = `${updated} ${updated === 1 ? "entry" : "entries"}`;
      const skipped = missing ? `; ${missing} without a submission here were skipped` : "";
      return intent === "advance"
        ? `Selected ${entries} for the next round${skipped}`
        : intent === "waitlist"
          ? `Waitlisted ${entries} in this round${skipped}`
          : `Rejected ${entries} in this round${skipped}`;
    }

    if (intent === "checkin" || intent === "checkout") {
      const n = await setCheckedIn(h.id, ids, intent === "checkin");
      return intent === "checkin" ? `Checked in ${plural(n)}` : `Undid check-in for ${plural(n)}`;
    }

    if (intent === "email") {
      if (emailPurpose !== "event_update" && emailPurpose !== "marketing")
        throw new ConsoleError("Choose optional event updates or marketing email.");
      if (!subject || subject.length < 3) throw new ConsoleError("Add a subject.");
      if (!message || message.length < 5) throw new ConsoleError("Write a message.");
      await assertBulkEmailQuota(h.id);
      const people = await emailsForUsers(await userIdsOf(h.id, ids));
      const queued = Number(
        await composerResult(
          "queue",
          { ...draft, subject, message, emailPurpose, selection: ids },
          composerScope(access, "participants"),
          people.map((p) => ({ ...p, relationship: "registered" as const })),
        ),
      );
      return `Queued email for ${plural(queued)}`;
    }

    const updated = await setReview(h.id, ids, intent);
    const verb =
      intent === "approved"
        ? "Selected"
        : intent === "rejected"
          ? "Rejected"
          : intent === "waitlisted"
            ? "Waitlisted"
            : "Moved to pending";
    return `${verb} ${plural(updated.length)}`;
  },
);

export const previewParticipantsEmailAction = hackathonAction(
  "participants",
  z.object({
    ids,
    ...view,
    subject: z.string().trim().min(3).max(140),
    message: z.string().trim().min(5).max(5000),
    emailPurpose: z.enum(["event_update", "marketing"]),
    ...composerFields,
  }),
  async ({ ids: ticked, allMatching, view: query, ...draft }, access) => {
    const ids = await selection(access.hackathon.id, ticked, allMatching, query);
    if (!ids.length) throw new ConsoleError("Select at least one participant.");
    const people = await emailsForUsers(await userIdsOf(access.hackathon.id, ids));
    return String(
      await composerResult(
        "preview",
        { ...draft, selection: ids },
        composerScope(access, "participants"),
        people.map((p) => ({ ...p, relationship: "registered" as const })),
      ),
    );
  },
);

export const checkInAction = hackathonAction(
  "participants",
  z.object({
    registrationId: z.string().min(1),
    undo: z.literal("1").optional(),
    roundKey: z.string().min(1).max(64).optional(),
  }),
  async ({ registrationId, undo, roundKey }, { hackathon: h }) => {
    const passes = await import("../checkin-passes");
    // A round desk admits only builders in that round, against that round's pass.
    if (roundKey && roundKey !== passes.EVENT_ROUND) {
      await passes.roundCheckIn(h.id, roundKey, registrationId, !undo);
      return undo ? "Check-in undone" : "Checked in";
    }
    const updated = await setCheckedIn(h.id, [registrationId], !undo);
    if (!updated) throw new ConsoleError("Only approved, active participants can check in.");
    await passes.markEventPass(h.id, registrationId, !undo);
    return undo ? "Check-in undone" : "Checked in";
  },
);
