"use server";

import { randomUUID } from "node:crypto";

import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { siteConfig } from "@/config/site";
import { db } from "@/db";
import { announcement, phase } from "@/db/schema";
import {
  composerFields,
  composerResult,
  composerScope,
  defaultEmailComposer,
} from "@/lib/server/email-composer";
import { createEmailOutboxStore } from "@/lib/server/email-outbox-store";
import { reserveEmailPublication } from "@/lib/server/email-publication";

import { assertBulkEmailQuota, ConsoleError, hackathonAction } from "../action";
import { audienceRecipients, setTeamTrack, teamMemberEmails } from "../teams";

const list = z.preprocess(
  (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]),
  z.array(z.string().min(1).max(64)).max(1000, "Select fewer items at a time."),
);

/** Bulk bar on the teams table: email members, or set the track. */
export const teamsBulkAction = hackathonAction(
  "participants",
  z.object({
    teamIds: list,
    intent: z.enum(["email", "track"]),
    trackId: z.string().optional(),
    subject: z.string().trim().max(140).optional(),
    message: z.string().trim().max(5000).optional(),
    emailPurpose: z.enum(["event_update", "marketing"]).optional(),
    ...composerFields,
  }),
  async ({ teamIds, intent, trackId, subject, message, emailPurpose, ...draft }, access) => {
    const { hackathon: h } = access;
    if (!teamIds.length) throw new ConsoleError("Select at least one team.");
    if (intent === "track") {
      const n = await setTeamTrack(h.id, teamIds, trackId === "none" || !trackId ? null : trackId);
      return `Track updated for ${n} ${n === 1 ? "team" : "teams"}`;
    }
    if (emailPurpose !== "event_update" && emailPurpose !== "marketing")
      throw new ConsoleError("Choose optional event updates or marketing email.");
    if (!subject || subject.length < 3) throw new ConsoleError("Add a subject.");
    if (!message || message.length < 5) throw new ConsoleError("Write a message.");
    await assertBulkEmailQuota(h.id);
    const people = await teamMemberEmails(h.id, teamIds);
    const queued = Number(
      await composerResult(
        "queue",
        { ...draft, subject, message, emailPurpose, selection: teamIds },
        composerScope(access, "teams"),
        people.map((p) => ({ ...p, relationship: "registered" as const })),
      ),
    );
    return `Queued email for ${queued} ${queued === 1 ? "person" : "people"} across ${teamIds.length} teams`;
  },
);

export const previewTeamsEmailAction = hackathonAction(
  "participants",
  z.object({
    teamIds: list,
    subject: z.string().trim().min(3).max(140),
    message: z.string().trim().min(5).max(5000),
    emailPurpose: z.enum(["event_update", "marketing"]),
    ...composerFields,
  }),
  async ({ teamIds, ...draft }, access) => {
    if (!teamIds.length) throw new ConsoleError("Select at least one team.");
    const people = await teamMemberEmails(access.hackathon.id, teamIds);
    return String(
      await composerResult(
        "preview",
        { ...draft, selection: teamIds },
        composerScope(access, "teams"),
        people.map((p) => ({ ...p, relationship: "registered" as const })),
      ),
    );
  },
);

const audienceFields = {
  audience: z.enum(["everyone", "approved", "pending", "shortlisted", "track", "round"]),
  audienceTrackId: z.string().optional(),
  audienceRoundId: z.string().max(64).optional(),
  pinned: z
    .literal("on")
    .optional()
    .transform((v) => v === "on"),
};

const announcementSchema = z.object({
  title: z.string().trim().min(3, "Add a title").max(140),
  body: z.string().trim().min(5, "Write the announcement").max(5000),
  email: z.literal("on").optional(),
  /** One per form; a repeated or concurrent submit of the same form publishes once. */
  draftToken: z.uuid().optional(),
  ...audienceFields,
});

function trackFor(audience: string, trackId?: string) {
  if (audience !== "track") return null;
  if (!trackId) throw new ConsoleError("Pick the track this is for.");
  return trackId;
}

/** The round an announcement is for; it must be one of this event's submission rounds. */
async function roundFor(hackathonId: string, audience: string, roundId?: string) {
  if (audience !== "round") return null;
  if (!roundId) throw new ConsoleError("Pick the round this is for.");
  const found = await db.query.phase.findFirst({
    where: and(
      eq(phase.id, roundId),
      eq(phase.hackathonId, hackathonId),
      eq(phase.acceptsSubmissions, true),
    ),
    columns: { id: true },
  });
  if (!found) throw new ConsoleError("That round no longer exists.");
  return found.id;
}

