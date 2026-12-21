"use server";

import type { FormState } from "@/components/forms/action-form";

import { field, hackathonAction, hackathonMutation } from "../action";

// Judges, mentors and contacts (`/people`).

/** A judge's, mentor's or contact's photo: stored, and its URL returned for the form. */
export async function uploadPersonImageAction(
  formData: FormData,
): Promise<{ url?: string; error?: string }> {
  const result = await hackathonMutation(formData, "/people-image", { multipart: true });
  if (!result.ok) return { error: result.error ?? "Upload failed. Please try again." };
  const url = result.data?.url;
  return typeof url === "string" ? { url } : { error: "Upload failed. Please try again." };
}

export async function addPersonAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/people");
}

export async function updatePersonAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/people/${field(formData, "personId")}`, { method: "PUT" });
}

/** The action message is the preview as JSON (the email composer parses it). */
export async function previewPeopleEmailAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, "/people/email/preview");
}

/** Optional email to opted-in contacts; imported addresses alone are not consent. */
export async function emailPeopleAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/people/email");
}

export async function removePersonAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/people/${field(formData, "personId")}`, { method: "DELETE" });
}

// Tracks, resources and side events. These endpoints are not in the API yet (see report);
// the paths follow the documented conventions and the original form fields.

export async function addTrackAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/tracks");
}

export async function updateTrackAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/tracks/${field(formData, "trackId")}`, { method: "PUT" });
}

/** Shows ("1") or hides ("0") the problem statements on the program page and dashboards. */
export async function setTracksRevealedAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, "/tracks-revealed", { method: "PUT" });
}

/** Teams and track announcements drop the track (ON DELETE SET NULL). */
export async function removeTrackAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/tracks/${field(formData, "trackId")}`, { method: "DELETE" });
}

export async function addResourceAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/resources");
}

export async function updateResourceAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/resources/${field(formData, "resourceId")}`, {
    method: "PUT",
  });
}

export async function removeResourceAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/resources/${field(formData, "resourceId")}`, {
    method: "DELETE",
  });
}

export async function addEventAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/side-events");
}

export async function updateEventAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/side-events/${field(formData, "eventId")}`, { method: "PUT" });
}

export async function removeEventAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/side-events/${field(formData, "eventId")}`, {
    method: "DELETE",
  });
}

// Referral links.

export async function addReferralAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/referrals");
}

export async function renameReferralAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/referrals/${field(formData, "referralId")}`, {
    method: "PUT",
  });
}

export async function setReferralsPublicAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, "/referrals/visibility", { method: "PUT" });
}

export async function removeReferralAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/referrals/${field(formData, "referralId")}`, {
    method: "DELETE",
  });
}
