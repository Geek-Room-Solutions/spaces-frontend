"use server";

import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";

import type { FormState } from "@/components/forms/action-form";
import { db } from "@/db";
import { hackathon, prize, registrationQuestion, sponsor } from "@/db/schema";
import { parseFaqs, parseLines, parseParagraphs, parseRules } from "@/lib/content-format";
import { publicReadCache } from "@/lib/server/public-read-cache";
import { storeImage, UploadError } from "@/lib/server/storage";
import { fromLocalInput, slugify } from "@/lib/utils";
import { roleValues } from "@/lib/validation/registration";
import { audienceSchema, CREATABLE_CATEGORIES, locationSchema } from "@/lib/location";
import { webUrl } from "@/lib/validation/url";
import {
  formatPrizePool,
  isPrizeCurrency,
  PRIZE_ICONS,
  PRIZE_CURRENCY_VALUES,
  PRIZE_POOL_MAX,
  prizePoolChangeProblem,
  type PrizeCurrency,
} from "@/lib/prize-pool";
import { PROGRAM_CATEGORIES } from "@/types/program";

import {
  checkHackathonAccess,
  ConsoleError,
  hackathonAction,
  revalidateHackathon,
} from "../action";

const optional = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const checkbox = z
  .literal("on")
  .optional()
  .transform((v) => v === "on");
const localDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Pick a date and time")
  .transform(fromLocalInput);
const id = z.string().min(1);
const toAmount = (v: string | undefined) => (v ? Number(v) : undefined);
const prizeAmountField = z
  .string()
  .trim()
  .regex(/^\d*$/, "Enter the prize pool as a whole number, without commas.")
  .optional()
  .transform(toAmount);
/** Whether a date field was actually edited; inputs only carry minutes. */
const changedTo = (next: Date, current: Date | null) =>
  !current || Math.floor(next.getTime() / 60_000) !== Math.floor(current.getTime() / 60_000);
// Schemas live at module level: inline non-async functions inside a "use server"
// action call are rejected by the Server Actions compiler.
const toSlug = (value: string) => slugify(value);
const slugField = z.string().trim().max(60).transform(toSlug);
const capacityField = z.coerce
  .number()
  .int()
  .min(1)
  .max(1_000_000)
  .optional()
  .or(z.literal("").transform(() => undefined));

async function patchContent(
  hackathonId: string,
  patch: Partial<typeof hackathon.$inferSelect.content>,
) {
  // Merge against the locked current row, not an earlier JavaScript snapshot.
  // Disjoint section saves can then run concurrently without losing each other.
  await db
    .update(hackathon)
    .set({
      content: sql`coalesce(${hackathon.content}, ${JSON.stringify({ overview: [], highlights: [] })}::jsonb) || ${JSON.stringify(patch)}::jsonb`,
    })
    .where(eq(hackathon.id, hackathonId));
}

