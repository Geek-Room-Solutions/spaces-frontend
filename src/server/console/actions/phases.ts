"use server";

import type { FormState } from "@/components/forms/action-form";

import { field, hackathonAction } from "../action";

export async function createPhaseAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/phases");
}

export async function updatePhaseAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/phases/${field(formData, "phaseId")}`, { method: "PUT" });
}

/** Refused while the round has submissions (the API keeps the original message). */
export async function deletePhaseAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/phases/${field(formData, "phaseId")}`, { method: "DELETE" });
}
