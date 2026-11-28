"use server";

import type { FormState } from "@/components/forms/action-form";

import { hackathonAction } from "../action";

/** Creates a unique QR pass for everyone in the round who doesn't have one yet. */
export async function generatePassesAction(_: FormState, formData: FormData) {
  return hackathonAction(formData, "/checkin/passes/generate");
}

/**
 * Emails passes in the round: every not-yet-sent one, or (scope "selected") exactly the
 * ticked people's, or everyone in the round when "select all" covers every page.
 */
export async function emailPassesAction(_: FormState, formData: FormData) {
  return hackathonAction(formData, "/checkin/passes/email");
}

/** Check-in from a scanned QR pass. */
export async function passCheckInAction(_: FormState, formData: FormData) {
  return hackathonAction(formData, "/checkin/passes/scan");
}