export const saveBasicsAction = hackathonAction(
  "content",
  z
    .object({
      title: z.string().trim().min(3, "Name is required").max(100),
      slug: slugField,
      tagline: optional(140),
      organizerLabel: optional(80),
      // Hackathon types, or the event's existing (legacy) format; checked below.
      category: z.enum(PROGRAM_CATEGORIES),
      secondCategory: z.enum(["", ...PROGRAM_CATEGORIES]).default(""),
      startDate: localDate,
      endDate: localDate,
      participation: z.enum(["individual", "team"]),
      teamMin: z.coerce.number().int().min(1).max(10),
      teamMax: z.coerce.number().int().min(1).max(10),
      // Whole units; empty leaves no prize pool (or keeps an older text-only one).
      prizeAmount: prizeAmountField,
      prizeCurrency: z.enum(["", ...PRIZE_CURRENCY_VALUES]).default(""),
      contactEmail: z
        .string()
        .trim()
        .email("Enter a valid support email")
        .optional()
        .or(z.literal("")),
      externalUrl: webUrl("Enter a full URL").optional().or(z.literal("")),
      communityUrl: webUrl("Enter a full community link").optional().or(z.literal("")),
    })
    .and(locationSchema)
    .and(audienceSchema),
  async (d, { hackathon: h }) => {
    if (d.endDate <= d.startDate) throw new ConsoleError("The end must be after the start.");
    // A new end date can't be in the past; an ended event can still save other details.
    if (changedTo(d.endDate, h.endDate) && d.endDate.getTime() <= Date.now())
      throw new ConsoleError("The end can't be in the past.");

    let pool: { amount: number; currency: PrizeCurrency } | null = null;
    if (d.prizeAmount !== undefined) {
      if (!Number.isSafeInteger(d.prizeAmount) || d.prizeAmount > PRIZE_POOL_MAX)
        throw new ConsoleError("That prize pool is too large.");
      if (!isPrizeCurrency(d.prizeCurrency))
        throw new ConsoleError("Choose the prize pool's currency.");
      pool = { amount: d.prizeAmount, currency: d.prizeCurrency };
    }
    const poolProblem = prizePoolChangeProblem(
      {
        amount: h.prizePoolAmount,
        currency: h.prizePoolCurrency,
        everPublished: h.publishedAt !== null,
      },
      pool,
    );
    if (poolProblem) throw new ConsoleError(poolProblem);
    // New formats are hackathons; an older event may keep the format it already has.
    for (const c of [d.category, d.secondCategory].filter(Boolean)) {
      if (!CREATABLE_CATEGORIES.includes(c as never) && !h.categories.includes(c as never)) {
        throw new ConsoleError("Choose a hackathon type or a meetup, workshop or session.");
      }
    }

    if (d.participation === "team" && d.teamMin > d.teamMax)
      throw new ConsoleError("Min team size is above the max.");
    if (d.slug.length < 3) throw new ConsoleError("The URL needs at least 3 letters or numbers.");
    const categories = [
      ...new Set([d.category, d.secondCategory].filter(Boolean)),
    ] as (typeof d.category)[];
    const saved = await db
      .update(hackathon)
      .set({
        title: d.title,
        slug: d.slug,
        tagline: d.tagline ?? "",
        organizerLabel: d.organizerLabel || null,
        categories,
        mode: d.mode,
        city: d.city,
        venue: d.venue,
        country: d.country,
        region: d.region,
        cityName: d.cityName,
        onlinePlatform: d.onlinePlatform,
        audience: d.audience,
        audienceCountry: d.audienceCountry,
        startDate: d.startDate,
        endDate: d.endDate,
        participation: d.participation,
        teamMin: d.participation === "team" ? d.teamMin : 1,
        teamMax: d.participation === "team" ? d.teamMax : 1,
        ...(pool
          ? {
              prizePool: formatPrizePool(pool.amount, pool.currency),
              prizePoolAmount: pool.amount,
              prizePoolCurrency: pool.currency,
            }
          : h.prizePoolAmount !== null
            ? { prizePool: null, prizePoolAmount: null, prizePoolCurrency: null }
            : {}),
        contactEmail: d.contactEmail || null,
        externalUrl: d.externalUrl || null,
        communityUrl: d.communityUrl || null,
      })
      // Checked again in the update itself, so a publish racing this save can't let a
      // published prize pool shrink.
      .where(
        and(
          eq(hackathon.id, h.id),
          pool
            ? sql`(${hackathon.publishedAt} IS NULL OR ${hackathon.prizePoolAmount} IS NULL OR (${hackathon.prizePoolCurrency} = ${pool.currency} AND ${hackathon.prizePoolAmount} <= ${pool.amount}))`
            : sql`(${hackathon.publishedAt} IS NULL OR ${hackathon.prizePoolAmount} IS NULL)`,
        ),
      )
      .returning({ id: hackathon.id });
    if (!saved.length)
      throw new ConsoleError("The event was published meanwhile. Reload and check the prize pool.");
    return d.slug !== h.slug ? `Saved. The page moved to /hackathons/${d.slug}` : "Basics saved";
  },
);

