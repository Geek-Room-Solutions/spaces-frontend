"use server";

import type { FormState } from "@/components/forms/action-form";

import { field, hackathonAction } from "../action";

/** Bulk bar on the teams table: select, waitlist or reject whole teams, email members, or set the track. */
export async function teamsBulkAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, "/teams/bulk");
}

/** Composer preview for the teams email; the message is the preview JSON. */
export async function previewTeamsEmailAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, "/teams/email/preview");
}

/**
 * Publishes to dashboards and, when asked, emails everyone in the audience. Announcements
 * are essential event mail, so they reach every registered participant in the audience
 * (suppressed addresses excepted), not only those who opted into optional updates.
 */
export async function publishAnnouncementAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, "/announcements");
}

export async function updateAnnouncementAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, `/announcements/${field(formData, "announcementId")}`, {
    method: "PUT",
  });
}

export async function pinAnnouncementAction(_: FormState, formData: FormData): Promise<FormState> {
  return hackathonAction(formData, `/announcements/${field(formData, "announcementId")}/pin`, {
    method: "PUT",
  });
}

export async function deleteAnnouncementAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  return hackathonAction(formData, `/announcements/${field(formData, "announcementId")}`, {
    method: "DELETE",
  });
}
