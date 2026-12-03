import "server-only";

import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { apiRequest, toError } from "@/lib/api/client";
import { hackathonApiPath, orgApiPath } from "@/lib/api/console/read";
import { reviveDates } from "@/lib/api/console/revive";
import type {
  ConsoleRole,
  EventReview,
  HackathonStatus,
  OrganizationRow,
  OrgRole,
  EntryMode,
} from "@/lib/api/console/types";
import { getSession, requireSession, type Session } from "@/lib/auth";
import type { Permission } from "@/lib/permissions";
import { consolePath } from "@/lib/routes";

export type { OrgRole };

/** Ranked so `atLeast("admin")` checks are simple comparisons. */
const RANK: Record<OrgRole, number> = { member: 1, admin: 2, owner: 3 };

export function atLeast(role: OrgRole | null | undefined, needed: OrgRole) {
  return !!role && RANK[role] >= RANK[needed];
}

/** `GET /api/v1/orgs/{orgId}`: the organization row and the viewer's role in it. */
type OrgContext = {
  org: OrganizationRow;
  role: OrgRole;
  permissions: Permission[];
  canAdmin: boolean;
};

export type OrgAccess = OrgContext & { session: Session };

/** What the signed-in user can do with one organization; null for strangers and visitors. */
export const getOrgAccess = cache(async (orgId: string): Promise<OrgAccess | null> => {
  const session = await getSession();
  if (!session) return null;
  const response = await apiRequest(orgApiPath(orgId));
  if (response.status === 401 || response.status === 404) return null;
  if (!response.ok) throw await toError(response);
  return { session, ...reviveDates<OrgContext>(await response.json()) };
});

/** Page guard for organization screens: sign-in redirect, 404 for strangers. */
export async function requireOrgAccess(orgId: string, needed: OrgRole = "member") {
  await requireSession(`/organizer/${orgId}`);
  const access = await getOrgAccess(orgId);
  if (!access) notFound();
  if (!atLeast(access.role, needed)) redirect(`/organizer/${orgId}?denied=1`);
  return access;
}

/**
 * `GET /api/v1/hackathons/{id}/console` (the event layout's data): who the viewer is on this
 * hackathon, plus the sidebar counts.
 */
type ConsoleContext = {
  hackathon: {
    id: string;
    slug: string;
    title: string;
    status: HackathonStatus;
    review: EventReview;
    /** Registration or form: picks the sidebar's entry sections. */
    entryMode?: EntryMode;
  };
  org: { id: string; name: string };
  /** Org role, or "collaborator" for per-hackathon access. */
  role: ConsoleRole;
  /** Responsibilities this person holds on the hackathon. */
  permissions: Permission[];
  isAdmin: boolean;
  platformAdmin: boolean;
  /** Lists events without platform review: platform admins and the Geek Room team. */
  publishesDirectly?: boolean;
  counts: { participants: number; submissions: number };
};

export type HackathonAccess = ConsoleContext & { session: Session };

/** One call per request and (org, hackathon), however many layouts and pages ask. */
const loadHackathonAccess = cache(
  async (hackathonId: string, orgId: string): Promise<HackathonAccess | null> => {
    const session = await getSession();
    if (!session) return null;
    const response = await apiRequest(hackathonApiPath(hackathonId, "/console"), {
      query: { orgId },
    });
    if (response.status === 401 || response.status === 404) return null;
    if (!response.ok) throw await toError(response);
    return { session, ...((await response.json()) as ConsoleContext) };
  },
);

/**
 * Console access to a hackathon: org members, collaborators or platform admins; null for
 * everyone else. Pass the `[org]` segment so a hackathon of another organization is refused.
 */
export async function getHackathonAccess(hackathonId: string, orgId = "") {
  return loadHackathonAccess(hackathonId, orgId);
}

/** Owners and admins of the hackathon's organization (publishing, access, deletion). */
export function isHackathonAdmin(access: Pick<HackathonAccess, "role">) {
  return access.role !== "collaborator" && atLeast(access.role, "admin");
}

export function can(access: Pick<HackathonAccess, "permissions">, permission: Permission) {
  return access.permissions.includes(permission);
}

/** Guard for console pages. 404 rather than revealing the hackathon exists. */
export async function requireHackathonAccess(orgId: string, hackathonId: string) {
  await requireSession(consolePath(orgId, hackathonId));
  const access = await getHackathonAccess(hackathonId, orgId);
  if (!access || access.org.id !== orgId) notFound();
  return access;
}
