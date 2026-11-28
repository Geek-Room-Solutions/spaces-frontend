"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { FormState } from "@/components/forms/action-form";
import { getSession } from "@/lib/auth";
import { ALL_PERMISSIONS } from "@/lib/permissions";
import { consolePath, orgPath } from "@/lib/routes";
import { storeImage, UploadError } from "@/lib/server/storage";
import { fromLocalInput } from "@/lib/utils";
import { atLeast, getOrgAccess, type OrgRole } from "@/server/access";
import { ConsoleError, formToObject, permissionsField } from "@/server/console/action";
import {
  audienceSchema,
  CREATABLE_CATEGORIES,
  isHackathonType,
  newEventLocationSchema,
} from "@/lib/location";
import { webUrl } from "@/lib/validation/url";
import {
  CUSTOM_PRIZE_VALUES,
  MAX_PRIZES,
  PRIZE_CURRENCY_VALUES,
  PRIZE_POOL_MAX,
  prizePlanProblem,
  type PlannedPrize,
} from "@/lib/prize-pool";
import { rateLimit, requestIp, withinEmailLimit } from "@/lib/server/rate-limit";
import { InviteError, respondToInvite, sendInvite } from "@/server/invites";
import {
  revokeInvite,
  setMemberPaused,
  createHackathon,
  assertOrgNameFree,
  createOrganization,
  deleteOrganization,
  getInvite,
  removeMember,
  setMemberAccess,
  setOrganizationLogo,
  updateOrganization,
} from "@/server/console/organizations";

const roleSchema = z.enum(["owner", "admin", "member"]);
const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const optionalUrl = webUrl("Enter a full URL starting with https://").optional().or(z.literal(""));

type OrgContext = {
  org: { id: string; name: string };
  userId: string;
  userName: string;
  role: OrgRole;
};

async function withOrg(
  formData: FormData,
  needed: OrgRole,
  fn: (ctx: OrgContext) => Promise<string | void>,
): Promise<FormState> {
  const orgId = formData.get("orgId");
  if (typeof orgId !== "string") return { error: "Missing organization." };
  const access = await getOrgAccess(orgId);
  if (!access) return { error: "You don't have access to this organization." };
  if (!atLeast(access.role, needed)) return { error: `Only ${needed}s can do this.` };
  try {
    const message = await fn({
      org: access.org,
      userId: access.session.user.id,
      userName: access.session.user.name,
      role: access.role,
    });
    revalidatePath(orgPath(orgId), "layout");
    revalidatePath("/organizer");
    return { ok: true, message: message || "Saved" };
  } catch (error) {
    if (error instanceof ConsoleError) return { error: error.message };
    console.error("[organizer] action failed", error);
    return { error: "Something went wrong. Please try again." };
  }
}

const collapseSpaces = (s: string) => s.replace(/\s+/g, " ");

const orgSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Organization name is required")
    .max(80)
    // One space between words, so "Geek  Room" and "Geek Room" are the same name.
    .transform(collapseSpaces),
  website: optionalUrl,
  description: optionalText(400),
  contactEmail: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
});
/** New organizations must say who they are; older ones without a description stay valid. */
const ORG_ABOUT_MIN = 20;
const newOrgSchema = orgSchema.extend({
  description: z
    .string({ error: "Tell participants what your organization is." })
    .trim()
    .min(ORG_ABOUT_MIN, `Describe your organization in at least ${ORG_ABOUT_MIN} characters.`)
    .max(400),
});

const MB = 1024 * 1024;
/** Logos stay small; with a 4 MB banner the whole form fits the 6 MB server-action limit. */
const LOGO_MAX = 1 * MB;
const BANNER_MAX = 4 * MB;

/** The uploaded file under `name`, or a message saying it's missing. */
function requiredImage(formData: FormData, name: string, message: string) {
  const file = formData.get(name);
  return file instanceof File && file.size > 0 ? { file } : { error: message };
}

const MAX_CREATE_INVITES = 10;
const emailField = z.string().email().max(254);

