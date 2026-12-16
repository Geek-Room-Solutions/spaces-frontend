"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { FormState } from "@/components/forms/action-form";
import { submit } from "@/lib/api/actions";
import { isCountryCode } from "@/lib/countries";
import { safeRedirect } from "@/lib/safe-redirect";
import { phoneSchema } from "@/lib/validation/registration";

const onboardingSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  phone: z.string().trim().min(1, "Enter your phone number").pipe(phoneSchema),
  city: z.string().trim().min(1, "Enter your city").max(80),
  country: z.string().refine(isCountryCode, "Choose a country from the list"),
  terms: z.literal("on", { error: "Accept the Terms and Privacy Policy to continue" }),
  newsletter: z.enum(["yes", "no"], { error: "Choose whether you want the newsletter" }),
});

/** The one-time onboarding. The API repeats every rule; this shows mistakes without a round trip. */
export async function completeOnboardingAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = onboardingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const result = await submit("/api/v1/me/onboarding", formData);
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  redirect(safeRedirect(String(formData.get("next") ?? "/dashboard")));
}
