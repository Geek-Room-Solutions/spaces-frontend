"use server";

import type { FormState } from "@/components/forms/action-form";

import { hackathonAction } from "../action";

export async function setSubmissionStatusAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, "/submissions/status", { method: "PUT" });
}

/** Bulk bar on the submissions table. */
export async function bulkSubmissionsAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/submissions/bulk");
}