/** "a@x.com, b@y.com" or one per line → unique, valid, lower-cased addresses (not the creator). */
function parseInviteList(raw: unknown, self: string) {
  const list = typeof raw === "string" ? raw.split(/[\s,;]+/) : [];
  const emails = [...new Set(list.map((e) => e.trim().toLowerCase()).filter(Boolean))];
  const invalid = emails.find((e) => !emailField.safeParse(e).success);
  if (invalid) return { error: `"${invalid.slice(0, 60)}" isn't a valid email.` } as const;
  const others = emails.filter((e) => e !== self.toLowerCase());
  if (others.length > MAX_CREATE_INVITES) {
    return { error: `Invite up to ${MAX_CREATE_INVITES} people now; add more later.` } as const;
  }
  return { emails: others } as const;
}

/** Teammates invited while creating an organization start as admins or content+program members. */
const CREATE_INVITE_ROLES = {
  admin: { role: "admin", permissions: [] },
  member: { role: "member", permissions: ["content", "program"] },
} as const;

export async function createOrganizationAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await getSession();
  if (!session) return { error: "Please sign in again." };
  // Organizations can email people, so they need a confirmed owner and a creation cap.
  if (!session.user.emailVerified) {
    return { error: "Confirm your email address before creating an organization." };
  }
  const parsed = newOrgSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const invites = parseInviteList(formData.get("invites"), session.user.email);
  if ("error" in invites) return { error: invites.error };
  const inviteRole = formData.get("inviteRole") === "member" ? "member" : "admin";
  const logoUpload = requiredImage(formData, "logo", "Upload your organization's logo.");
  if ("error" in logoUpload) return { error: logoUpload.error };
  if (
    invites.emails.length &&
    !(await withinEmailLimit(session.user.id, 40, invites.emails.length))
  ) {
    return { error: "You've sent a lot of emails in the last hour. Invite your team a bit later." };
  }
  const day = 24 * 60 * 60 * 1000;
  if (
    !(await rateLimit(`org:create:${session.user.id}`, 5, day)).ok ||
    !(await rateLimit(`org:create:ip:${await requestIp()}`, 10, day)).ok
  ) {
    return { error: "You've created several organizations today. Try again tomorrow." };
  }
  // Check the name before storing anything, so a clash doesn't leave an orphaned logo.
  try {
    await assertOrgNameFree(parsed.data.name);
  } catch (error) {
    if (error instanceof ConsoleError) return { error: error.message };
    throw error;
  }
  // The id is chosen first so the logo lives in the organization's own folder.
  let orgId: string = crypto.randomUUID();
  let logo: string;
  try {
    logo = await storeImage(logoUpload.file, `organizations/${orgId}`, { maxBytes: LOGO_MAX });
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message };
    console.error("[organizer] logo upload failed");
    return { error: "Could not upload the logo. Please try again." };
  }
  try {
    orgId = (await createOrganization(session.user.id, { ...parsed.data, id: orgId, logo })).id;
  } catch (error) {
    if (error instanceof ConsoleError) return { error: error.message };
    console.error("[organizer] create org failed", error);
    return { error: "Could not create the organization. Please try again." };
  }
  // The organization exists either way; an invite that fails can be resent from Users & roles.
  let sent = 0;
  for (const email of invites.emails) {
    try {
      const result = await sendInvite({
        organizationId: orgId,
        organizationName: parsed.data.name,
        email,
        ...CREATE_INVITE_ROLES[inviteRole],
        permissions: [...CREATE_INVITE_ROLES[inviteRole].permissions],
        inviter: { id: session.user.id, name: session.user.name },
      });
      if (result.status === "invited" && result.queued) sent++;
    } catch {
      console.error("[organizer] create-time invite failed");
    }
  }
  revalidatePath("/organizer");
  redirect(orgPath(orgId, invites.emails.length ? `events/new?invited=${sent}` : "events/new"));
}

export async function updateOrganizationAction(_: FormState, formData: FormData) {
  const parsed = orgSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  return withOrg(formData, "admin", ({ org }) => updateOrganization(org.id, parsed.data));
}

