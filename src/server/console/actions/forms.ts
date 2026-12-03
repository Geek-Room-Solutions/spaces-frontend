"use server";

import type { FormState } from "@/components/forms/action-form";

import { hackathonAction } from "../action";

/** Saves the whole entry form at once: `fields` is the builder's JSON (`PUT /form`). */
export async function saveFormAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/form", { method: "PUT" });
}

/** Registration or form (`PUT /entry-mode`); refused once anyone took part the current way. */
export async function setEntryModeAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/entry-mode", { method: "PUT" });
}
