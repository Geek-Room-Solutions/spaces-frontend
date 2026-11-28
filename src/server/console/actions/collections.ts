"use server";

import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { hackathonPerson, referralLink, resource, sideEvent, track } from "@/db/schema";
import { composerFields, composerResult, composerScope } from "@/lib/server/email-composer";
import { fromLocalInput, slugify } from "@/lib/utils";
import { webUrl } from "@/lib/validation/url";
import { withinEmailLimit } from "@/lib/server/rate-limit";

import { ConsoleError, hackathonAction } from "../action";

const optional = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const url = webUrl();
const id = z.string().min(1);
// Top level on purpose: the bundler treats inline functions in a "use server" export as actions.
const idList = z.preprocess(
  (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]),
  z.array(id).max(500),
);

const personSchema = z.object({
  kind: z.enum(["judge", "mentor", "contact"]),
  name: z.string().trim().min(2, "Name is required").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{7,16}$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  industry: optional(80),
  about: optional(600),
  linkedinUrl: url.optional().or(z.literal("")),
  showOnPage: z
    .literal("on")
    .optional()
    .transform((v) => v === "on"),
});

export const addPersonAction = hackathonAction(
  "program",
  personSchema,
  async (p, { hackathon: h }) => {
    const added = await db
      .insert(hackathonPerson)
      .values({
        hackathonId: h.id,
        ...p,
        phone: p.phone || null,
        industry: p.industry || null,
        about: p.about || null,
        linkedinUrl: p.linkedinUrl || null,
      })
      .onConflictDoNothing()
      .returning({ id: hackathonPerson.id });
    if (!added.length) throw new ConsoleError(`${p.email} is already on this list.`);
    return `${p.name} added`;
  },
);

export const updatePersonAction = hackathonAction(
  "program",
  personSchema.omit({ kind: true }).extend({ personId: id }),
  async ({ personId, ...p }, { hackathon: h }) => {
    await db
      .update(hackathonPerson)
      .set({
        ...p,
        phone: p.phone || null,
        industry: p.industry || null,
        about: p.about || null,
        linkedinUrl: p.linkedinUrl || null,
      })
      .where(and(eq(hackathonPerson.id, personId), eq(hackathonPerson.hackathonId, h.id)));
    return `${p.name} updated`;
  },
);

const peopleEmailSchema = z.object({
  personIds: idList,
  subject: z.string().trim().min(3).max(140),
  message: z.string().trim().min(5).max(5000),
  emailPurpose: z.enum(["event_update", "marketing"]),
  ...composerFields,
});

async function selectedPeople(hackathonId: string, personIds: string[]) {
  if (!personIds.length) throw new ConsoleError("Pick at least one person to email.");
  const people = await db
    .select({ email: hackathonPerson.email, kind: hackathonPerson.kind })
    .from(hackathonPerson)
    .where(
      and(eq(hackathonPerson.hackathonId, hackathonId), inArray(hackathonPerson.id, personIds)),
    );
  return people.map((p) => ({
    email: p.email,
    ...(p.kind === "judge" || p.kind === "mentor" ? { relationship: p.kind } : {}),
  }));
}

export const previewPeopleEmailAction = hackathonAction(
  "program",
  peopleEmailSchema,
  async ({ personIds, ...draft }, access) => {
    const people = await selectedPeople(access.hackathon.id, personIds);
    return String(
      await composerResult(
        "preview",
        { ...draft, selection: personIds },
        composerScope(access, "people"),
        people,
      ),
    );
  },
);

/** Optional email to opted-in contacts; imported addresses alone are not consent. */
export const emailPeopleAction = hackathonAction(
  "program",
  peopleEmailSchema,
  async ({ personIds, subject, message, emailPurpose, ...draft }, access) => {
    const { hackathon: h, session } = access;
    if (emailPurpose !== "event_update" && emailPurpose !== "marketing")
      throw new ConsoleError("Choose optional event updates or marketing email.");
    if (!personIds.length) throw new ConsoleError("Pick at least one person to email.");
    const people = await selectedPeople(h.id, personIds);
    if (!people.length) throw new ConsoleError("Pick at least one person to email.");
    // These are addresses the organizer typed in, so cap recipients per sender.
    if (!(await withinEmailLimit(`people:${session.user.id}`, 200, people.length))) {
      throw new ConsoleError("You've emailed a lot of people in the last hour. Try again later.");
    }
    const queued = Number(
      await composerResult(
        "queue",
        { ...draft, subject, message, emailPurpose, selection: personIds },
        composerScope(access, "people"),
        people,
      ),
    );
    return `Queued email for ${queued} ${queued === 1 ? "person" : "people"}`;
  },
);

export const removePersonAction = hackathonAction(
  "program",
  z.object({ personId: id }),
  async ({ personId }, { hackathon: h }) => {
    await db
      .delete(hackathonPerson)
      .where(and(eq(hackathonPerson.id, personId), eq(hackathonPerson.hackathonId, h.id)));
    return "Removed";
  },
);

const trackSchema = z.object({
  title: z.string().trim().min(2, "Name the track").max(100),
  description: optional(1000),
  position: z.coerce.number().int().min(0).default(0),
});

