import "server-only";

import { and, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db } from "@/db";
import {
  hackathon,
  hackathonCollaborator,
  hackathonPerson,
  organization,
  organizationInvite,
  organizationMember,
  phase,
  prize,
  registration,
  registrationQuestion,
  resource,
  sponsor,
  submission,
  submissionQuestion,
  team,
  track,
  user,
} from "@/db/schema";
import type { ProgramCategory } from "@/types/program";
import type { Permission } from "@/lib/permissions";
import { slugify } from "@/lib/utils";
import type { OrgRole } from "@/server/access";

import { IDEA_TYPES } from "@/lib/location";
import {
  formatPrizePool,
  prizePlanProblem,
  type PlannedPrize,
  type PrizeCurrency,
} from "@/lib/prize-pool";
import { ConsoleError } from "./action";

async function uniqueSlug(table: typeof organization | typeof hackathon, base: string) {
  const root = slugify(base) || "untitled";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`;
    const taken = await db
      .select({ id: table.id })
      .from(table)
      .where(eq(table.slug, candidate))
      .limit(1);
    if (!taken.length) return candidate;
  }
  return `${root}-${crypto.randomUUID().slice(0, 6)}`;
}

/** Postgres unique violation on the organization name index (a race past the check below). */
function isNameClash(error: unknown) {
  const e = error as {
    code?: string;
    constraint_name?: string;
    cause?: { code?: string; constraint_name?: string };
  };
  const c = e?.cause ?? e;
  return c?.code === "23505" && c?.constraint_name === "organization_name_unique";
}

/** Throws when another organization already uses this name (case and spaces ignored). */
export async function assertOrgNameFree(name: string, exceptId?: string) {
  const [taken] = await db
    .select({ id: organization.id })
    .from(organization)
    .where(
      and(
        sql`lower(btrim(${organization.name})) = lower(btrim(${name}))`,
        exceptId ? sql`${organization.id} <> ${exceptId}` : undefined,
      ),
    )
    .limit(1);
  if (taken)
    throw new ConsoleError(
      `An organization called “${name.trim()}” already exists. Pick another name.`,
    );
}

export async function createOrganization(
  userId: string,
  input: {
    name: string;
    website?: string;
    description?: string;
    contactEmail?: string;
    /** Pre-generated so the logo can be stored under the organization's folder first. */
    id?: string;
    logo?: string;
  },
) {
  await assertOrgNameFree(input.name);
  const slug = await uniqueSlug(organization, input.name);
  return db
    .transaction(async (tx) => {
      const [org] = await tx
        .insert(organization)
        .values({
          ...(input.id ? { id: input.id } : {}),
          logo: input.logo ?? null,
          slug,
          name: input.name,
          website: input.website || null,
          description: input.description || null,
          contactEmail: input.contactEmail || null,
        })
        .returning();
      await tx
        .insert(organizationMember)
        .values({ organizationId: org!.id, userId, role: "owner" });
      return org!;
    })
    .catch((error: unknown) => {
      if (isNameClash(error))
        throw new ConsoleError(
          `An organization called “${input.name.trim()}” already exists. Pick another name.`,
        );
      throw error;
    });
}

export async function updateOrganization(
  organizationId: string,
  input: {
    name: string;
    website?: string;
    description?: string;
    contactEmail?: string;
  },
) {
  await assertOrgNameFree(input.name, organizationId);
  const description = input.description || null;
  const [row] = await db
    .update(organization)
    .set({
      name: input.name,
      website: input.website || null,
      description,
      contactEmail: input.contactEmail || null,
    })
    // A description, once given, can be changed but not removed. Older organizations that
    // never had one can still save the rest of their profile.
    .where(
      description
        ? eq(organization.id, organizationId)
        : and(eq(organization.id, organizationId), isNull(organization.description)),
    )
    .returning({ id: organization.id })
    .catch((error: unknown) => {
      if (isNameClash(error))
        throw new ConsoleError(
          `An organization called “${input.name.trim()}” already exists. Pick another name.`,
        );
      throw error;
    });
  if (!row) throw new ConsoleError("Add a short description of your organization.");
}

export async function setOrganizationLogo(organizationId: string, logo: string | null) {
  await db.update(organization).set({ logo }).where(eq(organization.id, organizationId));
}

/** Hackathons in an organization's bucket, newest first, with registration counts. */
export async function listOrgHackathons(organizationId: string) {
  const rows = await db.query.hackathon.findMany({
    where: eq(hackathon.organizationId, organizationId),
    orderBy: [desc(hackathon.startDate)],
  });
  if (!rows.length) return [];
  const counts = await db
    .select({ id: registration.hackathonId, value: count() })
    .from(registration)
    .where(
      and(
        inArray(
          registration.hackathonId,
          rows.map((r) => r.id),
        ),
        eq(registration.status, "registered"),
      ),
    )
    .groupBy(registration.hackathonId);
  const byId = new Map(counts.map((c) => [c.id, c.value]));
  return rows.map((r) => ({ ...r, registrations: byId.get(r.id) ?? 0 }));
}

export async function listMembers(organizationId: string) {
  const adder = alias(user, "adder");
  const inviter = alias(user, "inviter");
  const [members, invites] = await Promise.all([
    db
      .select({
        userId: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        role: organizationMember.role,
        permissions: organizationMember.permissions,
        joinedAt: organizationMember.createdAt,
        pausedAt: organizationMember.pausedAt,
        addedByName: adder.name,
      })
      .from(organizationMember)
      .innerJoin(user, eq(user.id, organizationMember.userId))
      .leftJoin(adder, eq(adder.id, organizationMember.addedBy))
      .where(eq(organizationMember.organizationId, organizationId))
      .orderBy(organizationMember.createdAt),
    // Never select the token hash: it has no business leaving the server.
    db
      .select({
        id: organizationInvite.id,
        email: organizationInvite.email,
        role: organizationInvite.role,
        permissions: organizationInvite.permissions,
        status: organizationInvite.status,
        expiresAt: organizationInvite.expiresAt,
        autoAccept: organizationInvite.autoAccept,
        lastSentAt: organizationInvite.lastSentAt,
        respondedAt: organizationInvite.respondedAt,
        createdAt: organizationInvite.createdAt,
        invitedByName: inviter.name,
      })
      .from(organizationInvite)
      .leftJoin(inviter, eq(inviter.id, organizationInvite.invitedBy))
      .where(eq(organizationInvite.organizationId, organizationId))
      .orderBy(desc(organizationInvite.createdAt))
      .limit(200),
  ]);
  return { members, invites };
}

/** Changes a member's role and responsibilities. Only owners can grant or revoke owner. */
/** The organization's owner can't be removed, paused or have their access changed. */
const OWNER_LOCKED = "The organization owner can't be removed, paused or changed.";

export async function setMemberAccess(
  organizationId: string,
  userId: string,
  role: OrgRole,
  permissions: Permission[],
) {
  await db.transaction(async (tx) => {
    // Serialize membership changes per organization.
    await tx
      .select({ id: organization.id })
      .from(organization)
      .where(eq(organization.id, organizationId))
      .for("update");
    const current = await tx.query.organizationMember.findFirst({
      where: and(
        eq(organizationMember.organizationId, organizationId),
        eq(organizationMember.userId, userId),
      ),
    });
    if (!current) throw new ConsoleError("That person isn't a member.");
    // The owner is untouchable, and nobody is made an owner from here.
    if (current.role === "owner") throw new ConsoleError(OWNER_LOCKED);
    if (role === "owner") throw new ConsoleError("Ownership can't be given from here.");
    await tx
      .update(organizationMember)
      .set({ role, permissions })
      .where(
        and(
          eq(organizationMember.organizationId, organizationId),
          eq(organizationMember.userId, userId),
        ),
      );
  });
}

export async function removeMember(organizationId: string, userId: string) {
  await db.transaction(async (tx) => {
    // Use the same row lock as setMemberAccess, not a cross-organization lock.
    await tx
      .select({ id: organization.id })
      .from(organization)
      .where(eq(organization.id, organizationId))
      .for("update");
    const current = await tx.query.organizationMember.findFirst({
      where: and(
        eq(organizationMember.organizationId, organizationId),
        eq(organizationMember.userId, userId),
      ),
    });
    if (!current) return;
    if (current.role === "owner") throw new ConsoleError(OWNER_LOCKED);
    await tx
      .delete(organizationMember)
      .where(
        and(
          eq(organizationMember.organizationId, organizationId),
          eq(organizationMember.userId, userId),
        ),
      );
  });
}

/**
 * Pauses or resumes a member. A paused member keeps their place, role and responsibilities but
 * has no access to the organization until resumed.
 */
export async function setMemberPaused(
  organizationId: string,
  userId: string,
  paused: boolean,
  actor: { id: string },
) {
  if (userId === actor.id) throw new ConsoleError("You can't pause yourself.");
  await db.transaction(async (tx) => {
    // Same per-organization lock as the other membership changes.
    await tx
      .select({ id: organization.id })
      .from(organization)
      .where(eq(organization.id, organizationId))
      .for("update");
    const current = await tx.query.organizationMember.findFirst({
      where: and(
        eq(organizationMember.organizationId, organizationId),
        eq(organizationMember.userId, userId),
      ),
    });
    if (!current) throw new ConsoleError("That person isn't a member.");
    if (current.role === "owner") throw new ConsoleError(OWNER_LOCKED);
    if (paused && current.pausedAt) return;
    if (!paused && !current.pausedAt) return;
    await tx
      .update(organizationMember)
      .set(
        paused ? { pausedAt: new Date(), pausedBy: actor.id } : { pausedAt: null, pausedBy: null },
      )
      .where(
        and(
          eq(organizationMember.organizationId, organizationId),
          eq(organizationMember.userId, userId),
        ),
      );
  });
}

/** The invite's current state, role and responsibilities, to send it again. */
export async function getInvite(organizationId: string, inviteId: string) {
  return db.query.organizationInvite.findFirst({
    where: and(
      eq(organizationInvite.id, inviteId),
      eq(organizationInvite.organizationId, organizationId),
    ),
    columns: { email: true, role: true, permissions: true, status: true },
  });
}

/** Revokes a pending invitation: its link stops working at once. Kept in the history. */
export async function revokeInvite(organizationId: string, inviteId: string, actorRole: OrgRole) {
  const invite = await getInvite(organizationId, inviteId);
  if (!invite) throw new ConsoleError("That invitation no longer exists.");
  if (invite.role === "owner" && actorRole !== "owner") {
    throw new ConsoleError("Only owners can revoke an owner invitation.");
  }
  const [row] = await db
    .update(organizationInvite)
    .set({ status: "revoked", respondedAt: new Date(), tokenHash: null })
    .where(
      and(
        eq(organizationInvite.id, inviteId),
        eq(organizationInvite.organizationId, organizationId),
        eq(organizationInvite.status, "pending"),
      ),
    )
    .returning({ id: organizationInvite.id });
  if (!row) throw new ConsoleError("Only pending invitations can be revoked.");
}

/** Deletes an organization that has no hackathons left. */
export async function deleteOrganization(organizationId: string) {
  const [row] = await db
    .select({ value: count() })
    .from(hackathon)
    .where(eq(hackathon.organizationId, organizationId));
  if (row?.value) {
    throw new ConsoleError("Delete or move this organization's hackathons first.");
  }
  await db.delete(organization).where(eq(organization.id, organizationId));
}

/** People given access to single hackathons of this organization. */
export async function listOrgCollaborators(organizationId: string) {
  return db
    .select({
      id: hackathonCollaborator.id,
      email: hackathonCollaborator.email,
      joined: sql<boolean>`${hackathonCollaborator.userId} is not null`,
      permissions: hackathonCollaborator.permissions,
      hackathonId: hackathon.id,
      hackathonTitle: hackathon.title,
    })
    .from(hackathonCollaborator)
    .innerJoin(hackathon, eq(hackathon.id, hackathonCollaborator.hackathonId))
    .where(eq(hackathon.organizationId, organizationId))
    .orderBy(hackathon.title, hackathonCollaborator.email);
}

/** Organization-wide totals for the overview page. */
export async function getOrgStats(organizationId: string) {
  const inOrg = eq(hackathon.organizationId, organizationId);
  const [byStatus, [regs], [teams], [subs], [members]] = await Promise.all([
    db
      .select({
        status: hackathon.status,
        ended: sql<boolean>`${hackathon.endDate} < now()`,
        value: count(),
        views: sql<number>`coalesce(sum(${hackathon.views}), 0)::int`,
      })
      .from(hackathon)
      .where(inOrg)
      .groupBy(hackathon.status, sql`${hackathon.endDate} < now()`),
    db
      .select({ value: count() })
      .from(registration)
      .innerJoin(hackathon, eq(hackathon.id, registration.hackathonId))
      .where(and(inOrg, eq(registration.status, "registered"))),
    db
      .select({ value: count() })
      .from(team)
      .innerJoin(hackathon, eq(hackathon.id, team.hackathonId))
      .where(inOrg),
    db
      .select({ value: count() })
      .from(submission)
      .innerJoin(hackathon, eq(hackathon.id, submission.hackathonId))
      .where(inOrg),
    db
      .select({ value: count() })
      .from(organizationMember)
      .where(eq(organizationMember.organizationId, organizationId)),
  ]);
  const sum = (match: (r: (typeof byStatus)[number]) => boolean) =>
    byStatus.filter(match).reduce((n, r) => n + r.value, 0);
  return {
    hackathons: sum(() => true),
    live: sum((r) => r.status === "published" && !r.ended),
    past: sum((r) => r.status === "published" && r.ended),
    drafts: sum((r) => r.status === "draft"),
    views: byStatus.reduce((n, r) => n + Number(r.views), 0),
    participants: regs?.value ?? 0,
    teams: teams?.value ?? 0,
    submissions: subs?.value ?? 0,
    members: members?.value ?? 0,
  };
}

export type NewHackathonInput = {
  title: string;
  tagline?: string;
  category: ProgramCategory;
  mode: "online" | "offline" | "hybrid";
  city: string;
  venue?: string;
  country?: string | null;
  region?: string | null;
  cityName?: string | null;
  onlinePlatform?: string | null;
  audience?: "global" | "country";
  audienceCountry?: string | null;
  startDate: Date;
  endDate: Date;
  registrationDeadline: Date;
  participation: "individual" | "team";
  teamMin: number;
  teamMax: number;
  capacity?: number;
  requireApproval: boolean;
  /** The pool and its prizes in display order (cash prizes add up to the pool). */
  prizePool?: { amount: number; currency: PrizeCurrency; prizes?: PlannedPrize[] };
  contactEmail?: string;
  /** Pre-generated so the images can be stored under the event's folder first. */
  id?: string;
  banner?: string;
  logo?: string;
};

/**
 * Creates a draft event with registration and a format-appropriate agenda.
 * Competition formats also receive a submission round with standard questions.
 */
export async function createHackathon(
  organizationId: string,
  createdBy: string,
  input: NewHackathonInput,
) {
  if (input.endDate <= input.startDate)
    throw new ConsoleError("The end date must be after the start date.");
  if (input.registrationDeadline > input.endDate || input.registrationDeadline < input.startDate) {
    throw new ConsoleError("Registrations must close between the start and the end.");
  }
  // A new event can't already be over, or already closed to registrations.
  const now = Date.now();
  if (input.endDate.getTime() <= now) throw new ConsoleError("The end can't be in the past.");
  if (input.registrationDeadline.getTime() <= now)
    throw new ConsoleError("Registrations can't close in the past.");
  if (input.prizePool?.prizes) {
    const problem = prizePlanProblem(input.prizePool.amount, input.prizePool.prizes);
    if (problem) throw new ConsoleError(problem);
  }
  if (input.participation === "team" && input.teamMin > input.teamMax) {
    throw new ConsoleError("Minimum team size can't be larger than the maximum.");
  }
  const slug = await uniqueSlug(hackathon, input.title);

  return db.transaction(async (tx) => {
    const [h] = await tx
      .insert(hackathon)
      .values({
        ...(input.id ? { id: input.id } : {}),
        ...(input.banner ? { banner: input.banner } : {}),
        logo: input.logo ?? null,
        organizationId,
        createdBy,
        slug,
        title: input.title,
        tagline: input.tagline ?? "",
        categories: [input.category],
        mode: input.mode,
        city: input.city as never,
        venue: input.venue || (input.mode === "online" ? "Online" : ""),
        country: input.country ?? null,
        region: input.region ?? null,
        cityName: input.cityName ?? null,
        onlinePlatform: input.onlinePlatform ?? null,
        audience: input.audience ?? "global",
        audienceCountry: input.audience === "country" ? (input.audienceCountry ?? null) : null,
        startDate: input.startDate,
        endDate: input.endDate,
        registrationDeadline: input.registrationDeadline,
        participation: input.participation,
        teamMin: input.participation === "team" ? input.teamMin : 1,
        teamMax: input.participation === "team" ? input.teamMax : 1,
        capacity: input.capacity || null,
        requireApproval: input.requireApproval,
        prizePool: input.prizePool
          ? formatPrizePool(input.prizePool.amount, input.prizePool.currency)
          : null,
        prizePoolAmount: input.prizePool?.amount ?? null,
        prizePoolCurrency: input.prizePool?.currency ?? null,
        contactEmail: input.contactEmail || null,
        content: { overview: [], highlights: [] },
      })
      .returning();

    const pool = input.prizePool;
    if (pool?.prizes?.length) {
      await tx.insert(prize).values(
        pool.prizes.map((p, position) =>
          p.kind === "cash"
            ? {
                hackathonId: h!.id,
                title: p.title,
                value: formatPrizePool(p.amount, pool.currency)!,
                icon: "cash" as const,
                position,
              }
            : { hackathonId: h!.id, title: p.title, value: p.value, icon: p.icon, position },
        ),
      );
    }

    await tx.insert(phase).values({
      hackathonId: h!.id,
      title: "Registration",
      description:
        input.participation === "team"
          ? "Register on the platform and get your team together."
          : "Register on the platform to attend the event.",
      startsAt: new Date(),
      endsAt: input.registrationDeadline,
      mode: "online",
      position: 0,
    });
    if (["meetup", "workshop", "session"].includes(input.category)) {
      await tx.insert(phase).values({
        hackathonId: h!.id,
        title:
          input.category === "workshop"
            ? "Workshop"
            : input.category === "session"
              ? "Session"
              : "Meetup",
        description: "Join the event and take part in the scheduled activities.",
        startsAt: input.startDate,
        endsAt: input.endDate,
        mode: input.mode,
        acceptsSubmissions: false,
        position: 1,
      });
    } else {
      const [round] = await tx
        .insert(phase)
        .values({
          hackathonId: h!.id,
          title: "Final submission",
          description: IDEA_TYPES.includes(input.category)
            ? "Submit your idea with a pitch deck or document."
            : "Submit your project with a repository and a short demo.",
          startsAt: input.startDate,
          endsAt: input.endDate,
          mode: input.mode,
          acceptsSubmissions: true,
          position: 1,
        })
        .returning({ id: phase.id });
      // Idea formats are judged on the pitch, not on code.
      const ideas = IDEA_TYPES.includes(input.category);
      await tx.insert(submissionQuestion).values(
        ideas
          ? [
              {
                phaseId: round!.id,
                label: "Pitch deck or idea document URL",
                type: "url",
                required: true,
                position: 0,
              },
              {
                phaseId: round!.id,
                label: "Pitch video URL",
                type: "url",
                required: false,
                position: 1,
              },
              {
                phaseId: round!.id,
                label: "Describe the problem and your idea",
                type: "textarea",
                required: true,
                position: 2,
              },
            ]
          : [
              {
                phaseId: round!.id,
                label: "Repository URL",
                type: "url",
                required: true,
                position: 0,
              },
              {
                phaseId: round!.id,
                label: "Demo video URL",
                type: "url",
                required: false,
                position: 1,
              },
              {
                phaseId: round!.id,
                label: "Describe your project",
                type: "textarea",
                required: true,
                position: 2,
              },
            ],
      );
    }
    return h!;
  });
}

/**
 * Copies a hackathon's setup (page, timeline, forms, tracks, prizes, sponsors,
 * resources and people) into a new draft. Registrations, teams and submissions stay behind.
 */
export async function duplicateHackathon(hackathonId: string, createdBy: string) {
  const src = await db.query.hackathon.findFirst({
    where: eq(hackathon.id, hackathonId),
    with: {
      phases: { with: { questions: true } },
      tracks: true,
      prizes: true,
      sponsors: true,
      registrationQuestions: true,
    },
  });
  if (!src) throw new ConsoleError("Hackathon not found.");
  const [resources, people] = await Promise.all([
    db.query.resource.findMany({ where: eq(resource.hackathonId, hackathonId) }),
    db.query.hackathonPerson.findMany({ where: eq(hackathonPerson.hackathonId, hackathonId) }),
  ]);
  const title = `${src.title} (copy)`.slice(0, 100);
  const slug = await uniqueSlug(hackathon, `${src.slug}-copy`);
  const strip = <T extends { id: string; hackathonId?: string }>({
    id: _id,
    hackathonId: _h,
    ...rest
  }: T) => rest;

  return db.transaction(async (tx) => {
    const {
      id: _id,
      slug: _slug,
      title: _title,
      views: _views,
      publishedAt: _published,
      resultsPublishedAt: _results,
      createdAt: _created,
      updatedAt: _updated,
      phases,
      tracks,
      prizes,
      sponsors,
      registrationQuestions,
      ...fields
    } = src;
    const [copy] = await tx
      .insert(hackathon)
      .values({
        ...fields,
        slug,
        title,
        status: "draft",
        // A copy is a new event: it never inherits the original's platform approval.
        review: "not_submitted",
        reviewRequest: null,
        reviewNote: null,
        reviewSubmittedAt: null,
        reviewSubmittedBy: null,
        reviewedAt: null,
        reviewedBy: null,
        featured: false,
        registrationsPaused: false,
        participantsBaseline: null,
        createdBy,
      })
      .returning();
    const hid = copy!.id;

    for (const p of phases) {
      const { questions, createdAt: _c, updatedAt: _u, ...phaseFields } = p;
      const [np] = await tx
        .insert(phase)
        .values({ ...strip(phaseFields), hackathonId: hid })
        .returning({ id: phase.id });
      if (questions.length) {
        await tx
          .insert(submissionQuestion)
          .values(questions.map(({ id: _q, phaseId: _p, ...q }) => ({ ...q, phaseId: np!.id })));
      }
    }
    const copyAll = async <T extends { id: string; hackathonId: string }>(
      table: Parameters<typeof tx.insert>[0],
      rows: T[],
    ) => {
      if (rows.length)
        await tx
          .insert(table)
          .values(rows.map((r) => ({ ...strip(r), hackathonId: hid })) as never);
    };
    await copyAll(track, tracks);
    await copyAll(prize, prizes);
    await copyAll(sponsor, sponsors);
    await copyAll(registrationQuestion, registrationQuestions);
    await copyAll(resource, resources);
    await copyAll(
      hackathonPerson,
      people.map(({ createdAt: _c, ...p }) => p),
    );
    return copy!;
  });
}

export type OrgSummary = {
  description: string | null;
  events: number;
  live: number;
  drafts: number;
  inReview: number;
  registrations: number;
};

/**
 * Per-organization numbers for the organizer home, in two grouped queries however many
 * organizations the person belongs to.
 */
export async function getOrgSummaries(organizationIds: string[]) {
  const out = new Map<string, OrgSummary>();
  if (!organizationIds.length) return out;
  const [events, regs, orgs] = await Promise.all([
    db
      .select({
        id: hackathon.organizationId,
        events: count(),
        live: sql<number>`count(*) filter (where ${hackathon.status} = 'published' and ${hackathon.endDate} >= now())`.mapWith(
          Number,
        ),
        drafts: sql<number>`count(*) filter (where ${hackathon.status} = 'draft')`.mapWith(Number),
        inReview: sql<number>`count(*) filter (where ${hackathon.review} = 'pending')`.mapWith(
          Number,
        ),
      })
      .from(hackathon)
      .where(inArray(hackathon.organizationId, organizationIds))
      .groupBy(hackathon.organizationId),
    db
      .select({ id: hackathon.organizationId, value: count() })
      .from(registration)
      .innerJoin(hackathon, eq(hackathon.id, registration.hackathonId))
      .where(
        and(
          inArray(hackathon.organizationId, organizationIds),
          eq(registration.status, "registered"),
        ),
      )
      .groupBy(hackathon.organizationId),
    db
      .select({ id: organization.id, description: organization.description })
      .from(organization)
      .where(inArray(organization.id, organizationIds)),
  ]);
  for (const o of orgs) {
    out.set(o.id, {
      description: o.description,
      events: 0,
      live: 0,
      drafts: 0,
      inReview: 0,
      registrations: 0,
    });
  }
  for (const e of events) {
    const s = out.get(e.id);
    if (!s) continue;
    s.events = e.events;
    s.live = e.live;
    s.drafts = e.drafts;
    s.inReview = e.inReview;
  }
  for (const r of regs) {
    const s = out.get(r.id);
    if (s) s.registrations = r.value;
  }
  return out;
}
