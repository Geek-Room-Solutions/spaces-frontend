import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { and, asc, eq, gt, isNull, sql } from "drizzle-orm";

import { siteConfig } from "@/config/site";
import { db } from "@/db";
import {
  hackathonCollaborator,
  organization,
  organizationInvite,
  organizationMember,
  user,
} from "@/db/schema";
import { verifiedEmail } from "@/lib/admin-emails";
import type { Permission } from "@/lib/permissions";
import { tryEnqueueEmail } from "@/lib/server/email-outbox";

export const INVITE_TTL_DAYS = 7;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

type OrgRole = "owner" | "admin" | "member";
type Account = { id: string; email: string; emailVerified: boolean; name?: string };

export class InviteError extends Error {}

/** SHA-256 of an invite token; only this is stored, so a database leak exposes no usable links. */
export function hashInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function newToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashInviteToken(token) };
}

export function inviteUrl(token: string) {
  return `${siteConfig.url}/invite/${token}`;
}

/**
 * Applies invites that don't need accepting (the seeded first owner, and invites made before
 * invitations had to be accepted), and links per-event collaborator access. Runs when the
 * organizer area or dashboard loads. Unverified addresses never pick anything up.
 */
export async function acceptPendingInvites(u: {
  id: string;
  email: string;
  emailVerified: boolean;
}) {
  const email = verifiedEmail(u);
  if (!email) return;
  const invites = await db.query.organizationInvite.findMany({
    where: and(
      eq(organizationInvite.email, email),
      eq(organizationInvite.autoAccept, true),
      eq(organizationInvite.status, "pending"),
    ),
  });
  for (const invite of invites) {
    await db.transaction(async (tx) => {
      await tx
        .insert(organizationMember)
        .values({
          organizationId: invite.organizationId,
          userId: u.id,
          role: invite.role,
          permissions: invite.permissions,
          addedBy: invite.invitedBy,
        })
        .onConflictDoNothing();
      await tx
        .update(organizationInvite)
        .set({ status: "accepted", respondedAt: new Date(), tokenHash: null })
        .where(eq(organizationInvite.id, invite.id));
    });
  }
  await db
    .update(hackathonCollaborator)
    .set({ userId: u.id })
    .where(and(eq(hackathonCollaborator.email, email), isNull(hackathonCollaborator.userId)));
}

/** Whether the address already belongs to a member of the organization. */
async function isMember(organizationId: string, email: string) {
  const [row] = await db
    .select({ userId: organizationMember.userId })
    .from(organizationMember)
    .innerJoin(user, eq(user.id, organizationMember.userId))
    .where(
      and(
        eq(organizationMember.organizationId, organizationId),
        sql`lower(${user.email}) = ${email}`,
      ),
    )
    .limit(1);
  return !!row;
}

/**
 * Creates (or refreshes) an invitation and emails the link. Re-inviting the same address replaces
 * the old link, role and responsibilities, and restarts the expiry.
 */
export async function sendInvite(input: {
  organizationId: string;
  organizationName: string;
  email: string;
  role: OrgRole;
  permissions: Permission[];
  inviter: { id: string; name: string };
}): Promise<{ status: "invited" | "already_member"; queued: boolean }> {
  const email = input.email.trim().toLowerCase();
  if (await isMember(input.organizationId, email))
    return { status: "already_member", queued: false };

  const { token, hash } = newToken();
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 86_400_000);
  const now = new Date();
  const [invite] = await db
    .insert(organizationInvite)
    .values({
      organizationId: input.organizationId,
      email,
      role: input.role,
      permissions: input.permissions,
      invitedBy: input.inviter.id,
      tokenHash: hash,
      expiresAt,
      autoAccept: false,
      lastSentAt: now,
      status: "pending",
    })
    .onConflictDoUpdate({
      target: [organizationInvite.organizationId, organizationInvite.email],
      set: {
        role: input.role,
        permissions: input.permissions,
        invitedBy: input.inviter.id,
        tokenHash: hash,
        expiresAt,
        autoAccept: false,
        lastSentAt: now,
        // Inviting again reopens a declined or revoked invitation.
        status: "pending",
        respondedAt: null,
      },
    })
    .returning({ id: organizationInvite.id });

  const roleLabel = input.role === "member" ? "a member" : `an ${input.role}`;
  const queued = await tryEnqueueEmail({
    to: email,
    // A fresh link is a fresh message, so resends aren't swallowed as duplicates.
    deduplicationKey: `organization-invite:${invite!.id}:${hash.slice(0, 16)}`,
    context: {
      purpose: "service",
      template: "organization-invite",
      relationship: "invited",
      organizationId: input.organizationId,
      eventTitle: input.organizationName,
      actionUrl: inviteUrl(token),
      actionLabel: "View invitation",
    },
    subject: `${input.inviter.name} invited you to join ${input.organizationName}`,
    text: `Hi,\n\n${input.inviter.name} invited you to join ${input.organizationName} as ${roleLabel}, to help run its events.\n\nOpen the invitation to accept or decline. The link works for ${INVITE_TTL_DAYS} days.\n\nSign in with this email address (${email}) to accept. If you weren't expecting this, you can ignore it.\n\n${input.organizationName}`,
  });
  return { status: "invited", queued };
}

