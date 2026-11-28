import "server-only";

import { apiOrNull } from "./client";
import type { OrgRole } from "./users";

/** An open organization invitation, as its link shows it (`findInviteByToken`). */
export type OrganizationInvite = {
  id: string;
  /** The invited address (the page masks it). */
  email: string;
  role: OrgRole;
  expiresAt: Date;
  organizationId: string;
  organizationName: string;
  organizationLogo: string | null;
  inviterName: string | null;
  expired: boolean;
};

/** `GET /api/v1/invites/{token}`; null when the link is unknown, used or revoked. */
export async function findInviteByToken(token: string): Promise<OrganizationInvite | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const data = await apiOrNull<Omit<OrganizationInvite, "expiresAt"> & { expiresAt: string }>(
    `/api/v1/invites/${encodeURIComponent(token)}`,
  );
  if (!data) return null;
  const expiresAt = new Date(data.expiresAt);
  return { ...data, expiresAt, expired: data.expired ?? expiresAt.getTime() <= Date.now() };
}