export async function uploadOrgLogoAction(_: FormState, formData: FormData) {
  const file = formData.get("file");
  const clear = formData.get("clear") === "1";
  return withOrg(formData, "admin", async ({ org }) => {
    // Every organization has a logo; it can be replaced, not removed.
    if (clear) throw new ConsoleError("Upload a new logo to replace it.");
    if (!(file instanceof File) || !file.size) throw new ConsoleError("Choose an image to upload.");
    try {
      await setOrganizationLogo(org.id, await storeImage(file, `organizations/${org.id}`));
    } catch (error) {
      if (error instanceof UploadError) throw new ConsoleError(error.message);
      throw error;
    }
    return "Logo updated";
  });
}

const inviteSchema = z.object({ email: z.string().trim().email("Enter a valid email") });

export async function inviteMemberAction(_: FormState, formData: FormData) {
  const parsed = inviteSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { email } = parsed.data;
  return withOrg(formData, "admin", async ({ org, userId, userName }) => {
    if (!(await withinEmailLimit(userId))) {
      throw new ConsoleError("You've sent a lot of emails in the last hour. Try again later.");
    }
    const result = await sendInvite({
      organizationId: org.id,
      organizationName: org.name,
      email,
      // Everyone invited to an organization gets full admin access.
      role: "admin",
      permissions: ALL_PERMISSIONS,
      inviter: { id: userId, name: userName },
    });
    if (result.status === "already_member") {
      throw new ConsoleError(`${email} is already a member.`);
    }
    return result.queued
      ? `Invitation emailed to ${email}. They'll join once they accept.`
      : `Invitation saved for ${email}, but the email couldn't be queued. Try resending.`;
  });
}

const inviteIdSchema = z.object({ inviteId: z.string().trim().min(1).max(64) });

/** Sends a fresh link (the old one stops working) and restarts the expiry. */
export async function resendInviteAction(_: FormState, formData: FormData) {
  const parsed = inviteIdSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { error: "Missing invitation." };
  return withOrg(formData, "admin", async ({ org, userId, userName }) => {
    const invite = await getInvite(org.id, parsed.data.inviteId);
    if (!invite) throw new ConsoleError("That invitation no longer exists.");
    if (invite.status === "accepted") throw new ConsoleError(`${invite.email} has already joined.`);
    if (!(await withinEmailLimit(userId))) {
      throw new ConsoleError("You've sent a lot of emails in the last hour. Try again later.");
    }
    const result = await sendInvite({
      organizationId: org.id,
      organizationName: org.name,
      email: invite.email,
      role: "admin",
      permissions: ALL_PERMISSIONS,
      inviter: { id: userId, name: userName },
    });
    if (result.status === "already_member") {
      throw new ConsoleError(`${invite.email} has already joined.`);
    }
    return result.queued ? `New link emailed to ${invite.email}.` : "Couldn't queue the email.";
  });
}

/** The invited person accepting or declining, from the invite page or the console. */
export async function respondInviteAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = inviteIdSchema
    .extend({ answer: z.enum(["accept", "decline"]) })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { error: "Something's missing. Refresh and try again." };
  const session = await getSession();
  if (!session) return { error: "Please sign in again." };
  const { inviteId, answer } = parsed.data;
  let organizationId: string;
  try {
    ({ organizationId } = await respondToInvite(inviteId, session.user, answer === "accept"));
  } catch (error) {
    if (error instanceof InviteError) return { error: error.message };
    console.error("[organizer] invite response failed");
    return { error: "Something went wrong. Please try again." };
  }
  revalidatePath("/organizer");
  if (answer === "accept") redirect(orgPath(organizationId));
  return { ok: true, message: "Invitation declined." };
}

const memberAccessSchema = z.object({
  userId: z.string().min(1),
  role: roleSchema,
  permissions: permissionsField,
});

export async function setMemberAccessAction(_: FormState, formData: FormData) {
  const parsed = memberAccessSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { error: "Invalid role or responsibilities." };
  const { userId, role, permissions } = parsed.data;
  return withOrg(formData, "admin", async ({ org, userId: actor }) => {
    if (userId === actor) throw new ConsoleError("You can't change your own access.");
    await setMemberAccess(org.id, userId, role, permissions);
    return "Access updated";
  });
}

