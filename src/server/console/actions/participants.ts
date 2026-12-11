"use server";

import type { FormState } from "@/components/forms/action-form";

import { hackathonAction } from "../action";

/**
 * Bulk bar on the participants table: decisions, check-in, or an email. Decisions never
 * email anyone; the organizer sends the matching email from the view afterwards.
 */
export async function participantsBulkAction(_: FormState, formData: FormData) {
  return hackathonAction(formData, "/participants/bulk");
}

/** Composer preview: the message is the preview JSON, as before. */
export async function previewParticipantsEmailAction(_: FormState, formData: FormData) {
  return hackathonAction(formData, "/participants/email/preview");
}

/** The registration desk: check in (or undo), on the whole event or a round's desk. */
export async function checkInAction(_: FormState, formData: FormData) {
  return hackathonAction(formData, "/checkin");
}

/** Import participants who registered elsewhere (a Luma guest export, mapped in the browser). */
export async function importParticipantsAction(_: FormState, formData: FormData) {
  return hackathonAction(formData, "/participants/import");
}