export const addTrackAction = hackathonAction(
  "program",
  trackSchema,
  async (t, { hackathon: h }) => {
    await db.insert(track).values({
      hackathonId: h.id,
      title: t.title,
      description: t.description ?? "",
      position: t.position,
    });
    return "Track added";
  },
);

export const updateTrackAction = hackathonAction(
  "program",
  trackSchema.omit({ position: true }).extend({ trackId: id }),
  async ({ trackId, title, description }, { hackathon: h }) => {
    await db
      .update(track)
      .set({ title, description: description ?? "" })
      .where(and(eq(track.id, trackId), eq(track.hackathonId, h.id)));
    return "Track updated";
  },
);

export const removeTrackAction = hackathonAction(
  "program",
  z.object({ trackId: id }),
  async ({ trackId }, { hackathon: h }) => {
    // Teams and track announcements drop the track via ON DELETE SET NULL.
    await db.delete(track).where(and(eq(track.id, trackId), eq(track.hackathonId, h.id)));
    return "Track removed";
  },
);

const resourceSchema = z.object({
  title: z.string().trim().min(2, "Add a title").max(120),
  url,
  description: optional(400),
  position: z.coerce.number().int().min(0).default(0),
});

export const addResourceAction = hackathonAction(
  "program",
  resourceSchema,
  async (r, { hackathon: h }) => {
    await db.insert(resource).values({
      hackathonId: h.id,
      title: r.title,
      url: r.url,
      description: r.description || null,
      position: r.position,
    });
    return "Resource added";
  },
);

export const updateResourceAction = hackathonAction(
  "program",
  resourceSchema.omit({ position: true }).extend({ resourceId: id }),
  async ({ resourceId, ...r }, { hackathon: h }) => {
    await db
      .update(resource)
      .set({ title: r.title, url: r.url, description: r.description || null })
      .where(and(eq(resource.id, resourceId), eq(resource.hackathonId, h.id)));
    return "Resource updated";
  },
);

export const removeResourceAction = hackathonAction(
  "program",
  z.object({ resourceId: id }),
  async ({ resourceId }, { hackathon: h }) => {
    await db
      .delete(resource)
      .where(and(eq(resource.id, resourceId), eq(resource.hackathonId, h.id)));
    return "Resource removed";
  },
);

const localDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Pick a date and time")
  .transform(fromLocalInput);

const optionalEnd = localDate.optional().or(z.literal("").transform(() => undefined));

const eventSchema = z.object({
  title: z.string().trim().min(2, "Add a title").max(120),
  description: optional(600),
  startsAt: localDate,
  endsAt: optionalEnd,
  mode: z.enum(["online", "offline", "hybrid"]),
  link: url.optional().or(z.literal("")),
});

function eventValues(e: z.infer<typeof eventSchema>) {
  if (e.endsAt && e.endsAt <= e.startsAt)
    throw new ConsoleError("An event must end after it starts.");
  return {
    title: e.title,
    description: e.description || null,
    startsAt: e.startsAt,
    endsAt: e.endsAt ?? null,
    mode: e.mode,
    link: e.link || null,
  };
}

export const addEventAction = hackathonAction(
  "program",
  eventSchema,
  async (e, { hackathon: h }) => {
    await db.insert(sideEvent).values({ hackathonId: h.id, ...eventValues(e) });
    return "Event added";
  },
);

export const updateEventAction = hackathonAction(
  "program",
  eventSchema.extend({ eventId: id }),
  async ({ eventId, ...e }, { hackathon: h }) => {
    await db
      .update(sideEvent)
      .set(eventValues(e))
      .where(and(eq(sideEvent.id, eventId), eq(sideEvent.hackathonId, h.id)));
    return "Event updated";
  },
);

export const removeEventAction = hackathonAction(
  "program",
  z.object({ eventId: id }),
  async ({ eventId }, { hackathon: h }) => {
    await db
      .delete(sideEvent)
      .where(and(eq(sideEvent.id, eventId), eq(sideEvent.hackathonId, h.id)));
    return "Event removed";
  },
);

export const addReferralAction = hackathonAction(
  "participants",
  z.object({
    label: z.string().trim().min(2, "Who is this link for?").max(80),
    code: optional(30),
  }),
  async ({ label, code }, { hackathon: h }) => {
    const finalCode = slugify(code || label, 30) || crypto.randomUUID().slice(0, 6);
    await db.insert(referralLink).values({ hackathonId: h.id, label, code: finalCode });
    return `Link created: ?ref=${finalCode}`;
  },
);

export const renameReferralAction = hackathonAction(
  "participants",
  z.object({ referralId: id, label: z.string().trim().min(2, "Who is this link for?").max(80) }),
  async ({ referralId, label }, { hackathon: h }) => {
    await db
      .update(referralLink)
      .set({ label })
      .where(and(eq(referralLink.id, referralId), eq(referralLink.hackathonId, h.id)));
    return "Link renamed";
  },
);

export const removeReferralAction = hackathonAction(
  "participants",
  z.object({ referralId: id }),
  async ({ referralId }, { hackathon: h }) => {
    await db
      .delete(referralLink)
      .where(and(eq(referralLink.id, referralId), eq(referralLink.hackathonId, h.id)));
    return "Link removed";
  },
);