/** Invitation details behind an emailed link, for the invite page. */
export async function findInviteByToken(token: string) {
  if (!TOKEN_PATTERN.test(token)) return null;
  const [row] = await db
    .select({
      id: organizationInvite.id,
      email: organizationInvite.email,
      role: organizationInvite.role,
      expiresAt: organizationInvite.expiresAt,
      organizationId: organization.id,
      organizationName: organization.name,
      organizationLogo: organization.logo,
      inviterName: user.name,
    })
    .from(organizationInvite)
    .innerJoin(organization, eq(organization.id, organizationInvite.organizationId))
    .leftJoin(user, eq(user.id, organizationInvite.invitedBy))
    .where(
      and(
        eq(organizationInvite.tokenHash, hashInviteToken(token)),
        eq(organizationInvite.status, "pending"),
      ),
    )
    .limit(1);
  if (!row) return null;
  return { ...row, expired: row.expiresAt.getTime() <= Date.now() };
}

/** Open invitations for the signed-in person's verified address. */
export async function listMyInvites(u: Account) {
  const email = verifiedEmail(u);
  if (!email) return [];
  return db
    .select({
      id: organizationInvite.id,
      role: organizationInvite.role,
      expiresAt: organizationInvite.expiresAt,
      organizationName: organization.name,
      organizationLogo: organization.logo,
      inviterName: user.name,
    })
    .from(organizationInvite)
    .innerJoin(organization, eq(organization.id, organizationInvite.organizationId))
    .leftJoin(user, eq(user.id, organizationInvite.invitedBy))
    .where(
      and(
        eq(organizationInvite.email, email),
        eq(organizationInvite.autoAccept, false),
        eq(organizationInvite.status, "pending"),
        gt(organizationInvite.expiresAt, new Date()),
      ),
    )
    .orderBy(asc(organizationInvite.createdAt));
}

/**
 * Accepts or declines an invitation. Only the invited, verified address can answer it, so a
 * forwarded link or a guessed id is useless to anyone else.
 */
export async function respondToInvite(inviteId: string, u: Account, accept: boolean) {
  const email = verifiedEmail(u);
  if (!email) throw new InviteError("Confirm your email address first.");
  return db.transaction(async (tx) => {
    const [invite] = await tx
      .select()
      .from(organizationInvite)
      .where(eq(organizationInvite.id, inviteId))
      .for("update");
    // Same message whether it doesn't exist or isn't theirs: don't reveal other invitations.
    if (!invite || invite.email !== email || invite.status !== "pending") {
      throw new InviteError("This invitation isn't for the account you're signed in with.");
    }
    if (!invite.autoAccept && invite.expiresAt.getTime() <= Date.now()) {
      throw new InviteError("This invitation has expired. Ask the organization to send a new one.");
    }
    if (accept) {
      await tx
        .insert(organizationMember)
        .values({
          organizationId: invite.organizationId,
          userId: u.id,
          role: invite.role,
          permissions: invite.permissions,
          addedBy: invite.invitedBy,
        })
        .onConflictDoNothing();
    }
    // Kept as history; the link dies with the hash.
    await tx
      .update(organizationInvite)
      .set({
        status: accept ? "accepted" : "declined",
        respondedAt: new Date(),
        tokenHash: null,
      })
      .where(eq(organizationInvite.id, invite.id));
    return { organizationId: invite.organizationId };
  });
}
