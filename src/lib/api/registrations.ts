import "server-only";

import { cache } from "react";

import type { RegistrationTarget } from "@/lib/programs";
import type { QuestionCondition, QuestionType } from "@/lib/registration-logic";
import type { Gender } from "@/lib/validation/registration";
import type { ParticipantRole, Program, ProgramMode } from "@/types/program";

import { toCertificate, type ApiCertificate, type Certificate } from "./certificates";
import { api, apiOrNull } from "./client";
import { toDate, toDateOrNull } from "./dates";
import type { Membership } from "./users";

/** T as it travels: the named Date fields are RFC 3339 strings (`null` stays `null`). */
type Wire<T, K extends keyof T> = Omit<T, K> & {
  [P in K]: null extends T[P] ? string | null : string;
};

export type ReviewStatus = "pending" | "approved" | "rejected" | "waitlisted";
export type SubmissionStatus =
  | "submitted"
  | "under_review"
  | "shortlisted"
  | "rejected"
  | "waitlisted";
export type Answers = Record<string, string>;

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  joinedAt: Date;
};

export type TeamInvite = {
  id: string;
  teamId: string;
  email: string;
  invitedBy: string | null;
  createdAt: Date;
};

export type Team = {
  id: string;
  hackathonId: string;
  name: string;
  inviteCode: string;
  leaderId: string;
  trackId: string | null;
  createdAt: Date;
  invites: TeamInvite[];
  members: TeamMember[];
};

/** The builder's active registration with their team (`getUserRegistration`). */
export type UserRegistration = {
  id: string;
  hackathonId: string;
  userId: string;
  teamId: string | null;
  status: "registered" | "withdrawn";
  review: ReviewStatus;
  role: ParticipantRole;
  gender: Gender | null;
  organisation: string;
  country: string | null;
  phone: string | null;
  graduationYear: number | null;
  /** What a working professional gave when registering. */
  jobTitle: string | null;
  experienceYears: number | null;
  motivation: string | null;
  answers: Answers;
  referral: string | null;
  checkedInAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  team: Team | null;
};

type ApiTeam = Omit<Team, "createdAt" | "invites" | "members"> & {
  createdAt: string;
  invites: Wire<TeamInvite, "createdAt">[];
  members: Wire<TeamMember, "joinedAt">[];
};
type ApiRegistration = Omit<
  UserRegistration,
  "checkedInAt" | "createdAt" | "updatedAt" | "team"
> & {
  checkedInAt: string | null;
  createdAt: string;
  updatedAt: string;
  team: ApiTeam | null;
  slug?: string;
};

function toRegistration({ slug: _slug, ...r }: ApiRegistration): UserRegistration {
  return {
    ...r,
    answers: r.answers ?? {},
    checkedInAt: toDateOrNull(r.checkedInAt),
    createdAt: toDate(r.createdAt),
    updatedAt: toDate(r.updatedAt),
    team: r.team
      ? {
          ...r.team,
          createdAt: toDate(r.team.createdAt),
          invites: r.team.invites.map((i) => ({ ...i, createdAt: toDate(i.createdAt) })),
          members: r.team.members.map((m) => ({ ...m, joinedAt: toDate(m.joinedAt) })),
        }
      : null,
  };
}

// ---------------------------------------------------------------------------------------------
// Register page

export type RegistrationQuestion = {
  id: string;
  label: string;
  helpText: string | null;
  type: QuestionType;
  required: boolean;
  options: string[];
  /** Ask only for some answers to an earlier question (or some roles); null = always. */
  showIf: QuestionCondition | null;
};

/** `GET /programs/{slug}/registration-form`; the last fields are defaults unless relevant. */
export type RegistrationForm = {
  program: Program;
  target: RegistrationTarget;
  signedIn: boolean;
  registered: boolean;
  rejected: boolean;
  allowed: boolean;
  needsVerification: boolean;
  questions: RegistrationQuestion[];
  lastPhone: string | null;
  rules: string[];
  seatsLeft: number | null;
};

/** Published program plus the signed-in builder's state for it; null when not published. */
export const getRegistrationForm = cache((slug: string) =>
  apiOrNull<RegistrationForm>(`/api/v1/programs/${encodeURIComponent(slug)}/registration-form`),
);

// ---------------------------------------------------------------------------------------------
// My programs (/dashboard)