/** Cover or logo upload; multipart, so it can't go through the JSON-ish schema helper. */
export async function uploadBrandingAction(_: FormState, formData: FormData): Promise<FormState> {
  const hackathonId = String(formData.get("hackathonId") ?? "");
  const field = formData.get("field");
  const file = formData.get("file");
  const check = await checkHackathonAccess(hackathonId, "content");
  if ("error" in check) return { error: check.error };
  const { access } = check;
  if (field !== "banner" && field !== "logo") return { error: "Unknown image." };
  if (!(file instanceof File)) return { error: "Choose an image to upload." };
  try {
    const url = await storeImage(file, `hackathons/${hackathonId}`);
    await db
      .update(hackathon)
      .set({ [field]: url })
      .where(eq(hackathon.id, hackathonId));
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message };
    console.error("[branding] upload failed", error);
    return { error: "Upload failed. Please try again." };
  }
  revalidateHackathon(access.hackathon.slug, access.org.id, hackathonId);
  return { ok: true, message: field === "banner" ? "Cover updated" : "Logo updated" };
}

export const savePageContentAction = hackathonAction(
  "content",
  z.object({
    overview: z.string().max(10_000).default(""),
    highlights: z.string().max(4000).default(""),
    whyParticipate: z.string().max(4000).default(""),
    outro: z.string().max(2000).default(""),
  }),
  async (d, { hackathon: h }) => {
    await patchContent(h.id, {
      overview: parseParagraphs(d.overview),
      highlights: parseLines(d.highlights),
      whyParticipate: parseLines(d.whyParticipate),
      outro: parseLines(d.outro),
    });
    return "Page content saved";
  },
  { refresh: "detail", section: "content/page" },
);

export const saveRulesAction = hackathonAction(
  "content",
  z.object({
    rules: z.string().max(30_000).default(""),
    eligibility: z.string().max(6000).default(""),
  }),
  async (d, { hackathon: h }) => {
    await patchContent(h.id, {
      rules: parseRules(d.rules),
      eligibility: parseLines(d.eligibility),
    });
    return "Rules and eligibility saved";
  },
  { refresh: "detail", section: "content/rules" },
);

export const saveFaqsAction = hackathonAction(
  "content",
  z.object({ faqs: z.string().max(20_000).default("") }),
  async (d, { hackathon: h }) => {
    const faqs = parseFaqs(d.faqs);
    await patchContent(h.id, { faqs });
    return `${faqs.length} FAQs saved`;
  },
  { refresh: "detail", section: "content/faqs" },
);

const prizeSchema = z.object({
  title: z.string().trim().min(2, "Name the prize").max(100),
  value: z.string().trim().min(1, "Add the value, e.g. ₹50,000").max(60),
  description: optional(400),
  icon: z.enum(PRIZE_ICONS),
  winners: optional(60),
  sponsor: optional(80),
  position: z.coerce.number().int().min(0).default(0),
});

export const addPrizeAction = hackathonAction(
  "content",
  prizeSchema,
  async (p, { hackathon: h }) => {
    await db.insert(prize).values({
      hackathonId: h.id,
      ...p,
      description: p.description ?? "",
      winners: p.winners || null,
      sponsor: p.sponsor || null,
    });
    return "Prize added";
  },
);

export const updatePrizeAction = hackathonAction(
  "content",
  prizeSchema.omit({ position: true }).extend({ prizeId: id }),
  async ({ prizeId, ...p }, { hackathon: h }) => {
    await db
      .update(prize)
      .set({
        ...p,
        description: p.description ?? "",
        winners: p.winners || null,
        sponsor: p.sponsor || null,
      })
      .where(and(eq(prize.id, prizeId), eq(prize.hackathonId, h.id)));
    return "Prize updated";
  },
);

export const removePrizeAction = hackathonAction(
  "content",
  z.object({ prizeId: id }),
  async ({ prizeId }, { hackathon: h }) => {
    await db.delete(prize).where(and(eq(prize.id, prizeId), eq(prize.hackathonId, h.id)));
    return "Prize removed";
  },
);

