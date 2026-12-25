"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { submit } from "@/lib/api/actions";
import { referralCookie } from "@/lib/referral";
import { registrationSchema } from "@/lib/validation/registration";

export type RegisterState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export async function registerAction(
  _prev: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  // Same checks as the API, so mistakes show up without a round trip.
  const fields = Object.fromEntries(
    [...formData].filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && !entry[0].startsWith("$ACTION"),
    ),
  );
  const parsed = registrationSchema.safeParse(fields);
  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const slug = parsed.data.programSlug;

  // The referral link that brought this builder in (set by the view beacon), never the form's.
  const referral = (await cookies()).get(referralCookie(slug))?.value;
  const { referral: _ignored, ...rest } = fields;
  const result = await submit(`/api/v1/programs/${encodeURIComponent(slug)}/registrations`, {
    ...rest,
    ...(referral ? { referral } : {}),
  });
  if (!result.ok) {
    return {
      error: result.error,
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }

  // Attributed now; later sign-ins shouldn't keep returning to this event.
  (await cookies()).delete(referralCookie(slug));
  revalidatePath(`/hackathons/${slug}`);
  revalidatePath("/dashboard");
  redirect(`/dashboard/${encodeURIComponent(slug)}?registered=1`);
}
