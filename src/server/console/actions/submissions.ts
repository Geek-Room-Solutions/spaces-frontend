"use server";

import type { FormState } from "@/components/forms/action-form";

import { hackathonAction } from "../action";

export async function setSubmissionStatusAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, "/submissions/status", { method: "PUT" });
}

/** Bulk bar on the submissions table: a status change, or an email to the selected teams. */
export async function bulkSubmissionsAction(_: FormState, formData: FormData): Promise<FormState> {
  // "Email selected" reaches every member of each selected submission's team.
  if (formData.get("intent") === "email") return hackathonAction(formData, "/submissions/email");
  return hackathonAction(formData, "/submissions/bulk");
}

/** Composer preview for the submissions email. */
export async function previewSubmissionsEmailAction(_: FormState, formData: FormData) {
  return hackathonAction(formData, "/submissions/email/preview");
}