/**
 * The builder's dashboard home: pending organization invites are accepted first (by the
 * API), then active registrations newest first with their program (any status) and the
 * organization memberships.
 */
export async function getMyPrograms() {
  const data = await api<{
    registrations: ApiRegistration[];
    programs: (Program | null)[];
    memberships: Membership[];
  }>("/api/v1/me/programs");
  return {
    registrations: data.registrations.map((r) => ({ ...toRegistration(r), slug: r.slug ?? "" })),
    programs: data.programs,
    memberships: data.memberships ?? [],
  };
}

// ---------------------------------------------------------------------------------------------
// Program dashboard (/dashboard/[slug])

export type DashboardTab = "overview" | "team" | "submissions" | "mentors" | "events" | "channels";

export type CertificateSettings = {
  enabled: boolean;
  signatory?: string;
  signatoryTitle?: string;
  requireSubmission?: boolean;
};

/** The event row as the builder dashboard renders it (no console-only columns). */
export type DashboardHackathon = {
  id: string;
  organizationId: string;
  slug: string;
  title: string;
  tagline: string;
  organizerLabel: string | null;
  status: "draft" | "published" | "archived";
  categories: Program["categories"];
  mode: ProgramMode;
  city: Program["city"];
  venue: string;
  country: string | null;
  region: string | null;
  cityName: string | null;
  onlinePlatform: string | null;
  startDate: Date;
  endDate: Date;
  dateLabel: string | null;
  registrationDeadline: Date | null;
  participation: "individual" | "team";
  teamMin: number;
  teamMax: number;
  requireApproval: boolean;
  resultsPublishedAt: Date | null;
  certificates: CertificateSettings;
  prizePool: string | null;
  banner: string;
  logo: string | null;
  externalUrl: string | null;
  contactEmail: string | null;
  communityUrl: string | null;
  /** Where participants talk; empty unless the builder is approved. */
  communityChannels: { label: string; url: string }[];
  organization: { name: string; slug: string };
};

export type Phase = {
  id: string;
  hackathonId: string;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  mode: ProgramMode;
  elimination: boolean;
  showInTimeline: boolean;
  acceptsSubmissions: boolean;
  position: number;
  createdAt: Date;
  updatedAt: Date;
  /** Rounds only: when the round's results were published (null: not yet). */
  resultsPublishedAt: Date | null;
  /** Rounds only: how many forms a team must answer to be eligible. */
  requiredForms: number;
};

