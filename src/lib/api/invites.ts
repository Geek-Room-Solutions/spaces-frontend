import "server-only";

import { api } from "./client";
import type { OrgRole } from "./users";

/** An open organization invitation, as its link shows it (`findInviteByToken`). */
export type OrganizationInvite = {
  id: string;
  /** The invited address, masked by the API (`na***@example.com`); never sent in full. */
  maskedEmail: string;
  role: OrgRole;
  expiresAt: Date;
  organizationId: string;
  organizationName: string;
  organizationLogo: string | null;
  inviterName: string | null;
  expired: boolean;
};

/** The original page's branches, decided by the API from the link and the session. */
export type InviteState =
  | "invalid"
  | "expired"
  | "signin"
  | "unverified"
  | "wrong_account"
  | "ready";

export type InvitePage =
  | { state: "invalid"; invite: null; signedInAs?: undefined }
  | { state: Exclude<InviteState, "invalid">; invite: OrganizationInvite; signedInAs?: string };

type ApiInvitePage = {
  state: InviteState;
  invite: (Omit<OrganizationInvite, "expiresAt"> & { expiresAt: string }) | null;
  signedInAs?: string;
};

/** `GET /api/v1/invites/{token}`: what the invitation link should show this visitor. */
export async function getInvitePage(token: string): Promise<InvitePage> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return { state: "invalid", invite: null };
  const data = await api<ApiInvitePage>(`/api/v1/invites/${encodeURIComponent(token)}`);
  if (data.state === "invalid" || !data.invite) return { state: "invalid", invite: null };
  return {
    state: data.state,
    invite: { ...data.invite, expiresAt: new Date(data.invite.expiresAt) },
    signedInAs: data.signedInAs,
  };
}
