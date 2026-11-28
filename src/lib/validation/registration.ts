import { z } from "zod";

import { isCountryCode } from "@/lib/countries";

export const PARTICIPANT_ROLES = [
  { value: "student", label: "Student" },
  { value: "professional", label: "Working professional" },
  { value: "founder", label: "Founder" },
  { value: "other", label: "Other" },
] as const;

export const GENDERS = [
  { value: "female", label: "Woman" },
  { value: "male", label: "Man" },
  { value: "non_binary", label: "Non-binary" },
  { value: "prefer_not", label: "Prefer not to say" },
] as const;

export type Gender = (typeof GENDERS)[number]["value"];

/** Loose on purpose: builders write numbers many ways; organizers only need to call them. */
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9\s-]{7,16}$/, "Enter a valid phone number");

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
  gender: z
    .enum(GENDERS.map((g) => g.value) as [Gender, ...Gender[]])
    .optional()
    .or(z.literal("")),
  phone: phoneSchema.optional().or(z.literal("")),
  graduationYear: graduationYearSchema,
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

export const registrationSchema = z.discriminatedUnion("teamMode", [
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
]);

type WithOptionalEmailChoice<T> = T extends unknown
  ? Omit<T, "eventEmails"> & { eventEmails?: boolean }
  : never;
export type RegistrationInput = WithOptionalEmailChoice<z.infer<typeof registrationSchema>>;