export async function removeMemberAction(_: FormState, formData: FormData) {
  const userId = z.string().min(1).safeParse(formData.get("userId"));
  if (!userId.success) return { error: "Unknown member." };
  return withOrg(formData, "admin", async ({ org, userId: actor }) => {
    if (userId.data === actor) {
      throw new ConsoleError("Use “Leave organization” in Settings to remove yourself.");
    }
    await removeMember(org.id, userId.data);
    return "Member removed";
  });
}

export async function revokeInviteAction(_: FormState, formData: FormData) {
  const inviteId = z.string().min(1).max(64).safeParse(formData.get("inviteId"));
  if (!inviteId.success) return { error: "Unknown invitation." };
  return withOrg(formData, "admin", async ({ org, role }) => {
    await revokeInvite(org.id, inviteId.data, role);
    return "Invitation revoked. Its link no longer works.";
  });
}

const pauseSchema = z.object({
  userId: z.string().min(1).max(64),
  paused: z.enum(["1", "0"]),
});

/** Pause (no access, keeps role) or resume a member. */
export async function setMemberPausedAction(_: FormState, formData: FormData) {
  const parsed = pauseSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { error: "Unknown member." };
  const paused = parsed.data.paused === "1";
  return withOrg(formData, "admin", async ({ org, userId: actor }) => {
    await setMemberPaused(org.id, parsed.data.userId, paused, { id: actor });
    return paused ? "Member paused. They have no access until resumed." : "Member resumed.";
  });
}

export async function leaveOrganizationAction(_: FormState, formData: FormData) {
  const result = await withOrg(formData, "member", async ({ org, userId }) => {
    await removeMember(org.id, userId);
  });
  if (result.error) return result;
  redirect("/organizer");
}

export async function deleteOrganizationAction(_: FormState, formData: FormData) {
  const confirmName = String(formData.get("confirmName") ?? "").trim();
  const result = await withOrg(formData, "owner", async ({ org }) => {
    if (confirmName !== org.name) {
      throw new ConsoleError("Type the organization's exact name to confirm.");
    }
    await deleteOrganization(org.id);
  });
  if (result.error) return result;
  redirect("/organizer");
}

const localDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Pick a date and time")
  .transform(fromLocalInput);

/** Every field in the new-event form is required; each gets a plain message. */
const plannedPrizesSchema = z
  .array(
    z.discriminatedUnion("kind", [
      z.object({
        kind: z.literal("cash"),
        title: z.string().trim().min(2).max(100),
        amount: z.number().int().positive().max(PRIZE_POOL_MAX),
      }),
      z.object({
        kind: z.literal("custom"),
        title: z.string().trim().min(2).max(100),
        value: z.string().trim().min(1).max(60),
        icon: z.enum(CUSTOM_PRIZE_VALUES),
      }),
    ]),
  )
  .max(MAX_PRIZES);

