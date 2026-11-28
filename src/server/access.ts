import "server-only";

import { and, eq, inArray, isNotNull, isNull, or } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/db";
import {
  hackathon,
  hackathonCollaborator,
  organization,
  organizationMember,
  platformAdmin,
} from "@/db/schema";
import { getSession, requireSession } from "@/lib/auth";
import { isSuperAdmin, superAdminEmails, verifiedEmail } from "@/lib/admin-emails";
import { consolePath } from "@/lib/routes";
import { ALL_PERMISSIONS, type Permission } from "@/lib/permissions";

export { isSuperAdmin, superAdminEmails, verifiedEmail };

export type OrgRole = "owner" | "admin" | "member";

/** Ranked so `atLeast("admin")` checks are simple comparisons. */
const RANK: Record<OrgRole, number> = { member: 1, admin: 2, owner: 3 };

export function atLeast(role: OrgRole | null | undefined, needed: OrgRole) {
  return !!role && RANK[role] >= RANK[needed];
}

/** One lookup per request and address, however many guards ask. */
const isListedAdmin = cache(async (email: string) => {
  const row = await db.query.platformAdmin.findFirst({
    where: eq(platformAdmin.email, email),
    columns: { email: true },
  });
  return !!row;
});

/**
 * Platform admins: super admins plus everyone a super admin added in the admin console.
 * Only a confirmed address counts, so nobody can sign up with an admin's email and inherit it.
 */
export async function isPlatformAdmin(u: { email: string; emailVerified: boolean }) {
  const email = verifiedEmail(u);
  if (!email) return false;
  if (superAdminEmails().includes(email)) return true;
  return isListedAdmin(email);
}

/** Page guard for /admin: sign-in redirect, then a 404 so the area isn't advertised. */
export async function requirePlatformAdmin(next = "/admin") {
  const session = await requireSession(next);
  if (!(await isPlatformAdmin(session.user))) notFound();
  return { session, superAdmin: isSuperAdmin(session.user) };
}

export const getMemberships = cache(async (userId: string) => {
  return (
    db
      .select({
        role: organizationMember.role,
        permissions: organizationMember.permissions,
        id: organization.id,
        slug: organization.slug,
        name: organization.name,
        logo: organization.logo,
      })
      .from(organizationMember)
      .innerJoin(organization, eq(organization.id, organizationMember.organizationId))
      // Paused members keep their row but get no access anywhere until resumed.
      .where(and(eq(organizationMember.userId, userId), isNull(organizationMember.pausedAt)))
      .orderBy(organization.name)
  );
});

/** Organizations where this person's membership is paused, to explain missing access. */
export const getPausedMemberships = cache(async (userId: string) => {
  return db
    .select({ id: organization.id, name: organization.name, logo: organization.logo })
    .from(organizationMember)
    .innerJoin(organization, eq(organization.id, organizationMember.organizationId))
    .where(and(eq(organizationMember.userId, userId), isNotNull(organizationMember.pausedAt)))
    .orderBy(organization.name);
});

/** Responsibilities a role grants; members carry their own list. */
function effectivePermissions(role: OrgRole | "collaborator", own: Permission[]) {
  return role === "owner" || role === "admin" ? ALL_PERMISSIONS : own;
}

/** What the signed-in user can do with one organization (looked up by id). */
export const getOrgAccess = cache(async (orgId: string) => {
  const session = await getSession();
  if (!session) return null;
  const org = await db.query.organization.findFirst({ where: eq(organization.id, orgId) });
  if (!org) return null;
  if (await isPlatformAdmin(session.user)) {
    return { session, org, role: "owner" as OrgRole, permissions: ALL_PERMISSIONS };
  }
  const membership = (await getMemberships(session.user.id)).find((m) => m.id === org.id);
  if (!membership) return null;
  const role = membership.role as OrgRole;
  return { session, org, role, permissions: effectivePermissions(role, membership.permissions) };
});

export type OrgAccess = NonNullable<Awaited<ReturnType<typeof getOrgAccess>>>;

