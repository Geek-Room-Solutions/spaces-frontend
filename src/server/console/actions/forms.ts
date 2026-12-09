"use server";

import { redirect } from "next/navigation";

import type { FormState } from "@/components/forms/action-form";
import type { FieldErrors } from "@/lib/api/actions";
import { consolePath } from "@/lib/routes";

import { hackathonAction, hackathonMutation } from "../action";

/** Saves the whole entry form at once: `fields` is the builder's JSON (`PUT /form`). */
export async function saveFormAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/form", { method: "PUT" });
}

/** Registration or form (`PUT /entry-mode`); refused once anyone took part the current way. */
export async function setEntryModeAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/entry-mode", { method: "PUT" });
}

export type EditResponseState = { error?: string; fieldErrors?: FieldErrors };

/**
 * An organizer corrects someone's answers (`PUT /form/responses/{id}`). `fieldIds` lists the
 * questions on the page: one the browser left out (an unticked box, no option picked) is
 * sent empty, so clearing an answer saves instead of keeping the old one.
 */
export async function editFormResponseAction(
  orgId: string,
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
    `/form/responses/${encodeURIComponent(responseId)}`,
    { method: "PUT" },
  );
  if (!result.ok) {
    return {
      error: result.error,
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }
  redirect(`${consolePath(orgId, hackathonId, `form/responses/${responseId}`)}?updated=1`);
}
