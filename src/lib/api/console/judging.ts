import type { FormAnswer } from "@/lib/forms";

import type { AnnouncementRow, CollaboratorRow, EventPage, PhaseRow, PrizeRow } from "./types";

/** Shapes of the judging, announcements and event settings page reads. */

export type SubmissionStatus =
  | "submitted"
  | "under_review"
  | "shortlisted"
  | "waitlisted"
  | "rejected";

/** listSubmissions row. */
export type SubmissionRow = {
  id: string;
  title: string;
  status: SubmissionStatus;
  phaseId: string;
  teamName: string | null;
  author: string;
  authorEmail: string;
  updatedAt: Date;
};

/** `GET /orgs/{orgId}/hackathons/{id}/submissions`. */
export type SubmissionsPage = EventPage & {
  phases: PhaseRow[];
  active: PhaseRow | null;
  status: SubmissionStatus | null;
  all: SubmissionRow[];
  rows: SubmissionRow[];
};

type Person = { name: string; email: string };

/** One of the round's forms with the team's answers (null when it didn't answer). */
export type EntryForm = {
  id: string;
  title: string;
  required: boolean;
  submittedAt: Date | null;
  updatedAt: Date | null;
  answers: FormAnswer[] | null;
};

/** A team's round entry (getSubmissionDetail). */
export type SubmissionDetail = {
  id: string;
  phaseId: string;
  hackathonId: string;
  ownerKey: string;
  teamId: string | null;
  submittedBy: string;
  title: string;
  status: SubmissionStatus;
  createdAt: Date;
  updatedAt: Date;
  author: Person;
  team: {
    id: string;
    hackathonId: string;
    name: string;
    inviteCode: string;
    leaderId: string;
    trackId: string | null;
    createdAt: Date;
  } | null;
  phase: PhaseRow;
  forms: EntryForm[];
  members: Person[];
};

/** `GET /orgs/{orgId}/hackathons/{id}/submissions/{submissionId}`. */
export type SubmissionPage = EventPage & {
  submission: SubmissionDetail;
  prev: SubmissionRow | null;
  next: SubmissionRow | null;
  showContacts: boolean;
};

export type Award = {
  id: string;
  prizeId: string;
  note: string | null;
  submissionId: string;
  project: string;
  team: string;
};

export type Candidate = {
  id: string;
  title: string;
  phaseId: string;
  phase: string;
  status: SubmissionStatus;
  team: string;
};

/** `GET /orgs/{orgId}/hackathons/{id}/results`. */
export type ResultsPage = EventPage & {
  prizes: (PrizeRow & { awards: Award[] })[];
  candidates: Candidate[];
};

/** `GET /orgs/{orgId}/hackathons/{id}/certificates`. */
export type CertificatesPage = EventPage & {
  recipients: { id: string; email: string; name: string }[];
  winners: { email: string; name: string; wins: string[] }[];
  sample: { id: string } | null;
  now: string;
};

/** `GET /orgs/{orgId}/hackathons/{id}/announcements`. */
export type AnnouncementsPage = EventPage & {
  items: AnnouncementRow[];
  tracks: { id: string; title: string }[];
  rounds: { id: string; title: string }[];
  sizes: {
    everyone: number;
    approved: number;
    pending: number;
    shortlisted: number;
    tracks: Record<string, number>;
    rounds: Record<string, number>;
  };
};

/** `GET /orgs/{orgId}/hackathons/{id}/settings`. */
export type SettingsPage = EventPage & {
  organization: { id: string; name: string; slug: string };
  canAdmin: boolean;
  collaborators: CollaboratorRow[];
  readiness: { label: string; done: boolean; required: boolean; href: string }[];
  blocking: string[];
  platformAdmin: boolean;
  /** Lists events without platform review: platform admins and the Geek Room team. */
  publishesDirectly?: boolean;
  canList: boolean;
};