const sponsorSchema = z.object({
  name: z.string().trim().min(2, "Sponsor name is required").max(80),
  tier: z.string().trim().min(2).max(40).default("Partner"),
  description: optional(300),
  url: webUrl("Enter a full URL").optional().or(z.literal("")),
  position: z.coerce.number().int().min(0).default(0),
});

export async function addSponsorAction(_: FormState, formData: FormData): Promise<FormState> {
  const hackathonId = String(formData.get("hackathonId") ?? "");
  const check = await checkHackathonAccess(hackathonId, "content");
  if ("error" in check) return { error: check.error };
  const { access } = check;
  const parsed = sponsorSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const file = formData.get("logo");
  if (!(file instanceof File) || !file.size) return { error: "Upload the sponsor's logo." };
  try {
    const logo = await storeImage(file, `hackathons/${hackathonId}/sponsors`);
    await db.insert(sponsor).values({
      hackathonId,
      ...parsed.data,
      description: parsed.data.description ?? "",
      url: parsed.data.url || null,
      logo,
    });
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message };
    console.error("[sponsor] add failed", error);
    return { error: "Could not add the sponsor." };
  }
  await publicReadCache.invalidate();
  revalidateHackathon(access.hackathon.slug, access.org.id, hackathonId);
  return { ok: true, message: "Sponsor added" };
}

/** Edits a sponsor; a new logo file is optional. */
export async function updateSponsorAction(_: FormState, formData: FormData): Promise<FormState> {
  const hackathonId = String(formData.get("hackathonId") ?? "");
  const sponsorId = String(formData.get("sponsorId") ?? "");
  const check = await checkHackathonAccess(hackathonId, "content");
  if ("error" in check) return { error: check.error };
  const parsed = sponsorSchema.omit({ position: true }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const file = formData.get("logo");
  try {
    const logo =
      file instanceof File && file.size
        ? await storeImage(file, `hackathons/${hackathonId}/sponsors`)
        : undefined;
    await db
      .update(sponsor)
      .set({
        ...parsed.data,
        description: parsed.data.description ?? "",
        url: parsed.data.url || null,
        ...(logo ? { logo } : {}),
      })
      .where(and(eq(sponsor.id, sponsorId), eq(sponsor.hackathonId, hackathonId)));
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message };
    console.error("[sponsor] update failed", error);
    return { error: "Could not update the sponsor." };
  }
  await publicReadCache.invalidate();
  revalidateHackathon(check.access.hackathon.slug, check.access.org.id, hackathonId);
  return { ok: true, message: "Sponsor updated" };
}

export const removeSponsorAction = hackathonAction(
  "content",
  z.object({ sponsorId: id }),
  async ({ sponsorId }, { hackathon: h }) => {
    await db.delete(sponsor).where(and(eq(sponsor.id, sponsorId), eq(sponsor.hackathonId, h.id)));
    return "Sponsor removed";
  },
);

/** "iitd.ac.in, @dtu.ac.in" → ["iitd.ac.in", "dtu.ac.in"] */
function parseDomains(raw: string) {
  const domains = raw
    .split(/[\s,]+/)
    .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
  const bad = domains.find((d) => !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d));
  if (bad) throw new ConsoleError(`"${bad}" isn't a valid email domain.`);
  return [...new Set(domains)].slice(0, 20);
}

const roleField = z.enum(roleValues);
// One checked box arrives as a string, several as an array.
const rolesField = z
  .union([roleField, z.array(roleField)])
  .optional()
  .transform((v) => [...new Set(v === undefined ? [] : [v].flat())]);
const yearField = z
  .union([z.literal(""), z.coerce.number().int().min(1980).max(2100)])
  .optional()
  .transform((v) => (typeof v === "number" ? v : null));

