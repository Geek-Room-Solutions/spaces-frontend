"use server";

import type { FormState } from "@/components/forms/action-form";

import { field, hackathonAction } from "../action";

/** Title, dates, format, location, audience, prize pool… (`PUT /basics`, slug re-read). */
export async function saveBasicsAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/basics", { method: "PUT" });
}

/** Cover or logo upload; multipart `field` (banner|logo) and `file`. */
export async function uploadBrandingAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/branding", { multipart: true });
}

export async function savePageContentAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/page-content", { method: "PUT" });
}

export async function saveRulesAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/rules", { method: "PUT" });
}

export async function saveFaqsAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/faqs", { method: "PUT" });
}

export async function addPrizeAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/prizes");
}

export async function updatePrizeAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/prizes/${field(formData, "prizeId")}`, { method: "PUT" });
}

export async function removePrizeAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/prizes/${field(formData, "prizeId")}`, { method: "DELETE" });
}

/** Multipart: name, tier, description, url, position and the required `logo` file. */
export async function addSponsorAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/sponsors", { multipart: true });
}

/** Edits a sponsor; a new logo file is optional (multipart either way). */
export async function updateSponsorAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/sponsors/${field(formData, "sponsorId")}`, {
    method: "PUT",
    multipart: true,
  });
}

export async function removeSponsorAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/sponsors/${field(formData, "sponsorId")}`, {
    method: "DELETE",
  });
}

export async function saveRegistrationSettingsAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, "/registration-settings", { method: "PUT" });
}

export async function setRegistrationsPausedAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, "/registrations-paused", { method: "PUT" });
}

export async function addRegistrationQuestionAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, "/registration-questions");
}

export async function updateRegistrationQuestionAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, `/registration-questions/${field(formData, "questionId")}`, {
    method: "PUT",
  });
}

export async function removeRegistrationQuestionAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, `/registration-questions/${field(formData, "questionId")}`, {
    method: "DELETE",
  });
}
