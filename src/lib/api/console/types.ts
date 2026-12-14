import type { QuestionCondition, QuestionType } from "@/lib/registration-logic";
import type { Permission } from "@/lib/permissions";
import type {
  CityCode,
  ParticipantRole,
  ProgramCategory,
  ProgramFaq,
  ProgramRule,
  RichText,
} from "@/types/program";

/**
 * The database rows the console pages were written against (the original Drizzle
 * `$inferSelect` types), as the API returns them after reviveDates().
 */

export type OrgRole = "owner" | "admin" | "member";
export type ConsoleRole = OrgRole | "collaborator";
/** A per-event collaborator's access: everything read-only, or every responsibility. */
export type AccessLevel = "view" | "full";

export type HackathonStatus = "draft" | "published" | "archived";
export type EventReview =
  | "not_submitted"
  | "pending"
  | "changes_requested"
  | "approved"
  | "rejected";
export type HackathonMode = "online" | "offline" | "hybrid";
export type { QuestionType };

export type ReviewRequest = {
  audience: ("students" | "professionals" | "founders" | "everyone")[];
  expectedParticipants: number | null;
  message: string;
};

export type CertificateSettings = {
  enabled: boolean;
  signatory?: string;
  signatoryTitle?: string;
  requireSubmission?: boolean;
};

export type HackathonContent = {
  overview: RichText[];
  overviewImage?: { src: string; alt: string };
  whyParticipate?: RichText[];
  outro?: RichText[];
  highlights: string[];
  eligibility?: RichText[];
  rules?: ProgramRule[];
  faqs?: ProgramFaq[];
};

/** `hackathon` row. */
export type HackathonRow = {
  id: string;
  organizationId: string;
  slug: string;
  title: string;
  tagline: string;
  organizerLabel: string | null;
  status: HackathonStatus;
  review: EventReview;
  reviewRequest: ReviewRequest | null;
  reviewNote: string | null;
  reviewSubmittedAt: Date | null;
  reviewSubmittedBy: string | null;
  reviewedAt: Date | null;
  reviewedBy: string | null;
  categories: ProgramCategory[];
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
  dateLabel: string | null;
  registrationDeadline: Date | null;
  /** When registrations open (informational; shown on the event page). */
  registrationOpensAt: Date | null;
  participation: "individual" | "team";
  /** How builders take part: registering, or one response to the entry form. */
  teamMin: number;
  teamMax: number;
  capacity: number | null;
  requireApproval: boolean;
  registrationsPaused: boolean;
  /** Problem statements (tracks) are public; while false they show as "To be announced soon". */
  tracksRevealed: boolean;
  allowedDomains: string[];
  eligibleRoles: ParticipantRole[];
  graduationYearMin: number | null;
  graduationYearMax: number | null;
  resultsPublishedAt: Date | null;
  certificates: CertificateSettings;
  prizePool: string | null;
  prizePoolAmount: number | null;
  prizePoolCurrency: string | null;
  banner: string;
  logo: string | null;
  featured: boolean;
  externalUrl: string | null;
  contactEmail: string | null;
  communityUrl: string | null;
  communityChannels: { label: string; url: string }[];
  participantsBaseline: number | null;
  views: number;
  content: HackathonContent;
  publishedAt: Date | null;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

/** `organization` row. */
export type OrganizationRow = {
  id: string;
  slug: string;
  name: string;
  logo: string | null;
  website: string | null;
  description: string | null;
  contactEmail: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type CollaboratorRow = {
  id: string;
  hackathonId: string;
  email: string;
  userId: string | null;
  permissions: Permission[];
  accessLevel: AccessLevel;
  createdAt: Date;
};

export type PhaseRow = {
  id: string;
  hackathonId: string;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  mode: HackathonMode;
  elimination: boolean;
  showInTimeline: boolean;
  acceptsSubmissions: boolean;
  position: number;
  createdAt: Date;
  updatedAt: Date;
  /** When participants could first see this round's decisions (null: not published). */
  resultsPublishedAt?: Date | null;
};

export type RegistrationQuestionRow = {
  id: string;
  hackathonId: string;
  label: string;
  helpText: string | null;
  type: QuestionType;
  required: boolean;
  options: string[] | null;
  position: number;
  /** Ask only for some answers to an earlier question (or some roles); null = always. */
  showIf: QuestionCondition | null;
};

export type TrackRow = {
  id: string;
  hackathonId: string;
  title: string;
  description: string;
  position: number;
  /** Docs or folders with more context on the problem statement. */
  links?: { label: string; url: string }[];
};

export type PrizeRow = {
  id: string;
  hackathonId: string;
  title: string;
  value: string;
  description: string;
  icon: string;
  winners: string | null;
  sponsor: string | null;
  position: number;
};

export type SponsorRow = {
  id: string;
  hackathonId: string;
  name: string;
  tier: string;
  logo: string;
  description: string;
  url: string | null;
  position: number;
};

export type PersonKind = "judge" | "mentor" | "contact";

export type HackathonPersonRow = {
  id: string;
  hackathonId: string;
  kind: PersonKind;
  name: string;
  email: string;
  phone: string | null;
  industry: string | null;
  about: string | null;
  linkedinUrl: string | null;
  /** Photo URL. */
  image: string | null;
  showOnPage: boolean;
  createdAt: Date;
};

export type AnnouncementRow = {
  id: string;
  hackathonId: string;
  title: string;
  body: string;
  audience: "everyone" | "approved" | "pending" | "shortlisted" | "track" | "round";
  audienceTrackId: string | null;
  audienceRoundId: string | null;
  pinned: boolean;
  emailed: number;
  emailQueued: number;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date | null;
};

export type ResourceRow = {
  id: string;
  hackathonId: string;
  title: string;
  url: string;
  description: string | null;
  position: number;
};

export type SideEventRow = {
  id: string;
  hackathonId: string;
  title: string;
  description: string | null;
  startsAt: Date;
  endsAt: Date | null;
  mode: HackathonMode;
  link: string | null;
};

export type ReferralLinkRow = {
  id: string;
  hackathonId: string;
  code: string;
  label: string;
  clicks: number;
  createdAt: Date;
};

/** `viewer` on every eventcore page read (`/orgs/{orgId}/hackathons/{id}/…`). */
export type Viewer = {
  role: ConsoleRole;
  permissions: Permission[];
  isAdmin: boolean;
  /** A view-only collaborator: opens every section, changes nothing. */
  viewOnly?: boolean;
};

/** What every eventcore page read carries besides its own fields. */
export type EventPage = { hackathon: HackathonRow; viewer: Viewer };

/** `data.refresh` of a console mutation: which pages to revalidate (see applyRefresh). */
export type Refresh = {
  policy: "detail" | "default";
  section?: string;
  organizationId: string;
  hackathonId: string;
  slug: string;
  previousSlug?: string;
};
