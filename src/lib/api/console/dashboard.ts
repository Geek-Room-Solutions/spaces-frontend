import type { CheckedLink, Issue } from "@/lib/console/checks";
import type { CityCode, ParticipantRole } from "@/types/program";

import type {
  EventReview,
  HackathonMode,
  HackathonPersonRow,
  HackathonStatus,
  PersonKind,
  PhaseRow,
  ReferralLinkRow,
} from "./types";

/** The part of the hackathon row the dashboard and analytics render (console `HackathonSummary`). */
export type HackathonSummary = {
  id: string;
  organizationId: string;
  slug: string;
  title: string;
  tagline: string;
  status: HackathonStatus;
  review: EventReview;
  banner: string;
  mode: HackathonMode;
  city: CityCode;
  venue: string;
  country: string | null;
  region: string | null;
  cityName: string | null;
  onlinePlatform: string | null;
  audience: "global" | "country";
  audienceCountry: string | null;
  startDate: Date;
  endDate: Date;
  registrationDeadline: Date | null;
  participation: "individual" | "team";
  teamMin: number;
  teamMax: number;
  capacity: number | null;
  registrationsPaused: boolean;
};

/** getDashboardStats. */
export type DashboardStats = {
  /** Every page view of the public event page (impressions), all time. */
  views: number;
  /** Unique visitors (distinct browsers) since `trackedSince`. */
  visitors: number;
  /** IST day unique visitors were first counted (`YYYY-MM-DD`), or null before any. */
  trackedSince: string | null;
  participants: number;
  teams: number;
  submissions: number;
  /**
   * Registrations out of unique visitors (since `trackedSince`), in %; out of page views for
   * events from before visitor tracking.
   */
  conversion: number;
  submissionRate: number;
  /** Teams plus solo builders: who could submit. */
  entries: number;
  /** Entries that submitted at least once, in any round. */
  submittedEntries: number;
  review: Partial<Record<"pending" | "approved" | "rejected", number>>;
};

export type ReadinessItem = { label: string; done: boolean; required: boolean; href: string };

export type AttentionItem = { tone: "orange" | "teal" | "neutral"; title: string; href: string };

/** getEventHealth. */
export type EventHealth = {
  dates: Issue[];
  links: CheckedLink[];
  /** Links with a problem, errors first. */
  brokenLinks: CheckedLink[];
  errors: number;
  warnings: number;
};

/** `GET /api/v1/hackathons/{id}/dashboard`. */
export type DashboardData = {
  publicUrl: string;
  hackathon: HackathonSummary;
  stats: DashboardStats;
  readiness: ReadinessItem[];
  recent: {
    id: string;
    name: string;
    email: string;
    organisation: string;
    review: string;
    createdAt: Date;
  }[];
  attention: AttentionItem[];
  phases: PhaseRow[];
  health: EventHealth;
};

export type ReferralStat = { code: string; label: string; clicks: number; registrations: number };

/** getBreakdowns. */
export type Breakdowns = {
  roles: { key: ParticipantRole; value: number }[];
  orgs: { key: string; value: number }[];
  referrals: ReferralStat[];
  phases: { id: string; title: string; submissions: number }[];
};

/** `GET /api/v1/hackathons/{id}/analytics`. */
export type AnalyticsData = {
  hackathon: HackathonSummary;
  home: string | null;
  stats: DashboardStats;
  series: { day: string; value: number }[];
  breakdowns: Breakdowns;
  funnel: { teams: boolean; checkedIn: number; steps: { label: string; value: number }[] };
  sizes: { key: string; value: number }[];
  cities: { key: string; value: number }[];
  countries: { code: string | null; value: number }[];
  /** New participants, teams and submissions per IST day, oldest first. */
  activity: { day: string; participants: number; teams: number; submissions: number }[];
  /**
   * Page views, unique visitors and registrations per IST day, oldest first, from the first
   * counted visit (at least 14 days). Days before visitor tracking carry registrations only.
   */
  traffic: { day: string; views: number; visitors: number; registered: number }[];
  demographics: {
    genders: { key: string; value: number }[];
    years: { key: string; value: number }[];
    inTeam: number;
    solo: number;
    jobTitles: { key: string; value: number }[];
    skills: { key: string; value: number }[];
    heardFrom: { key: string; value: number }[];
  };
};

/** `GET /api/v1/hackathons/{id}/people/{kind}`. */
export type PeopleData = { kind: PersonKind; people: HackathonPersonRow[] };

/** `GET /api/v1/hackathons/{id}/referrals`. */
export type ReferralsData = {
  links: ReferralLinkRow[];
  referrals: ReferralStat[];
  pageUrl: string;
  /** Whether the public referral leaderboard is published, and where it lives. */
  public?: boolean;
  publicUrl?: string;
};