export const saveRegistrationSettingsAction = hackathonAction(
  "program",
  z.object({
    registrationDeadline: localDate,
    capacity: capacityField,
    requireApproval: checkbox,
    allowedDomains: z.string().max(1000).default(""),
    eligibleRoles: rolesField,
    graduationYearMin: yearField,
    graduationYearMax: yearField,
  }),
  async (d, { hackathon: h }) => {
    if (d.registrationDeadline > h.endDate)
      throw new ConsoleError("Registrations must close before the hackathon ends.");
    // Older events may close before they start; only a new date must fall inside the event.
    if (
      changedTo(d.registrationDeadline, h.registrationDeadline) &&
      d.registrationDeadline < h.startDate
    )
      throw new ConsoleError("Registrations must close between the start and the end.");
    if (
      changedTo(d.registrationDeadline, h.registrationDeadline) &&
      d.registrationDeadline.getTime() <= Date.now()
    )
      throw new ConsoleError("Registrations can't close in the past.");
    if (d.graduationYearMin && d.graduationYearMax && d.graduationYearMin > d.graduationYearMax)
      throw new ConsoleError("The earliest graduation year must come before the latest.");
    if (!d.eligibleRoles.length)
      throw new ConsoleError("Tick at least one group who can register.");
    // Every role ticked is the same as no restriction.
    const roles = d.eligibleRoles.length === roleValues.length ? [] : d.eligibleRoles;
    if ((d.graduationYearMin || d.graduationYearMax) && roles.length && !roles.includes("student"))
      throw new ConsoleError(
        "Graduation years only apply to students. Allow students or clear them.",
      );
    await db
      .update(hackathon)
      .set({
        registrationDeadline: d.registrationDeadline,
        capacity: d.capacity ?? null,
        requireApproval: d.requireApproval,
        allowedDomains: parseDomains(d.allowedDomains),
        eligibleRoles: roles,
        graduationYearMin: d.graduationYearMin,
        graduationYearMax: d.graduationYearMax,
      })
      .where(eq(hackathon.id, h.id));
    return "Registration settings saved";
  },
);

export const setRegistrationsPausedAction = hackathonAction(
  "program",
  z.object({ paused: z.enum(["1", "0"]) }),
  async ({ paused }, { hackathon: h }) => {
    await db
      .update(hackathon)
      .set({ registrationsPaused: paused === "1" })
      .where(eq(hackathon.id, h.id));
    return paused === "1" ? "Registrations paused" : "Registrations reopened";
  },
);

const registrationQuestionSchema = z.object({
  label: z.string().trim().min(2, "Write the question").max(200),
  helpText: optional(300),
  type: z.enum(["text", "textarea", "url", "select", "number"]),
  required: checkbox,
  options: optional(2000),
  position: z.coerce.number().int().min(0).default(0),
});

function questionOptions(type: string, raw?: string) {
  const options = type === "select" ? parseLines(raw ?? "").slice(0, 50) : null;
  if (type === "select" && !options?.length)
    throw new ConsoleError("Add at least one option, one per line.");
  return options;
}

export const addRegistrationQuestionAction = hackathonAction(
  "program",
  registrationQuestionSchema,
  async (q, { hackathon: h }) => {
    const options = questionOptions(q.type, q.options);
    await db
      .insert(registrationQuestion)
      .values({ hackathonId: h.id, ...q, helpText: q.helpText || null, options });
    return "Question added";
  },
);

export const updateRegistrationQuestionAction = hackathonAction(
  "program",
  registrationQuestionSchema.omit({ position: true }).extend({ questionId: id }),
  async ({ questionId, ...q }, { hackathon: h }) => {
    const options = questionOptions(q.type, q.options);
    await db
      .update(registrationQuestion)
      .set({ ...q, helpText: q.helpText || null, options })
      .where(
        and(eq(registrationQuestion.id, questionId), eq(registrationQuestion.hackathonId, h.id)),
      );
    return "Question updated";
  },
);

export const removeRegistrationQuestionAction = hackathonAction(
  "program",
  z.object({ questionId: id }),
  async ({ questionId }, { hackathon: h }) => {
    await db
      .delete(registrationQuestion)
      .where(
        and(eq(registrationQuestion.id, questionId), eq(registrationQuestion.hackathonId, h.id)),
      );
    return "Question removed";
  },
);
