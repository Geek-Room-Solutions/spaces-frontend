"use server";

import type { FormState } from "@/components/forms/action-form";

import { hackathonAction } from "../action";

export async function saveCertificateSettingsAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, "/certificate-settings", { method: "PUT" });
}

export async function emailCertificatesAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, "/certificate-emails");
}
