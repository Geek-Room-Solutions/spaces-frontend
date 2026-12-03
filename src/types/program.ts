import type { Eligibility } from "@/lib/eligibility";
import type { RegistrationTarget } from "@/lib/programs";

/**
 * Domain model for a Geek Room program (hackathon, vibe-a-thon, meetup or hiring challenge).
 * Shaped so the static content files can later be swapped for a database without touching UI.
 */

export const PROGRAM_CATEGORIES = [
  "hackathon",
  "global-hackathon",
  "vibe-a-thon",
  "ideathon",
  "reimaginathon",
  "meetup",
  "workshop",
  "session",
  "hiring",
] as const;

export type ProgramCategory = (typeof PROGRAM_CATEGORIES)[number];

export type ParticipantRole = "student" | "professional" | "founder" | "other";

export type ProgramMode = "online" | "offline" | "hybrid";

export type ProgramStatus = "upcoming" | "live" | "ended";

/** Legacy city codes; "OTH" means the place is in `cityName` / `country`. */
export type CityCode = "NOI" | "GGN" | "DEL" | "NCR" | "BLR" | "HYD" | "WEB" | "GLB" | "OTH";

/** Inline text supporting **bold** segments, rendered by <RichText />. */
export type RichText = string;

export interface ProgramStage {
  id?: string;
  title: string;
  description: RichText;
  start: string;
  end: string;
  mode: ProgramMode;
  elimination?: boolean;
  acceptsSubmissions?: boolean;
}

export interface ProgramPrize {
  title: string;
  value: string;
  description: string;
  icon: "cash" | "credits" | "certificate" | "swag" | "job" | "other";
  winners?: string;
  sponsor?: string;
}

export interface ProgramSponsor {
  name: string;
  tier: string;
  logo: string;
  description: string;
  url?: string;
}

export interface ProgramRule {
  title: string;
  body: RichText[];
  list?: RichText[];
}

export interface ProgramFaq {
  question: string;
  answer: string;
}

export interface Program {
  /** Database id (absent only in seed content). */
  id?: string;
  slug: string;
  /** Hosting organization; set on everything read from the database. */
  organization?: { slug: string; name: string };
  status?: "draft" | "published" | "archived";
  participation?: "individual" | "team";
  /** How builders take part: registering here, or one response to the organizer's form. */
  entryMode?: "registration" | "form";
  /** ISO timestamp; registrations close at this point (defaults to the end date). */
  registrationDeadline?: string;
  requireApproval?: boolean;
  capacity?: number;
  /** Organizer paused new registrations. */
  registrationsPaused?: boolean;
  /** Only these email domains may register; empty = anyone. */
  allowedDomains?: string[];
  /** Who may register; absent = everyone. */
  eligibleRoles?: ParticipantRole[];
  /** Students' graduation years allowed (inclusive). */
  graduationYears?: { min?: number; max?: number };
  title: string;
  tagline: string;
  organizer: string;
  categories: ProgramCategory[];
  mode: ProgramMode;
  city: CityCode;
  venue: string;
  /** ISO 3166-1 alpha-2, for in-person and hybrid events. */
  country?: string;
  /** State or province, as the organizer typed it. */
  region?: string;
  /** City, as the organizer typed it. */
  cityName?: string;
  /** Where an online or hybrid event runs, e.g. Discord or Zoom. */
  onlinePlatform?: string;
  /** ISO dates (YYYY-MM-DD or full timestamp). */
  startDate: string;
  endDate: string;
  /** Override for when the date is known only to the month. */
  dateLabel?: string;
  banner: string;
  logo?: string;
  featured?: boolean;
  /** Participant count; for live platform programs, the baseline carried over from before launch. */
  participants?: number;
  /** Active registrations on this platform. */
  registered?: number;
  /** Registrations that count against `capacity` (active and not rejected). */
  seatsTaken?: number;
  teamSize?: { min: number; max: number };
  prizePool?: string;
  highlights: string[];
  overview: RichText[];
  overviewImage?: { src: string; alt: string };
  whyParticipate?: RichText[];
  /** Closing lines shown after "Why participate?" */
  outro?: RichText[];
  schedule?: ProgramStage[];
  themes?: {
    id?: string;
    title: string;
    description: string;
    /** Docs or folders with more context on the problem statement. */
    links?: { label: string; url: string }[];
  }[];
  prizes?: ProgramPrize[];
  sponsors?: ProgramSponsor[];
  eligibility?: RichText[];
  rules?: ProgramRule[];
  faqs?: ProgramFaq[];
  /** Where registration actually happens when it is not on this platform. */
  externalUrl?: string;
  contactEmail?: string;
}

/** What `GET /api/v1/programs/{slug}/me` returns: live registration state plus the builder's own. */
export interface MyRegistration {
  signedIn: boolean;
  registration: { review: "pending" | "approved" | "rejected" | "waitlisted" } | null;
  /** On form events: when this builder submitted the form (null until they do). */
  submission?: { submittedAt: string } | null;
  /** Computed from the database just now, so it beats a cached page. */
  target: RegistrationTarget;
  /** Null when there are no rules, or the profile doesn't say enough to judge. */
  eligibility: Eligibility | null;
}
