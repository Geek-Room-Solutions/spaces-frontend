import type { Program, ProgramCategory, ProgramStatus } from "@/types/program";

import { importedCounts } from "@/content/imported-registrations";

import { toDate, toEndDate } from "./dates";
import { CITY_LABELS, placeLabel } from "./location";

export const CATEGORY_LABELS: Record<ProgramCategory, string> = {
  hackathon: "Hackathon",
  "global-hackathon": "Global Hackathon",
  "vibe-a-thon": "Vibe-a-thon",
  ideathon: "Ideathon",
  reimaginathon: "Reimaginathon",
  meetup: "Meetup",
  workshop: "Workshop",
  session: "Session",
  hiring: "Hiring Hackathon",
};

export { CITY_LABELS };

/** Filter tabs shown on /programs, in display order. */
export const PROGRAM_FILTERS = [
  { value: "all", label: "All Programs" },
  { value: "hackathon", label: "Hackathons" },
  { value: "global-hackathon", label: "Global Hackathons" },
  { value: "vibe-a-thon", label: "Vibe-a-thons" },
  { value: "ideathon", label: "Ideathons" },
  { value: "reimaginathon", label: "Reimaginathons" },
  { value: "meetup", label: "Meetups" },
  { value: "workshop", label: "Workshops" },
  { value: "session", label: "Sessions" },
  { value: "hiring", label: "Hiring Hackathons" },
] as const satisfies readonly { value: ProgramCategory | "all"; label: string }[];

export type ProgramFilter = (typeof PROGRAM_FILTERS)[number]["value"];

export function getProgramStatus(program: Program, now = new Date()): ProgramStatus {
  if (now < toDate(program.startDate)) return "upcoming";
  if (now <= toEndDate(program.endDate)) return "live";
  return "ended";
}

export function isOpen(program: Program, now = new Date()) {
  return getProgramStatus(program, now) !== "ended";
}

const STATUS_ORDER: Record<ProgramStatus, number> = { live: 0, upcoming: 1, ended: 2 };

/** Open programs first (featured on top), then past programs newest first. */
export function sortPrograms(list: Program[], now = new Date()) {
  return [...list].sort((a, b) => {
    const sa = STATUS_ORDER[getProgramStatus(a, now)];
    const sb = STATUS_ORDER[getProgramStatus(b, now)];
    if (sa !== sb) return sa - sb;
    if (!!a.featured !== !!b.featured) return a.featured ? -1 : 1;
    return toDate(b.startDate).getTime() - toDate(a.startDate).getTime();
  });
}

export function filterPrograms(list: Program[], filter: ProgramFilter, query = "") {
  const q = query.trim().toLowerCase();
  return list.filter((p) => {
    if (filter !== "all" && !p.categories.includes(filter)) return false;
    if (!q) return true;
    return [p.title, p.organizer, p.venue, p.tagline, placeLabel(p), p.region ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });
}

/** Why registrations aren't being taken right now. */
export type ClosedReason = "ended" | "deadline" | "paused" | "full";

export type RegistrationTarget =
  | { kind: "platform"; href: string; closesAt: string }
  | { kind: "external"; href: string }
  | { kind: "closed"; reason: ClosedReason; href?: string };

/** When registrations close: the deadline, or the end of the program when none is set. */
export function registrationClosesAt(program: Program) {
  return program.registrationDeadline
    ? new Date(program.registrationDeadline)
    : toEndDate(program.endDate);
}

/** Seats left under the organizer's cap, or undefined when there is no cap. */
export function seatsLeft(program: Program) {
  if (!program.capacity) return undefined;
  return Math.max(0, program.capacity - (program.seatsTaken ?? 0));
}

function closedReason(program: Program, now: Date): ClosedReason | null {
  if (getProgramStatus(program, now) === "ended") return "ended";
  if (now > registrationClosesAt(program)) return "deadline";
  if (program.registrationsPaused) return "paused";
  if (seatsLeft(program) === 0) return "full";
  return null;
}

export function isRegistrationOpen(program: Program, now = new Date()) {
  return closedReason(program, now) === null;
}

/** Whether `email` may register when the organizer limits registrations to some domains. */
export function isEmailAllowed(email: string, domains: string[] | undefined) {
  if (!domains?.length) return true;
  const host = email.split("@")[1]?.toLowerCase() ?? "";
  return domains.some((d) => host === d || host.endsWith(`.${d}`));
}

/** Where the "Register Now" button should send a builder for this program. */
export function getRegistrationTarget(program: Program, now = new Date()): RegistrationTarget {
  const reason = closedReason(program, now);
  if (reason) return { kind: "closed", reason, href: program.externalUrl };
  if (program.externalUrl) return { kind: "external", href: program.externalUrl };
  return {
    kind: "platform",
    href: `/hackathons/${program.slug}/register`,
    closesAt: registrationClosesAt(program).toISOString(),
  };
}

/**
 * Headline numbers for a program: everyone registered (the imported baseline plus sign-ups
 * here) and projects submitted, both from the API. `importedCounts` is a floor for events whose
 * outside registrations aren't imported yet.
 */
export function programCounts(program: Program): { registered: number; submitted: number } {
  const registered = (program.participants ?? 0) + (program.registered ?? 0);
  const submitted = program.submitted ?? 0;
  // Until an event's outside registrations are imported, its final counts stand in.
  const imported = importedCounts[program.slug];
  if (imported)
    return {
      registered: Math.max(registered, imported.registered),
      submitted: Math.max(submitted, imported.submitted),
    };
  return { registered, submitted };
}

export const CLOSED_LABEL: Record<ClosedReason, string> = {
  ended: "Program ended",
  deadline: "Registrations closed",
  paused: "Registrations paused",
  full: "Registrations full",
};
