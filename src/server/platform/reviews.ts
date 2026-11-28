import "server-only";

import { and, asc, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { PgUpdateSetSource } from "drizzle-orm/pg-core";

import { siteConfig } from "@/config/site";
import { db } from "@/db";
import { hackathon, organization, organizationMember, platformAdmin, user } from "@/db/schema";
import type { ReviewRequest } from "@/db/schema";
import { superAdminEmails } from "@/lib/admin-emails";
import { tryEnqueueEmail } from "@/lib/server/email-outbox";
import { withinEmailLimit } from "@/lib/server/rate-limit";
import { consolePath } from "@/lib/routes";
import { getReadiness } from "@/server/console/readiness";

import { audit } from "./audit";
import { PlatformError } from "./errors";

export type ReviewState = (typeof hackathon.$inferSelect)["review"];
type Actor = { id: string; email: string };
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export { AUDIENCE_LABEL, AUDIENCES } from "./review-copy";

/** Which review states a host may (re)submit from. Rejected events stay down unless an admin reopens them. */
const SUBMITTABLE: ReviewState[] = ["not_submitted", "changes_requested"];

async function assertReady(hackathonId: string) {
  const missing = (await getReadiness(hackathonId)).filter((i) => i.required && !i.done);
  if (missing.length) {
    throw new PlatformError(
      `Before review: ${missing.map((m) => m.label.toLowerCase()).join(", ")}.`,
    );
  }
}

/**
 * Moves one event between review states only if it is still in an expected state, so two admins
 * (or an admin and the host) acting at once can't both win.
 */
async function transition(
  tx: Tx,
  hackathonId: string,
  from: ReviewState[],
  set: PgUpdateSetSource<typeof hackathon>,
) {
  const [row] = await tx
    .update(hackathon)
    .set(set)
    .where(and(eq(hackathon.id, hackathonId), inArray(hackathon.review, from)))
    .returning({ id: hackathon.id, slug: hackathon.slug, title: hackathon.title });
  if (!row) throw new PlatformError("This event changed in the meantime. Refresh and try again.");
  return row;
}

/** Every verified platform admin address: super admins plus those added in-app. */
async function adminRecipients() {
  const listed = await db.select({ email: platformAdmin.email }).from(platformAdmin);
  return [...new Set([...superAdminEmails(), ...listed.map((r) => r.email)])];
}

/** Who hears about a decision: the person who submitted, else the organization's owners. */
async function hostRecipients(h: { reviewSubmittedBy: string | null; organizationId: string }) {
  if (h.reviewSubmittedBy) {
    const submitter = await db.query.user.findFirst({
      where: eq(user.id, h.reviewSubmittedBy),
      columns: { email: true, emailVerified: true },
    });
    if (submitter?.emailVerified) return [submitter.email];
  }
  const owners = await db
    .select({ email: user.email })
    .from(organizationMember)
    .innerJoin(user, eq(user.id, organizationMember.userId))
    .where(
      and(
        eq(organizationMember.organizationId, h.organizationId),
        eq(organizationMember.role, "owner"),
        isNull(organizationMember.pausedAt),
        eq(user.emailVerified, true),
      ),
    );
  return owners.map((o) => o.email);
}

// ---------------------------------------------------------------------------------------------
// Host side

export async function submitForReview(hackathonId: string, actor: Actor, request: ReviewRequest) {
  await assertReady(hackathonId);
  if (!(await withinEmailLimit(`review-submit:${actor.id}`, 10))) {
    throw new PlatformError("Too many submissions in the last hour. Please try again later.");
  }
  const row = await db.transaction(async (tx) => {
    const current = await tx.query.hackathon.findFirst({
      where: eq(hackathon.id, hackathonId),
      columns: { status: true, review: true },
    });
    if (!current) throw new PlatformError("Event not found.");
    if (current.review === "pending") throw new PlatformError("This event is already in review.");
    if (current.review === "approved") {
      throw new PlatformError("This event is already approved. Publish it from Visibility.");
    }
    if (current.review === "rejected") {
      throw new PlatformError(
        "This event was declined. Reply to the review email if you'd like it reconsidered.",
      );
    }
    const updated = await transition(tx, hackathonId, SUBMITTABLE, {
      review: "pending",
      reviewRequest: request,
      reviewSubmittedAt: new Date(),
      reviewSubmittedBy: actor.id,
    });
    await audit(actor, "event.submit", hackathonId, { title: updated.title }, tx);
    return updated;
  });

  const admins = await adminRecipients();
  await Promise.all(
    admins.map((to) =>
      tryEnqueueEmail({
        to,
        deduplicationKey: `event-review-requested:${hackathonId}:${Date.now()}:${to}`,
        context: {
          purpose: "service",
          template: "event-review-requested",
          eventId: hackathonId,
          eventTitle: row.title,
        },
        subject: `Review requested: ${row.title}`,
        text: `Hi,\n\n${row.title} was submitted for review on ${siteConfig.name}.\n\nReview it here:\n${siteConfig.url}/admin/reviews\n\n${siteConfig.organization}`,
      }),
    ),
  );
}

/** A platform admin publishing their own (or any) event: approval is implied. */
export async function selfApprove(tx: Tx, hackathonId: string, actor: Actor, title: string) {
  await tx
    .update(hackathon)
    .set({ review: "approved", reviewedAt: new Date(), reviewedBy: actor.id, reviewNote: null })
    .where(eq(hackathon.id, hackathonId));
  await audit(actor, "event.self_approve", hackathonId, { title }, tx);
}

// ---------------------------------------------------------------------------------------------
// Admin side

export type Decision = "approve" | "request_changes" | "reject" | "unlist";

const DECISION_COPY: Record<Decision, { subject: string; body: string }> = {
  approve: {
    subject: "approved and live",
    body: "Good news: your event was approved and is now listed on the platform.",
  },
  request_changes: {
    subject: "needs a few changes",
    body: "The review team asked for a few changes before your event can be listed.",
  },
  reject: {
    subject: "wasn't approved",
    body: "After review, your event wasn't approved for listing on the platform.",
  },
  unlist: {
    subject: "was unlisted",
    body: "Your event was taken off the public listings by the review team.",
  },
};

export async function decide(
  hackathonId: string,
  decision: Decision,
  actor: Actor,
  note: string | null,
) {
  if (decision !== "approve" && !note) {
    // Reopening a declined event is a plain "you may resubmit"; anything else needs a reason.
    const current = await db.query.hackathon.findFirst({
      where: eq(hackathon.id, hackathonId),
      columns: { review: true },
    });
    if (decision === "request_changes" && current?.review === "rejected") {
      note = "You can submit this event for review again.";
    } else {
      throw new PlatformError("Add a note so the host knows what to change.");
    }
  }
  if (decision === "approve") await assertReady(hackathonId);

  const now = new Date();
  const result = await db.transaction(async (tx) => {
    const reviewed = { reviewedAt: now, reviewedBy: actor.id, reviewNote: note };
    let row;
    if (decision === "approve") {
      row = await transition(tx, hackathonId, ["pending"], {
        ...reviewed,
        review: "approved",
        status: "published",
        // Keep the first publication date when an event is re-approved.
        publishedAt: sql`coalesce(${hackathon.publishedAt}, now())`,
      });
    } else if (decision === "request_changes") {
      row = await transition(tx, hackathonId, ["pending", "approved", "rejected"], {
        ...reviewed,
        review: "changes_requested",
        status: "draft",
      });
    } else if (decision === "reject") {
      row = await transition(tx, hackathonId, ["pending", "changes_requested"], {
        ...reviewed,
        review: "rejected",
        status: "draft",
      });
    } else {
      row = await transition(tx, hackathonId, ["approved"], {
        ...reviewed,
        review: "rejected",
        status: "draft",
      });
    }
    const action =
      decision === "approve"
        ? "event.approve"
        : decision === "request_changes"
          ? "event.request_changes"
          : decision === "reject"
            ? "event.reject"
            : "event.unlist";
    await audit(actor, action, hackathonId, { title: row.title, note }, tx);
    return row;
  });

  const h = await db.query.hackathon.findFirst({
    where: eq(hackathon.id, hackathonId),
    columns: { reviewSubmittedBy: true, organizationId: true },
  });
  if (!h) return result;
  const copy = DECISION_COPY[decision];
  const link =
    decision === "approve"
      ? `${siteConfig.url}/hackathons/${result.slug}`
      : `${siteConfig.url}${consolePath(h.organizationId, hackathonId, "settings")}`;
  for (const to of await hostRecipients(h)) {
    await tryEnqueueEmail({
      to,
      deduplicationKey: `event-review-decision:${hackathonId}:${decision}:${now.getTime()}:${to}`,
      context: {
        purpose: "service",
        template: "event-review-decision",
        eventId: hackathonId,
        eventTitle: result.title,
      },
      subject: `${result.title} ${copy.subject}`,
      text: `Hi,\n\n${copy.body}${note ? `\n\nNote from the reviewers:\n${note}` : ""}\n\n${link}\n\n${siteConfig.organization}`,
    });
  }
  return result;
}

export type ReviewTab = "pending" | "changes_requested" | "approved" | "rejected";

/** The review queue for one tab; oldest submissions first for pending, newest decisions otherwise. */
export async function listReviews(tab: ReviewTab) {
  const rows = await db
    .select({
      id: hackathon.id,
      slug: hackathon.slug,
      title: hackathon.title,
      tagline: hackathon.tagline,
      status: hackathon.status,
      review: hackathon.review,
      reviewRequest: hackathon.reviewRequest,
      reviewNote: hackathon.reviewNote,
      reviewSubmittedAt: hackathon.reviewSubmittedAt,
      reviewedAt: hackathon.reviewedAt,
      startDate: hackathon.startDate,
      endDate: hackathon.endDate,
      mode: hackathon.mode,
      categories: hackathon.categories,
      organizationId: organization.id,
      organizationName: organization.name,
      submitterName: user.name,
      submitterEmail: user.email,
    })
    .from(hackathon)
    .innerJoin(organization, eq(organization.id, hackathon.organizationId))
    .leftJoin(user, eq(user.id, hackathon.reviewSubmittedBy))
    .where(eq(hackathon.review, tab))
    .orderBy(tab === "pending" ? asc(hackathon.reviewSubmittedAt) : desc(hackathon.reviewedAt))
    .limit(200);
  return rows;
}

export async function reviewCounts() {
  const rows = await db
    .select({ review: hackathon.review, n: count() })
    .from(hackathon)
    .where(inArray(hackathon.review, ["pending", "changes_requested"]))
    .groupBy(hackathon.review);
  const of = (state: ReviewState) => rows.find((r) => r.review === state)?.n ?? 0;
  return { pending: of("pending"), changes: of("changes_requested") };
}