export type Submission = {
  id: string;
  phaseId: string;
  hackathonId: string;
  ownerKey: string;
  teamId: string | null;
  submittedBy: string;
  title: string;
  /** What the team may see: a decision only once its round's results are published. */
  status: SubmissionStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type Announcement = {
  id: string;
  hackathonId: string;
  title: string;
  body: string;
  audience: "everyone" | "approved" | "pending" | "shortlisted" | "track" | "round";
  audienceTrackId: string | null;
  audienceRoundId: string | null;
  pinned: boolean;
  createdAt: Date;
  updatedAt: Date | null;
};

export type DashboardPerson = {
  id: string;
  hackathonId: string;
  kind: "judge" | "mentor" | "contact";
  name: string;
  email: string;
  industry: string | null;
  about: string | null;
  linkedinUrl: string | null;
  /** Photo URL, when the organizer added one. */
  image?: string | null;
  showOnPage: boolean;
  createdAt: Date;
};

export type SideEvent = {
  id: string;
  hackathonId: string;
  title: string;
  description: string | null;
  startsAt: Date;
  endsAt: Date | null;
  mode: ProgramMode;
  link: string | null;
};

export type Resource = {
  id: string;
  hackathonId: string;
  title: string;
  url: string;
  description: string | null;
  position: number;
};

export type Track = {
  id: string;
  hackathonId: string;
  title: string;
  description: string;
  position: number;
  /** Docs or folders with more context on the problem statement. */
  links?: { label: string; url: string }[];
};

export type Win = { prize: string; value: string; project: string };

export type ReadyDashboard = {
  hackathon: DashboardHackathon;
  registration: UserRegistration;
  phases: Phase[];
  submissions: Submission[];
  announcements: Announcement[];
  mentors: DashboardPerson[];
  contacts: DashboardPerson[];
  events: SideEvent[];
  resources: Resource[];
  tracks: Track[];
  wins: Win[];
  /** Team tab: tracks are announced (`tracks` is empty until they are). */
  tracksRevealed: boolean;
  /** Team tab: members can't change once registrations close or the event is over. */
  teamsLocked: boolean;
  /** Team tab: the track choice closes with the first round's submissions. */
  tracksLocked: boolean;
  /** Loaded on the overview tab only. */
  certificate: Certificate | null;
};

/** `getEventDashboard`: not registered → `registration: null` (the page sends them away). */
export type EventDashboard =
  | { hackathon: DashboardHackathon | null; registration: null }
  | ReadyDashboard;

type ApiHackathon = Wire<
  DashboardHackathon,
  "startDate" | "endDate" | "registrationDeadline" | "resultsPublishedAt"
>;
type ApiDashboard = {
  hackathon: ApiHackathon | null;
  registration: ApiRegistration | null;
  phases?: Wire<Phase, "startsAt" | "endsAt" | "createdAt" | "updatedAt" | "resultsPublishedAt">[];
  submissions?: Wire<Submission, "createdAt" | "updatedAt">[];
  announcements?: Wire<Announcement, "createdAt" | "updatedAt">[];
  mentors?: Wire<DashboardPerson, "createdAt">[];
  contacts?: Wire<DashboardPerson, "createdAt">[];
  events?: Wire<SideEvent, "startsAt" | "endsAt">[];
  resources?: Resource[];
  tracks?: Track[];
  wins?: Win[];
  tracksRevealed?: boolean;
  teamsLocked?: boolean;
  tracksLocked?: boolean;
  certificate?: ApiCertificate | null;
};

const toHackathon = (h: ApiHackathon): DashboardHackathon => ({
  ...h,
  certificates: h.certificates ?? { enabled: false },
  startDate: toDate(h.startDate),
  endDate: toDate(h.endDate),
  registrationDeadline: toDateOrNull(h.registrationDeadline),
  resultsPublishedAt: toDateOrNull(h.resultsPublishedAt),
});

const toPerson = (p: Wire<DashboardPerson, "createdAt">): DashboardPerson => ({
  ...p,
  createdAt: toDate(p.createdAt),
});

/**
 * One tab of a program dashboard (only that tab's data is loaded). Null for an unknown slug.
 */
export const getEventDashboard = cache(
  async (slug: string, tab: DashboardTab): Promise<EventDashboard | null> => {
    const data = await apiOrNull<ApiDashboard>(`/api/v1/me/programs/${encodeURIComponent(slug)}`, {
      query: { tab },
    });
    if (!data) return null;
    if (!data.registration || !data.hackathon)
      return { hackathon: data.hackathon ? toHackathon(data.hackathon) : null, registration: null };
    return {
      hackathon: toHackathon(data.hackathon),
      registration: toRegistration(data.registration),
      phases: (data.phases ?? []).map((p) => ({
        ...p,
        startsAt: toDate(p.startsAt),
        endsAt: toDate(p.endsAt),
        createdAt: toDate(p.createdAt),
        updatedAt: toDate(p.updatedAt),
        resultsPublishedAt: toDateOrNull(p.resultsPublishedAt),
        requiredForms: p.requiredForms ?? 0,
      })),
      submissions: (data.submissions ?? []).map((s) => ({
        ...s,
        createdAt: toDate(s.createdAt),
        updatedAt: toDate(s.updatedAt),
      })),
      announcements: (data.announcements ?? []).map((a) => ({
        ...a,
        createdAt: toDate(a.createdAt),
        updatedAt: toDateOrNull(a.updatedAt),
      })),
      mentors: (data.mentors ?? []).map(toPerson),
      contacts: (data.contacts ?? []).map(toPerson),
      events: (data.events ?? []).map((e) => ({
        ...e,
        startsAt: toDate(e.startsAt),
        endsAt: toDateOrNull(e.endsAt),
      })),
      resources: data.resources ?? [],
      tracks: data.tracks ?? [],
      wins: data.wins ?? [],
      tracksRevealed: data.tracksRevealed ?? true,
      teamsLocked: data.teamsLocked ?? false,
      tracksLocked: data.tracksLocked ?? false,
      certificate: data.certificate ? toCertificate(data.certificate) : null,
    };
  },
);
