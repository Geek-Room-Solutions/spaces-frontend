import type { ParticipantFilters, RoundSummary } from "@/lib/console/participants";

import type { ParticipantRole } from "@/types/program";

import type { HackathonMode, RegistrationQuestionRow } from "./types";

/** What the participants, teams and check-in pages read off the hackathon. */
export type ParticipantsEvent = {
  id: string;
  slug: string;
  title: string;
  mode: HackathonMode;
  participation: "individual" | "team";
  teamMin: number;
  teamMax: number;
};

export type ReviewState = "pending" | "approved" | "waitlisted" | "rejected";

/** A listParticipants row. */
export type ParticipantRow = {
  id: string;
  userId: string;
  teamId: string | null;
  name: string;
  email: string;
  organisation: string;
  role: ParticipantRole;
  gender: string | null;
  phone: string | null;
  /** "incomplete": an unfinished registration (a draft row, or imported as incomplete). */
  review: ReviewState | "incomplete";
  /** "draft": started registering but never finished; the id is `draft:<userId>`. */
  status: "registered" | "withdrawn" | "draft";
  referral: string | null;
  /** Question id → answer text; `_import` holds an imported registration's details. */
  answers: Record<string, unknown>;
  motivation: string | null;
  teamName: string | null;
  checkedInAt: Date | null;
  graduationYear: number | null;
  /** The designation given at registration, else the profile's job title. */
  jobTitle: string | null;
  /** A working professional's years of experience, from registration. */
  experienceYears: number | null;
  skills: string[];
  city: string | null;
  country: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  twitterUrl: string | null;
  degree: string | null;
  /** Profile photo URL. */
  image: string | null;
  hasResume: boolean;
  createdAt: Date;
  /** The round of a round view, else the one they're working on now. */
  round: { id: string; title: string; elimination: boolean; requiredForms: number } | null;
  roundStatus: string | null;
  /** How many of the round's required forms the team answered, and whether that's all. */
  formsDone: number;
  eligible: boolean;
};

/** `GET /api/v1/hackathons/{id}/participants?…`. */
export type ParticipantsData = {
  hackathon: ParticipantsEvent;
  /** The effective view filters (a round view drops review; the all view drops round-only ones). */
  filters: ParticipantFilters;
  activeFilters: number;
  rounds: RoundSummary[];
  round: RoundSummary | null;
  rows: ParticipantRow[];
  total: number;
  page: number;
  pageSize: number;
  tracks: { id: string; title: string }[];
  questions: RegistrationQuestionRow[];
  counts: Partial<Record<ReviewState | "incomplete", number>> & { all: number; withdrawn: number };
  results: Record<
    | "not_submitted"
    | "eligible"
    | "incomplete"
    | "awaiting"
    | "shortlisted"
    | "waitlisted"
    | "rejected",
    number
  > | null;
};

/** A listTeams row. */
export type TeamRow = {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: Date;
  trackId: string | null;
  leaderName: string;
  leaderEmail: string;
  track: string | null;
  members: number;
  submissions: number;
  /** Each round's submission status for the team, keyed by phase id. */
  results: Record<string, string> | null;
  roster: { name: string; email: string; organisation: string }[] | null;
};

/** `GET /api/v1/hackathons/{id}/teams?…`. */
export type TeamsData = {
  hackathon: ParticipantsEvent;
  /** After the size and round-result filters. */
  teams: TeamRow[];
  tracks: { id: string; title: string }[];
  rounds: { id: string; title: string }[];
  /** The round in the URL, else the first submission round. */
  round: { id: string; title: string } | null;
  roundCounts: { awaiting: number; shortlisted: number; rejected: number };
  size: "incomplete" | "full" | "submitted" | "silent" | "";
  result: "awaiting" | "shortlisted" | "rejected" | "";
  counts: { all: number; incomplete: number; full: number; submitted: number; silent: number };
};

/** `GET /api/v1/hackathons/{id}/checkin?…`. */
export type CheckinData = {
  hackathon: ParticipantsEvent;
  rounds: RoundSummary[];
  round: RoundSummary | null;
  /** "event" or the round's phase id. */
  roundKey: string;
  counts: { total: number; arrived: number };
  eventCounts: { total: number; arrived: number };
  rows: {
    id: string;
    name: string;
    email: string;
    organisation: string;
    review: ReviewState;
    teamName: string | null;
    checkedInAt: Date | null;
    inRound: boolean;
  }[];
  passes: { eligible: number; passes: number; emailed: number; checkedIn: number };
  scans: { id: string; name: string; teamName: string | null; checkedInAt: Date | null }[];
  holders: {
    id: string;
    name: string;
    email: string;
    teamName: string | null;
    hasPass: boolean;
    emailedAt: Date | null;
    checkedInAt: Date | null;
  }[];
  holdersPage: number;
  holdersPageSize: number;
};
