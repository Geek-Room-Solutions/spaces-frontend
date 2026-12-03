"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { submit, type FieldErrors } from "@/lib/api/actions";

export type SubmitFormState = { error?: string; fieldErrors?: FieldErrors };

const SLUG = /^[a-z0-9-]{1,80}$/;

/**
 * Sends the builder's one response. The API checks the session, that the form is open, every
 * answer, and that this account hasn't submitted before; the page then shows the submission.
 */
export async function submitEventFormAction(
  _prev: SubmitFormState,
  formData: FormData,
): Promise<SubmitFormState> {
  const slug = formData.get("programSlug");
  if (typeof slug !== "string" || !SLUG.test(slug)) return { error: "Unknown event." };
  formData.delete("programSlug");
  const result = await submit(
    `/api/v1/programs/${encodeURIComponent(slug)}/form/responses`,
    formData,
  );
  if (!result.ok) {
    // Already submitted (another tab, a double click): show what's on file.
    if (result.status === 409) redirect(`/hackathons/${slug}/submit`);
    return {
      error: result.error,
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }
  revalidatePath(`/hackathons/${slug}/submit`);
  redirect(`/hackathons/${slug}/submit?submitted=1`);
}