/** Page guard for organization screens: sign-in redirect, 404 for strangers. */
export async function requireOrgAccess(orgId: string, needed: OrgRole = "member") {
  await requireSession(`/organizer/${orgId}`);
  const access = await getOrgAccess(orgId);
  if (!access) notFound();
  if (!atLeast(access.role, needed)) redirect(`/organizer/${orgId}?denied=1`);
  return access;
}

export type HackathonAccess = {
  session: NonNullable<Awaited<ReturnType<typeof getSession>>>;
  hackathon: typeof hackathon.$inferSelect;
  org: typeof organization.$inferSelect;
  /** Org role, or "collaborator" for per-hackathon access. */
  role: OrgRole | "collaborator";
  /** Responsibilities this person holds on the hackathon. */
  permissions: Permission[];
};

/** Owners and admins of the hackathon's organization (publishing, access, deletion). */
export function isHackathonAdmin(access: Pick<HackathonAccess, "role">) {
  return access.role !== "collaborator" && atLeast(access.role, "admin");
}

export function can(access: Pick<HackathonAccess, "permissions">, permission: Permission) {
  return access.permissions.includes(permission);
}

/** Resolves console access to a hackathon: org members, collaborators or platform admins. */
export const getHackathonAccess = cache(
  async (hackathonId: string): Promise<HackathonAccess | null> => {
    const session = await getSession();
    if (!session) return null;
    const h = await db.query.hackathon.findFirst({ where: eq(hackathon.id, hackathonId) });
    if (!h) return null;
    const org = await db.query.organization.findFirst({
      where: eq(organization.id, h.organizationId),
    });
    if (!org) return null;
    if (await isPlatformAdmin(session.user)) {
      return { session, hackathon: h, org, role: "owner", permissions: ALL_PERMISSIONS };
    }

    const membership = (await getMemberships(session.user.id)).find((m) => m.id === org.id);
    if (membership) {
      const role = membership.role as OrgRole;
      return {
        session,
        hackathon: h,
        org,
        role,
        permissions: effectivePermissions(role, membership.permissions),
      };
    }

    const email = verifiedEmail(session.user);
    const collaborator = await db.query.hackathonCollaborator.findFirst({
      where: and(
        eq(hackathonCollaborator.hackathonId, h.id),
        or(
          eq(hackathonCollaborator.userId, session.user.id),
          email ? eq(hackathonCollaborator.email, email) : undefined,
        ),
      ),
    });
    return collaborator
      ? {
          session,
          hackathon: h,
          org,
          role: "collaborator",
          permissions: collaborator.permissions,
        }
      : null;
  },
);

/** Guard for console pages and actions. Throws a 404 rather than revealing the hackathon exists. */
export async function requireHackathonAccess(orgId: string, hackathonId: string) {
  await requireSession(consolePath(orgId, hackathonId));
  const access = await getHackathonAccess(hackathonId);
  if (!access || access.org.id !== orgId) notFound();
  return access;
}

/** Every hackathon the user can open in the console, grouped by organization. */
export async function listConsoleHackathons(userId: string, email: string | null) {
  const memberships = await getMemberships(userId);
  const orgIds = memberships.map((m) => m.id);
  const collabRows = await db
    .select({ hackathonId: hackathonCollaborator.hackathonId })
    .from(hackathonCollaborator)
    .where(
      or(
        eq(hackathonCollaborator.userId, userId),
        email ? eq(hackathonCollaborator.email, email) : undefined,
      ),
    );
  const collabIds = collabRows.map((r) => r.hackathonId);
  if (!orgIds.length && !collabIds.length) return { memberships, shared: [] };

  const shared = collabIds.length
    ? await db.query.hackathon.findMany({
        where: inArray(hackathon.id, collabIds),
        with: { organization: { columns: { id: true, name: true } } },
      })
    : [];
  return {
    memberships,
    shared: shared.filter((h) => !orgIds.includes(h.organizationId)),
  };
}