function readPrizePlan(raw: string | undefined): PlannedPrize[] | null {
  if (!raw) return null;
  try {
    const parsed = plannedPrizesSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const hackathonSchema = z
  .object({
    title: z.string().trim().min(3, "Give the hackathon a name").max(100),
    tagline: z
      .string({ message: "Add a tagline." })
      .trim()
      .min(3, "Add a tagline.")
      .max(140, "Keep the tagline under 140 characters."),
    // A hackathon type (classic, global…) or a meetup, workshop or session.
    category: z.enum(CREATABLE_CATEGORIES, {
      message: "Choose the format, and the type for a hackathon.",
    }),
    startDate: localDate,
    endDate: localDate,
    registrationDeadline: localDate,
    participation: z.enum(["individual", "team"]).optional(),
    teamMin: z.coerce.number().int().min(1).max(10).optional(),
    teamMax: z.coerce.number().int().min(1).max(10).optional(),
    capacity: z
      .string()
      .optional()
      .transform((v) => (v ? Number(v) : undefined)),
    unlimitedSeats: z
      .literal("on")
      .optional()
      .transform((v) => v === "on"),
    approval: z.enum(["auto", "review"], { message: "Choose how registrations are accepted." }),
    // Whole units; 0 means no cash prize. Hackathons must set it (checked below).
    prizeAmount: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? Number(v) : undefined)),
    prizeCurrency: z.enum(PRIZE_CURRENCY_VALUES).optional(),
    // The prize builder's plan, as JSON; null when it can't be read.
    prizes: z.string().max(20_000).optional().transform(readPrizePlan),
    contactEmail: z
      .string({ message: "Add a support email." })
      .trim()
      .email("Enter a valid support email"),
  })
  .superRefine((d, ctx) => {
    // Hackathons ask who takes part and what's at stake; meetups and the like don't.
    if (isHackathonType(d.category)) {
      if (!d.participation) {
        ctx.addIssue({
          code: "custom",
          path: ["participation"],
          message: "Choose who takes part.",
        });
      }
      const amount = d.prizeAmount;
      if (
        amount === undefined ||
        !Number.isSafeInteger(amount) ||
        amount < 0 ||
        amount > PRIZE_POOL_MAX
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["prizeAmount"],
          message: "Enter the prize pool as a whole number, or 0 if there's no cash prize.",
        });
      }
      if (!d.prizeCurrency) {
        ctx.addIssue({
          code: "custom",
          path: ["prizeCurrency"],
          message: "Choose the prize pool's currency.",
        });
      }
      const problem = d.prizes
        ? prizePlanProblem(amount ?? 0, d.prizes)
        : "Add the prizes: how the cash is shared, or a custom prize.";
      if (problem) ctx.addIssue({ code: "custom", path: ["prizes"], message: problem });
    }
    if (d.participation === "team" && (d.teamMin === undefined || d.teamMax === undefined)) {
      ctx.addIssue({ code: "custom", path: ["teamMin"], message: "Set the team size." });
    }
    const seats = d.capacity;
    if (
      !d.unlimitedSeats &&
      (seats === undefined || !Number.isInteger(seats) || seats < 1 || seats > 1_000_000)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["capacity"],
        message: "Set a seat limit, or tick “No seat limit”.",
      });
    }
  })
  .transform(
    ({
      unlimitedSeats,
      approval,
      capacity,
      teamMin,
      teamMax,
      prizeAmount,
      prizeCurrency,
      prizes,
      ...d
    }) => ({
      ...d,
      // Meetups, workshops and sessions are attended individually.
      participation: isHackathonType(d.category) ? d.participation! : ("individual" as const),
      prizePool:
        isHackathonType(d.category) && prizeCurrency
          ? { amount: prizeAmount!, currency: prizeCurrency, prizes: prizes ?? [] }
          : undefined,
      teamMin: teamMin ?? 1,
      teamMax: teamMax ?? 1,
      capacity: unlimitedSeats ? undefined : capacity,
      requireApproval: approval === "review",
    }),
  );

export async function createHackathonAction(_: FormState, formData: FormData): Promise<FormState> {
  const fields = formToObject(formData);
  const parsed = hackathonSchema.safeParse(fields);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const where = newEventLocationSchema.safeParse(fields);
  if (!where.success) return { error: where.error.issues[0]?.message };
  const audience = audienceSchema.safeParse(fields);
  if (!audience.success) return { error: audience.error.issues[0]?.message };
  const logoUpload = requiredImage(formData, "logo", "Upload the event logo.");
  if ("error" in logoUpload) return { error: logoUpload.error };
  const bannerUpload = requiredImage(formData, "banner", "Upload the event banner.");
  if ("error" in bannerUpload) return { error: bannerUpload.error };
  let target = "";
  const result = await withOrg(formData, "admin", async ({ org, userId }) => {
    // Only after the organization access check: nobody else can put files in storage.
    const id = crypto.randomUUID();
    let logo: string;
    let banner: string;
    try {
      logo = await storeImage(logoUpload.file, `hackathons/${id}`, { maxBytes: LOGO_MAX });
      banner = await storeImage(bannerUpload.file, `hackathons/${id}`, { maxBytes: BANNER_MAX });
    } catch (error) {
      if (error instanceof UploadError) throw new ConsoleError(error.message);
      throw error;
    }
    const h = await createHackathon(org.id, userId, {
      ...parsed.data,
      ...where.data,
      ...audience.data,
      capacity: parsed.data.capacity || undefined,
      id,
      logo,
      banner,
    });
    target = `${consolePath(org.id, h.id)}?created=1`;
  });
  if (result.error) return result;
  redirect(target);
}
