/**
 * Participant filters shared by the participants page and its CSV export link. The API parses
 * the same query (`ParseFilters`) and returns the effective view filters; these constants
 * drive the filter menus.
 */

export const PAGE_SIZE = 30;

/** Unfinished: a draft row, or a registration imported as incomplete (Unstop "Reg. Status"). */
export const isIncomplete = (r: { review: string; answers: Record<string, unknown> }) =>
  r.review === "incomplete" ||
  (r.answers._import as { status?: string } | undefined)?.status === "Incomplete";

export const PROGRESS_STATES = [
  { value: "submitted", label: "Submitted" },
  { value: "not_submitted", label: "Not submitted" },
  { value: "eligible", label: "Eligible" },
  { value: "incomplete", label: "Forms incomplete" },
  { value: "awaiting", label: "Under review" },
  { value: "shortlisted", label: "Selected" },
  { value: "waitlisted", label: "Waitlisted" },
  { value: "rejected", label: "Rejected" },
] as const;

export const TEAM_STATES = [
  { value: "with", label: "In a team" },
  { value: "without", label: "Solo / no team" },
  { value: "complete", label: "Team meets the minimum size" },
  { value: "incomplete", label: "Team below the minimum size" },
  { value: "full", label: "Team is full" },
] as const;

export const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
  { value: "team", label: "Team name" },
] as const;

type Values<T extends readonly { value: string }[]> = T[number]["value"];

export type ParticipantFilters = {
  q?: string;
  review?: "pending" | "approved" | "waitlisted" | "rejected" | "withdrawn" | "incomplete";
  /** Round view: approved builders who cleared every earlier round. */
  round?: string;
  /** Submission state, in one round (`progressPhase`) or any. */
  progressPhase?: string;
  progressState?: Values<typeof PROGRESS_STATES>;
  team?: Values<typeof TEAM_STATES>;
  /** Track id, or "none". */
  track?: string;
  role?: "student" | "professional" | "founder" | "other";
  gender?: "female" | "male" | "non_binary" | "prefer_not" | "unspecified";
  checkedIn?: "yes" | "no";
  sort?: Values<typeof SORTS>;
  page?: number;
};

export type Round = {
  id: string;
  title: string;
  elimination: boolean;
  startsAt: Date;
  endsAt: Date;
  /** The forms a team must answer to be eligible here. */
  requiredForms: number;
  /** When participants could first see this round's decisions (null: not published). */
  resultsPublishedAt: Date | null;
};

/** A submission round with how many builders are in it, for the round sidebar. */
export type RoundSummary = Round & { count: number };
