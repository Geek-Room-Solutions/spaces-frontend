"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/components/forms/action-form";
import { submit, type ActionResult } from "@/lib/api/actions";
import { orgApiPath } from "@/lib/api/console/read";
import { orgPath } from "@/lib/routes";

type Method = "POST" | "PUT" | "DELETE";
type OrgData = { redirect?: string; [key: string]: unknown };

/**
 * Port of `withOrg`: the organization comes from the form's hidden `orgId` field and goes in
 * the path; the API checks access and the role, validates and mutates with the original
 * messages. After a success the organization's pages are refreshed like the original did.
 */
async function withOrg(
  formData: FormData,
  sub: string,
  options: { method?: Method; body?: Record<string, unknown> } = {},
): Promise<ActionResult<OrgData>> {
  const orgId = formData.get("orgId");
  if (typeof orgId !== "string" || !orgId) return { error: "Missing organization." };
  const result = await submit<OrgData>(orgApiPath(orgId, sub), options.body ?? formData, {
    method: options.method ?? "POST",
  });
  // The original answered signed-out visitors like strangers.
  if (result.status === 401) return { error: "You don't have access to this organization." };
  if (!result.ok) return { error: result.error };
  revalidatePath(orgPath(orgId), "layout");
  revalidatePath("/organizer");
  return result;
}

const plain = (result: ActionResult): FormState =>
  result.ok ? { ok: true, message: result.message } : { error: result.error };

/** A string form field for building API paths; empty when missing. */
const field = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
};

export async function createOrganizationAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  // Multipart (the logo) with the original field names; the API repeats every check.
  const result = await submit<OrgData>("/api/v1/orgs", formData);
  if (result.status === 401) return { error: "Please sign in again." };
  if (!result.ok) return { error: result.error };
  revalidatePath("/organizer");
  redirect(result.data?.redirect ?? "/organizer");
}

export async function updateOrganizationAction(_: FormState, formData: FormData) {
  return plain(await withOrg(formData, "", { method: "PUT" }));
}

export async function uploadOrgLogoAction(_: FormState, formData: FormData) {
  return plain(await withOrg(formData, "/logo", { method: "PUT" }));
}

export async function inviteMemberAction(_: FormState, formData: FormData) {
  return plain(await withOrg(formData, "/invites"));
}

/** Sends a fresh link (the old one stops working) and restarts the expiry. */
export async function resendInviteAction(_: FormState, formData: FormData) {
  const inviteId = field(formData, "inviteId");
  if (!inviteId || inviteId.length > 64) return { error: "Missing invitation." };
  return plain(await withOrg(formData, `/invites/${encodeURIComponent(inviteId)}/resend`));
}

/** The invited person accepting or declining, from the invite page or the console. */
export async function respondInviteAction(_: FormState, formData: FormData): Promise<FormState> {
  const inviteId = field(formData, "inviteId");
  const answer = formData.get("answer");
  if (!inviteId || inviteId.length > 64 || (answer !== "accept" && answer !== "decline"))
    return { error: "Something's missing. Refresh and try again." };
  const result = await submit<OrgData>(
    `/api/v1/me/invites/${encodeURIComponent(inviteId)}/response`,
    { answer },
  );
  if (result.status === 401) return { error: "Please sign in again." };
  if (!result.ok) return { error: result.error };
  revalidatePath("/organizer");
  if (answer === "accept") redirect(result.data?.redirect ?? "/organizer");
  return { ok: true, message: "Invitation declined." };
}

export async function setMemberAccessAction(_: FormState, formData: FormData) {
  const userId = field(formData, "userId");
  if (!userId) return { error: "Invalid role or responsibilities." };
  return plain(
    await withOrg(formData, `/members/${encodeURIComponent(userId)}`, { method: "PUT" }),
  );
}

export async function removeMemberAction(_: FormState, formData: FormData) {
  const userId = field(formData, "userId");
  if (!userId) return { error: "Unknown member." };
  return plain(
    await withOrg(formData, `/members/${encodeURIComponent(userId)}`, { method: "DELETE" }),
  );
}

export async function revokeInviteAction(_: FormState, formData: FormData) {
  const inviteId = field(formData, "inviteId");
  if (!inviteId || inviteId.length > 64) return { error: "Unknown invitation." };
  return plain(
    await withOrg(formData, `/invites/${encodeURIComponent(inviteId)}`, { method: "DELETE" }),
  );
}

/** Pause (no access, keeps role) or resume a member. */
export async function setMemberPausedAction(_: FormState, formData: FormData) {
  const userId = field(formData, "userId");
  const paused = formData.get("paused");
  if (!userId || userId.length > 64 || (paused !== "1" && paused !== "0"))
    return { error: "Unknown member." };
  return plain(
    await withOrg(formData, `/members/${encodeURIComponent(userId)}/paused`, {
      method: "PUT",
      body: { paused },
    }),
  );
}

export async function leaveOrganizationAction(_: FormState, formData: FormData) {
  const result = await withOrg(formData, "/leave");
  if (result.error) return { error: result.error };
  redirect("/organizer");
}

export async function deleteOrganizationAction(_: FormState, formData: FormData) {
  const confirmName = String(formData.get("confirmName") ?? "").trim();
  const result = await withOrg(formData, "", { method: "DELETE", body: { confirmName } });
  if (result.error) return { error: result.error };
  redirect("/organizer");
}

/**
 * Imports an event announced elsewhere (multipart: banner, optional logo). Form events land on
 * their form builder, registration events on their dashboard.
 */
export async function importEventAction(_: FormState, formData: FormData): Promise<FormState> {
  const result = await withOrg(formData, "/events/import");
  if (result.error) return { error: result.error };
  redirect(result.data?.redirect ?? orgPath(field(formData, "orgId"), "events"));
}

export async function createHackathonAction(_: FormState, formData: FormData): Promise<FormState> {
  // Multipart (logo, banner) with the original field names; the API validates in the
  // original order (fields, location, audience, files) before the organization check.
  const result = await withOrg(formData, "/events");
  if (result.error) return { error: result.error };
  // New events start with the recommended reminders on (deadline nudges, incomplete teams).
  // Best effort: the event exists either way, and organizers can add them from Automation.
  const eventId = /\/events\/([^/?#]+)/.exec(result.data?.redirect ?? "")?.[1];
  if (eventId) {
    await submit(`/api/organizer/events/${encodeURIComponent(eventId)}/communications`, {
      operation: "recommended-reminders",
      input: {},
    }).catch(() => null);
  }
  redirect(result.data?.redirect ?? orgPath(field(formData, "orgId"), "events"));
}
