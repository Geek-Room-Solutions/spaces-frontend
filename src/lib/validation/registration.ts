import { isValidPhoneNumber } from "libphonenumber-js";
import { z } from "zod";

import { isCountryCode } from "@/lib/countries";

export const PARTICIPANT_ROLES = [
  { value: "student", label: "Student" },
  { value: "professional", label: "Working professional" },
  { value: "founder", label: "Founder" },
  { value: "other", label: "Other" },
] as const;

export const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "non_binary", label: "Non-binary" },
  { value: "prefer_not", label: "Prefer not to say" },
] as const;

export type Gender = (typeof GENDERS)[number]["value"];

/**
 * A real number for its country (libphonenumber's rules, like the API). The phone field posts
 * the international form (+919876543210); a bare national number is read as Indian.
 */
export const phoneSchema = z
  .string()
  .trim()
  .refine((v) => isValidPhoneNumber(v, "IN"), "Enter a valid phone number");

/** "" → undefined, "2027" → 2027; rejects anything that isn't a plausible year. */
export const graduationYearSchema = z
  .union([z.literal(""), z.coerce.number().int().min(1980).max(2100)])
  .optional()
  .transform((v) => (v === "" || v === undefined ? undefined : v));

export const roleValues = PARTICIPANT_ROLES.map((r) => r.value) as [
  (typeof PARTICIPANT_ROLES)[number]["value"],
  ...(typeof PARTICIPANT_ROLES)[number]["value"][],
];

export const inviteCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6}$/, "Invite codes are 6 letters or numbers");

const base = z.object({
  programSlug: z.string().min(1).max(80),
  role: z.enum(roleValues, { message: "Choose what describes you best" }),
  organisation: z.string().trim().min(2, "Enter your college or company").max(120),
  country: z.string().refine(isCountryCode, "Choose the country you're based in"),
  // Every built-in question is required; organizers can't remove them (the API checks the same).
  gender: z.enum(GENDERS.map((g) => g.value) as [Gender, ...Gender[]], {
    message: "Choose your gender, or Prefer not to say",
  }),
  phone: z
    .string()
    .trim()
    .min(1, "Enter your phone number for event-day updates")
    .pipe(phoneSchema),
  graduationYear: graduationYearSchema,
  /** Working professionals: their designation and years of experience (checked by role below). */
  jobTitle: z.string().trim().max(80).optional().or(z.literal("")),
  experienceYears: z.string().trim().optional().or(z.literal("")),
  /** No longer asked; older forms may still send it. */
  motivation: z
    .string()
    .trim()
    .max(600, "Keep it under 600 characters")
    .optional()
    .or(z.literal("")),
  referral: z.string().trim().max(40).optional().or(z.literal("")),
  /**
   * Registering means agreeing to this event's emails (updates, announcements, results):
   * the one required checkbox below covers it, so the choice is always on.
   */
  eventEmails: z
    .unknown()
    .optional()
    .transform(() => true as const),
  acceptRules: z.literal("on", {
    message: "Please agree to the rules and to receive this event's emails",
  }),
});

/** Each role answers its own details; the API checks the same with the same messages. */
function roleDetails(
  v: { role: string; graduationYear?: number; jobTitle?: string; experienceYears?: string },
  ctx: z.RefinementCtx,
) {
  if (v.role === "student" && v.graduationYear === undefined)
    ctx.addIssue({
      code: "custom",
      path: ["graduationYear"],
      message: "Choose the year you graduate",
    });
  if (v.role !== "professional") return;
  if ((v.jobTitle ?? "").length < 2)
    ctx.addIssue({ code: "custom", path: ["jobTitle"], message: "Enter your designation" });
  const years = v.experienceYears ?? "";
  if (!years)
    ctx.addIssue({
      code: "custom",
      path: ["experienceYears"],
      message: "Enter your years of experience",
    });
  else if (!/^\d{1,2}$/.test(years) || Number(years) > 60)
    ctx.addIssue({
      code: "custom",
      path: ["experienceYears"],
      message: "Enter whole years, from 0 to 60",
    });
}

export const registrationSchema = z
  .discriminatedUnion("teamMode", [
    // In team events going solo still means a named team of one (checked on the server, which
    // knows the event); individual events send no team name.
    base.extend({
      teamMode: z.literal("solo"),
      teamName: z.string().trim().max(40).optional().or(z.literal("")),
    }),
    base.extend({
      teamMode: z.literal("create"),
      teamName: z.string().trim().min(2, "Team name must be at least 2 characters").max(40),
    }),
    base.extend({ teamMode: z.literal("join"), inviteCode: inviteCodeSchema }),
  ])
  .superRefine(roleDetails);

type WithOptionalEmailChoice<T> = T extends unknown
  ? Omit<T, "eventEmails"> & { eventEmails?: boolean }
  : never;
export type RegistrationInput = WithOptionalEmailChoice<z.infer<typeof registrationSchema>>;
