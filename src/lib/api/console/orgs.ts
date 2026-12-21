import type { Permission } from "@/lib/permissions";
import type { CityCode, ProgramCategory } from "@/types/program";

import type {
  AccessLevel,
  ConsoleRole,
  EventReview,
  HackathonMode,
  HackathonStatus,
  OrganizationRow,
  OrgRole,
} from "./types";

/**
 * Response shapes of the organization endpoints (docs/api/organizations.md), after
 * reviveDates().
 */

/** `GET /api/v1/orgs/{orgId}` (also the base of every org page read). */
export type OrgContext = {
  org: OrganizationRow;
  /** "collaborator" with limited access: only the events shared with them. */
  role: ConsoleRole;
  permissions: Permission[];
  canAdmin: boolean;
  /** Not a member: sees only the organization's events shared with them. */
  limited?: boolean;
};

/** A hackathon of the organization, newest start first (`listOrgHackathons`). */
export type OrgHackathon = {
  id: string;
  organizationId: string;
  slug: string;
  title: string;
  tagline: string;
  status: HackathonStatus;
  review: EventReview;
  banner: string;
  logo: string | null;
  mode: HackathonMode;
  city: CityCode;
  cityName: string | null;
  country: string | null;
  categories: ProgramCategory[];
  startDate: Date;
  endDate: Date;
  registrationDeadline: Date | null;
  participation: "individual" | "team";
  views: number;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  registrations: number;
};

export type OrgStats = {
  hackathons: number;
  live: number;
  past: number;
  drafts: number;
  views: number;
  /** Unique visitors across the organization's event pages (each browser once). */
  visitors: number;
  participants: number;
  teams: number;
  submissions: number;
  members: number;
};

/** `getOrgCountries`. */
export type OrgReach = {
  countries: { code: string | null; value: number }[];
  global: number;
  country: number;
};

/** `GET /api/v1/orgs/{orgId}/overview`. With limited access, reach is null. */
export type OrgOverview = OrgContext & {
  stats: OrgStats;
  hackathons: OrgHackathon[];
  reach: OrgReach | null;
};

/** `GET /api/v1/orgs/{orgId}/events`. */
export type OrgEvents = OrgContext & { hackathons: OrgHackathon[] };

/** One ready-made event format (`GET /api/v1/orgs/{orgId}/events/templates`). */
export type EventTemplate = {
  id: string;
  name: string;
  description: string;
  category: string;
  participation: "team" | "individual";
  teamMin: number;
  teamMax: number;
  mode: "online" | "offline" | "hybrid";
  requireApproval: boolean;
  durationDays: number;
  registrationDays: number;
  tagline: string;
  rounds: string[];
};

/** `GET /api/v1/orgs/{orgId}/events/new`. */
export type NewEventPage = { org: OrganizationRow; userId: string; defaultEmail: string };

export type OrgMember = {
  userId: string;
  name: string;
  email: string;
  image: string | null;
  role: OrgRole;
  permissions: Permission[];
  joinedAt: Date;
  pausedAt: Date | null;
  addedByName: string | null;
};

export type OrgInvite = {
  id: string;
  email: string;
  role: OrgRole;
  permissions: Permission[];
  status: "pending" | "accepted" | "declined" | "revoked";
  expiresAt: Date;
  autoAccept: boolean;
  lastSentAt: Date | null;
  respondedAt: Date | null;
  createdAt: Date;
  invitedByName: string | null;
};

export type OrgCollaborator = {
  id: string;
  email: string;
  joined: boolean;
  permissions: Permission[];
  accessLevel: AccessLevel;
  hackathonId: string;
  hackathonTitle: string;
};

/** `GET /api/v1/orgs/{orgId}/users`. */
export type OrgUsers = OrgContext & {
  members: OrgMember[];
  invites: OrgInvite[];
  collaborators: OrgCollaborator[];
  selfId: string;
};

/** `GET /api/v1/orgs` — the organizer home. */
export type OrganizerHome = {
  user: { name: string; email: string; emailVerified: boolean };
  firstName: string;
  admin: boolean;
  invites: {
    id: string;
    role: OrgRole;
    expiresAt: Date;
    organizationName: string;
    organizationLogo: string | null;
    inviterName: string | null;
  }[];
  paused: { id: string; name: string; logo: string | null }[];
  orgs: {
    role: OrgRole;
    permissions: Permission[];
    id: string;
    slug: string;
    name: string;
    logo: string | null;
    description: string | null;
    events: number;
    live: number;
    drafts: number;
    inReview: number;
    registrations: number;
  }[];
  totals: { events: number; live: number; registrations: number };
  shared: {
    id: string;
    slug: string;
    title: string;
    status: HackathonStatus;
    review: EventReview;
    banner: string;
    mode: HackathonMode;
    startDate: Date;
    endDate: Date;
    accessLevel: AccessLevel;
    organization: { id: string; name: string; logo: string | null };
  }[];
};
