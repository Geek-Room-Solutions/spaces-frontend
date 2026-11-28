"use server";

import type { FormState } from "@/components/forms/action-form";

import { field, hackathonAction } from "../action";

export async function addAwardAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/awards");
}

export async function removeAwardAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/awards/${field(formData, "awardId")}`, { method: "DELETE" });
}

/** Publishes or hides the winners (owners/admins); optionally emails them and announces it. */
export async function publishResultsAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/results-publication", { method: "PUT" });
}
