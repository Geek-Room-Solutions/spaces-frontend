"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { submit, type FieldErrors } from "@/lib/api/actions";

export type RoundFormState = { error?: string; fieldErrors?: FieldErrors };

const SLUG = /^[a-z0-9-]{1,80}$/;

/**
 * The team's answers to a round form (`POST /api/v1/me/programs/{slug}/forms/{formId}`): the
 * first save submits, later ones (while the form is open) replace the answers. Back on the
 * form page afterwards, with what's next.
 */
export async function saveRoundFormAction(
  slug: string,
  formId: string,
  _prev: RoundFormState,
  formData: FormData,
): Promise<RoundFormState> {
  if (!SLUG.test(slug) || !formId) return { error: "Unknown form." };
  const result = await submit<{ created?: boolean }>(
    `/api/v1/me/programs/${encodeURIComponent(slug)}/forms/${encodeURIComponent(formId)}`,
    formData,
  );
  if (!result.ok) {
    return {
      error: result.error,
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }
  const page = `/dashboard/${slug}/forms/${encodeURIComponent(formId)}`;
  revalidatePath(`/dashboard/${slug}`);
  revalidatePath(page);
  redirect(`${page}?saved=${result.data?.created ? "created" : "updated"}`);
}
