"use server";

import { redirect } from "next/navigation";

import type { FormState } from "@/components/forms/action-form";
import type { FieldErrors } from "@/lib/api/actions";
import { consolePath } from "@/lib/routes";

import { field, hackathonAction, hackathonMutation } from "../action";

/**
 * Round forms (`/api/v1/hackathons/{id}/rounds/…`, internal/modules/roundforms). Forms post the
 * hidden `hackathonId` (and `orgId`, `phaseId`, `formId` where needed).
 */

/** A new form at the end of the round; continues to its builder to add the questions. */
export async function createRoundFormAction(_: FormState, formData: FormData): Promise<FormState> {
  const orgId = String(formData.get("orgId") ?? "");
  const hackathonId = String(formData.get("hackathonId") ?? "");
  const result = await hackathonMutation(formData, `/rounds/${field(formData, "phaseId")}/forms`);
  if (!result.ok) return { error: result.error };
  const formId = typeof result.data?.id === "string" ? result.data.id : "";
  if (!orgId || !formId) return { ok: true, message: result.message };
  redirect(consolePath(orgId, hackathonId, `rounds/forms/${encodeURIComponent(formId)}?created=1`));
}

/** The form's settings: title, description, required, its own window. */
export async function updateRoundFormAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/rounds/forms/${field(formData, "formId")}`, { method: "PUT" });
}

/** All of the form's questions at once: `fields` is the builder's JSON. */
export async function saveRoundFieldsAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/rounds/forms/${field(formData, "formId")}/fields`, {
    method: "PUT",
  });
}

/** Refused once a team answered the form (the API says so); back to the rounds after. */
export async function deleteRoundFormAction(_: FormState, formData: FormData): Promise<FormState> {
  const orgId = String(formData.get("orgId") ?? "");
  const hackathonId = String(formData.get("hackathonId") ?? "");
  const result = await hackathonMutation(formData, `/rounds/forms/${field(formData, "formId")}`, {
    method: "DELETE",
  });
  if (!result.ok) return { error: result.error };
  redirect(consolePath(orgId, hackathonId, "rounds"));
}

/** Shows (`publish=1`) or hides (`publish=0`) a round's decisions to participants. */
export async function publishRoundResultsAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, `/rounds/${field(formData, "phaseId")}/results`, {
    method: "PUT",
  });
}

export type EditResponseState = { error?: string; fieldErrors?: FieldErrors };

/**
 * An organizer corrects a team's answers (`PUT /rounds/forms/{formId}/responses/{id}`).
 * `fieldIds` lists the questions on the page: one the browser left out (an unticked box, no
 * option picked) is sent empty, so clearing an answer saves instead of keeping the old one.
 */
export async function editRoundResponseAction(
  orgId: string,
  formId: string,
  responseId: string,
  _: EditResponseState,
  formData: FormData,
): Promise<EditResponseState> {
  let ids: unknown;
  try {
    ids = JSON.parse(String(formData.get("fieldIds") ?? "[]"));
  } catch {
    ids = [];
  }
  formData.delete("fieldIds");
  if (Array.isArray(ids)) {
    for (const id of ids) {
      if (typeof id === "string" && !formData.has(`f_${id}`)) formData.set(`f_${id}`, "");
    }
  }
  const hackathonId = String(formData.get("hackathonId") ?? "");
  const result = await hackathonMutation(
    formData,
    `/rounds/forms/${encodeURIComponent(formId)}/responses/${encodeURIComponent(responseId)}`,
    { method: "PUT" },
  );
  if (!result.ok) {
    return {
      error: result.error,
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }
  redirect(
    `${consolePath(orgId, hackathonId, `rounds/forms/${formId}/responses/${responseId}`)}?updated=1`,
  );
}