/**
 * Publishes to dashboards and, when asked, emails everyone in the audience. Announcements
 * are essential event mail, so they reach every registered participant in the audience
 * (suppressed addresses excepted), not only those who opted into optional updates.
 */
export const publishAnnouncementAction = hackathonAction(
  "announcements",
  announcementSchema,
  async (
    { title, body, email, draftToken, audience, audienceTrackId, audienceRoundId, pinned },
    access,
  ) => {
    const { hackathon: h, session } = access;
    const trackId = trackFor(audience, audienceTrackId);
    const roundId = await roundFor(h.id, audience, audienceRoundId);
    if (!draftToken) throw new ConsoleError("Reload the page and try again.");
    if (email) await assertBulkEmailQuota(h.id);
    const people = email ? await audienceRecipients(h.id, audience, roundId ?? trackId) : [];
    if (email && !people.length)
      throw new ConsoleError("No one is in this audience yet, so there's no one to email.");
    const composer = await defaultEmailComposer();
    const scope = composerScope(access, "announcements");
    const dashboard = `${siteConfig.url}/dashboard/${encodeURIComponent(h.slug)}`;
    const announcementId = randomUUID();
    const queued = await db.transaction(async (tx) => {
      // Reserve the form, not recipients: replays and double clicks publish exactly once.
      // Any later failure rolls this reservation back with the rest of the transaction.
      if (!(await reserveEmailPublication(tx, composer.publicationKey(draftToken, scope))))
        throw new ConsoleError("This announcement was already published.");
      const count = email
        ? await createEmailOutboxStore(tx).enqueue(
            people.map((p) => ({
              to: p.email,
              deduplicationKey: `event-announcement:${announcementId}`,
              context: {
                purpose: "service" as const,
                template: "event-announcement" as const,
                eventId: h.id,
                eventTitle: h.title,
                eventSlug: h.slug,
                ...(access.org ? { organizationId: access.org.id } : {}),
                relationship: "registered" as const,
                actionUrl: dashboard,
                actionLabel: "Open your dashboard",
              },
              subject: `[${h.title}] ${title}`,
              text: `Hi ${p.name},\n\n${body}\n\n${h.title} team`,
            })),
          )
        : 0;
      await tx.insert(announcement).values({
        id: announcementId,
        hackathonId: h.id,
        title,
        body,
        audience,
        audienceTrackId: trackId,
        audienceRoundId: roundId,
        pinned,
        emailed: 0,
        emailQueued: count,
        createdBy: session.user.id,
      });
      return count;
    });
    return email
      ? `Published and emailed ${queued} ${queued === 1 ? "person" : "people"}`
      : "Published to participant dashboards";
  },
);

/** Edits what dashboards show; emails already sent aren't resent. */
export const updateAnnouncementAction = hackathonAction(
  "announcements",
  announcementSchema
    .omit({ email: true, draftToken: true })
    .extend({ announcementId: z.string().min(1) }),
  async (
    { announcementId, audience, audienceTrackId, audienceRoundId, ...rest },
    { hackathon: h },
  ) => {
    await db
      .update(announcement)
      .set({
        ...rest,
        audience,
        audienceTrackId: trackFor(audience, audienceTrackId),
        audienceRoundId: await roundFor(h.id, audience, audienceRoundId),
        updatedAt: new Date(),
      })
      .where(and(eq(announcement.id, announcementId), eq(announcement.hackathonId, h.id)));
    return "Announcement updated";
  },
);

export const pinAnnouncementAction = hackathonAction(
  "announcements",
  z.object({ announcementId: z.string().min(1), pinned: z.enum(["1", "0"]) }),
  async ({ announcementId, pinned }, { hackathon: h }) => {
    await db
      .update(announcement)
      .set({ pinned: pinned === "1" })
      .where(and(eq(announcement.id, announcementId), eq(announcement.hackathonId, h.id)));
    return pinned === "1" ? "Pinned" : "Unpinned";
  },
);

export const deleteAnnouncementAction = hackathonAction(
  "announcements",
  z.object({ announcementId: z.string().min(1) }),
  async ({ announcementId }, { hackathon: h }) => {
    await db
      .delete(announcement)
      .where(and(eq(announcement.id, announcementId), eq(announcement.hackathonId, h.id)));
    return "Announcement deleted";
  },
);
