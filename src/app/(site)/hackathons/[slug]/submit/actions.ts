"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { submit, type FieldErrors } from "@/lib/api/actions";

export type SubmitFormState = { error?: string; fieldErrors?: FieldErrors };

const SLUG = /^[a-z0-9-]{1,80}$/;

export async function submitEventFormAction(
  _prev: SubmitFormState,
  formData: FormData,
): Promise<SubmitFormState> {
  return saveEventForm(formData);
}

export async function updateEventFormAction(
  responseId: string,
  _prev: SubmitFormState,
  formData: FormData,
): Promise<SubmitFormState> {
  return saveEventForm(formData, responseId);
}

async function saveEventForm(formData: FormData, responseId?: string): Promise<SubmitFormState> {
  const slug = formData.get("programSlug");
  if (typeof slug !== "string" || !SLUG.test(slug)) return { error: "Unknown event." };
  formData.delete("programSlug");

  const path = `/api/v1/programs/${encodeURIComponent(slug)}/form/responses`;
  const result = responseId
    ? await submit(`${path}/${encodeURIComponent(responseId)}`, formData, { method: "PUT" })
    : await submit(path, formData);
  const here = `/hackathons/${slug}/submit`;
  if (!result.ok) {
    if (!responseId && result.status === 409) redirect(here);
    return {
      error: result.error,
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }
  revalidatePath(here);
  redirect(`${here}?${responseId ? "updated" : "submitted"}=1`);
}
