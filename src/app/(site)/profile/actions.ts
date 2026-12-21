"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { FormState } from "@/components/forms/action-form";
import { submit } from "@/lib/api/actions";
import { parseSkills } from "@/lib/profile";
import {
  GENDERS,
  graduationYearSchema,
  phoneSchema,
  roleValues,
  type Gender,
} from "@/lib/validation/registration";
import { webUrl } from "@/lib/validation/url";
import { isCountryCode } from "@/lib/countries";

/** An event id as email preference scopes accept it (`event:<id>`). */
const validEventId = (id: string) => /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(id);

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
function hostIs(value: string, host: string) {
  try {
    const { hostname } = new URL(value);
    return hostname === host || hostname.endsWith(`.${host}`);
  } catch {
    return false;
  }
}

// Zod runs refinements even after a failed format check, so hostIs must not throw.
const profileUrl = (host: string) =>
  webUrl("Enter a full URL starting with https://")
    .refine((v) => hostIs(v, host), `Use a ${host} link`)
    .optional()
    .or(z.literal(""));

const anyUrl = webUrl("Enter a full URL starting with https://").optional().or(z.literal(""));

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  role: z.enum(roleValues).optional().or(z.literal("")),
  organisation: optionalText(120),
  city: optionalText(80),
  country: z
    .string()
    .refine((v) => v === "" || isCountryCode(v), "Choose a country from the list")
    .optional(),
  phone: phoneSchema.optional().or(z.literal("")),
  degree: optionalText(120),
  graduationYear: graduationYearSchema,
  jobTitle: optionalText(80),
  experienceYears: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || (/^\d{1,2}$/.test(v) && Number(v) <= 60),
      "Enter whole years, from 0 to 60",
    )
    .optional(),
  skills: z.string().max(400).default(""),
  gender: z
    .enum(GENDERS.map((g) => g.value) as [Gender, ...Gender[]])
    .optional()
    .or(z.literal("")),
  githubUrl: profileUrl("github.com"),
  linkedinUrl: profileUrl("linkedin.com"),
  portfolioUrl: anyUrl,
  twitterUrl: anyUrl.refine(
    (v) => !v || hostIs(v, "x.com") || hostIs(v, "twitter.com"),
    "Use an x.com link",
  ),
});

/** App-owned profile updates never accept email verification or session identity from the form. */
export async function updateProfileAction(_: FormState, formData: FormData): Promise<FormState> {
  // Checked here too so mistakes show without a round trip; the API repeats every rule.
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    parseSkills(parsed.data.skills);
  } catch (error) {
    return { error: (error as Error).message };
  }
  const result = await submit("/api/v1/me/profile", formData);
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  return { ok: true, message: result.message };
}

export async function updateEmailPreferencesAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const ids = z
    .array(z.string().refine(validEventId))
    .max(100)
    .safeParse(formData.getAll("eventId"));
  const marketing = formData.get("marketingConsent");
  if (!ids.success || (marketing !== null && marketing !== "on"))
    return { error: "Invalid email preference selection." };
  // eventId repeats, so it always travels as a list.
  const body: Record<string, unknown> = { eventId: ids.data };
  for (const [key, value] of formData) {
    if ((key === "marketingConsent" || key.startsWith("eventEmail:")) && typeof value === "string")
      body[key] = value;
  }
  const result = await submit("/api/v1/me/email-preferences", body);
  if (!result.ok) return { error: result.error };
  revalidatePath("/profile");
  return { ok: true, message: result.message };
}

/** Sends the picked file as multipart, or `clear=1` to remove the current one. */
async function upload(path: string, formData: FormData, missing: string) {
  const clear = formData.get("clear") === "1";
  if (!clear) {
    const file = formData.get("file");
    if (!(file instanceof File) || !file.size) return { error: missing };
  }
  return submit(path, clear ? { clear: "1" } : formData);
}

export async function updateAvatarAction(_: FormState, formData: FormData): Promise<FormState> {
  const result = await upload("/api/v1/me/avatar", formData, "Choose an image to upload.");
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  return { ok: true, message: result.message };
}

/** Resumes are private: stored without a public URL and served by /api/resumes. */
export async function updateResumeAction(_: FormState, formData: FormData): Promise<FormState> {
  const result = await upload("/api/v1/me/resume", formData, "Choose a PDF to upload.");
  if (!result.ok) return { error: result.error };
  revalidatePath("/profile");
  return { ok: true, message: result.message };
}

export async function updatePublicProfileAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const handle = z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/, "Use 3–30 lower-case letters, numbers or hyphens.")
    .safeParse(formData.get("handle"));
  if (!handle.success) return { error: handle.error.issues[0]?.message };
  const result = await submit("/api/v1/me/public-profile", {
    handle: handle.data,
    bio: String(formData.get("bio") ?? ""),
    public: formData.get("public") === "on" ? "on" : "",
    whatsappOptIn: formData.get("whatsappOptIn") === "on" ? "on" : "",
  });
  if (!result.ok) return { error: result.error };
  revalidatePath("/profile");
  revalidatePath(`/builders/${handle.data}`);
  return { ok: true, message: result.message };
}
