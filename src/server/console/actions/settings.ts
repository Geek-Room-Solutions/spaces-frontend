"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/components/forms/action-form";
import { submit } from "@/lib/api/actions";
import { hackathonApiPath } from "@/lib/api/console/read";
import { orgPath } from "@/lib/routes";

import { field, hackathonAction, hackathonMutation } from "../action";

/** Publish, move back to draft or archive (owners/admins; publishing needs approval). */
export async function setStatusAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/status", { method: "PUT" });
}

/** Sends the event to the platform reviewers. */
export async function submitForReviewAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/review");
}

export async function addCollaboratorAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/collaborators");
}

export async function removeCollaboratorAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, `/collaborators/${field(formData, "collaboratorId")}`, {
    method: "DELETE",
  });
}

/** Permanently deletes a hackathon and everything in it. Owners/admins only, title must match. */
export async function deleteHackathonAction(_: FormState, formData: FormData): Promise<FormState> {
  const result = await hackathonMutation(formData, "", {
    method: "DELETE",
    body: { confirmTitle: String(formData.get("confirmTitle") ?? "") },
  });
  if (!result.ok) return { error: result.error };
  // hackathonMutation already applied data.refresh (revalidateHackathon); then leave the page.
  redirect(result.data?.redirect ?? "/organizer");
}

/** Copies this hackathon's setup into a new draft and opens it. */
export async function duplicateHackathonAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const hackathonId = formData.get("hackathonId");
  if (typeof hackathonId !== "string" || !hackathonId) return { error: "Missing hackathon." };
  const result = await submit<{ id: string; redirect: string }>(
    hackathonApiPath(hackathonId, "/duplicate"),
    {},
  );
  if (!result.ok || !result.data?.redirect)
    return { error: result.error ?? "Could not duplicate this hackathon." };
  // redirect = /organizer/{orgId}/events/{copyId}?created=1
  const org = result.data.redirect.split("/")[2];
  if (org) revalidatePath(orgPath(org), "layout");
  redirect(result.data.redirect);
}
