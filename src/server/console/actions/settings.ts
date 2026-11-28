"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { FormState } from "@/components/forms/action-form";
import { db } from "@/db";
import { hackathon, hackathonCollaborator, user } from "@/db/schema";
import { siteConfig } from "@/config/site";
import { tryEnqueueEmail } from "@/lib/server/email-outbox";
import { consolePath, orgPath } from "@/lib/routes";
import { duplicateHackathon } from "@/server/console/organizations";
import { withinEmailLimit } from "@/lib/server/rate-limit";

import {
  checkHackathonAccess,
  ConsoleError,
  hackathonAction,
  permissionsField,
  revalidateHackathon,
} from "../action";
import { getReadiness } from "../readiness";
import { isPlatformAdmin } from "@/server/access";
import { PlatformError } from "@/server/platform/errors";
import type { ReviewRequest } from "@/db/schema";
import { selfApprove, submitForReview } from "@/server/platform/reviews";

export const setStatusAction = hackathonAction(
  "admin",
  z.object({ status: z.enum(["draft", "published", "archived"]) }),
  async ({ status }, { hackathon: h, session }) => {
    const actor = { id: session.user.id, email: session.user.email };
    if (status === "published") {
      const missing = (await getReadiness(h.id)).filter((i) => i.required && !i.done);
      if (missing.length) {
        throw new ConsoleError(
          `Before publishing: ${missing.map((m) => m.label.toLowerCase()).join(", ")}.`,
        );
      }
      // Hosts list an event only after the platform approves it; platform admins don't wait.
      const platformAdmin = await isPlatformAdmin(session.user);
      if (h.review !== "approved" && !platformAdmin) {
        throw new ConsoleError(
          h.review === "pending"
            ? "This event is waiting for review. It goes live as soon as it's approved."
            : "Submit this event for review first. It's listed as soon as it's approved.",
        );
      }
      await db.transaction(async (tx) => {
        if (h.review !== "approved") await selfApprove(tx, h.id, actor, h.title);
        await tx
          .update(hackathon)
          .set({ status, publishedAt: h.publishedAt ?? new Date() })
          .where(eq(hackathon.id, h.id));
      });
      return "Published. It's live on the platform.";
    }
    await db
      .update(hackathon)
      .set({
        status,
        // Archiving takes an event out of the review queue too.
        ...(status === "archived" && h.review === "pending"
          ? { review: "not_submitted" as const, reviewSubmittedAt: null }
          : {}),
      })
      .where(eq(hackathon.id, h.id));
    return status === "draft" ? "Moved back to draft" : "Archived";
  },
);

// Everything else reviewers need was given when the event was created; only a note is asked.
const reviewSchema = z.object({
  message: z.string().trim().max(1500, "Keep the note under 1,500 characters.").default(""),
});

/** Who it's for, from the event's own eligibility rules (empty = open to everyone). */
function audienceFor(roles: readonly string[]): ReviewRequest["audience"] {
  const map: Record<string, ReviewRequest["audience"][number]> = {
    student: "students",
    professional: "professionals",
    founder: "founders",
  };
  const picked = [...new Set(roles.map((r) => map[r] ?? "everyone"))];
  return picked.length ? picked : ["everyone"];
}

/** Host asks the platform to list the event. */
export const submitForReviewAction = hackathonAction(
  "admin",
  reviewSchema,
  async ({ message }, { hackathon: h, session }) => {
    try {
      await submitForReview(
        h.id,
        { id: session.user.id, email: session.user.email },
        {
          audience: audienceFor(h.eligibleRoles),
          expectedParticipants: h.capacity ?? null,
          message,
        },
      );
    } catch (error) {
      if (error instanceof PlatformError) throw new ConsoleError(error.message);
      throw error;
    }
    return "Submitted for review. We'll email you when there's a decision.";
  },
);

const collaboratorSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  permissions: permissionsField,
});

export const addCollaboratorAction = hackathonAction(
  "admin",
  collaboratorSchema,
  async ({ email, permissions }, { hackathon: h, session }) => {
    const existing = await db.query.user.findFirst({ where: eq(user.email, email) });
    // Unverified accounts are linked by acceptPendingInvites once they confirm the address.
    const userId = existing?.emailVerified ? existing.id : null;
    await db
      .insert(hackathonCollaborator)
      .values({ hackathonId: h.id, email, userId, permissions })
      .onConflictDoUpdate({
        target: [hackathonCollaborator.hackathonId, hackathonCollaborator.email],
        set: { permissions },
      });
    const queued =
      (await withinEmailLimit(session.user.id)) &&
      (await tryEnqueueEmail({
        to: email,
        deduplicationKey: `event-access-invite:${h.id}:${[...permissions].sort().join(",")}`,
        context: {
          purpose: "service",
          template: "event-access-invite",
          relationship: "invited",
          eventId: h.id,
          eventTitle: h.title,
        },
        subject: `${session.user.name} gave you access to ${h.title}`,
        text: `Hi,\n\nYou can now manage ${h.title} in the Geek Space organizer console.\n\n${siteConfig.url}/organizer\n${existing ? "" : "Sign up with this email address and it'll be waiting for you.\n"}\nGeek Room`,
      }));
    return `Access shared with ${email} (${queued ? "email queued" : "no new email queued"})`;
  },
);

export const removeCollaboratorAction = hackathonAction(
  "admin",
  z.object({ collaboratorId: z.string().min(1) }),
  async ({ collaboratorId }, { hackathon: h }) => {
    await db
      .delete(hackathonCollaborator)
      .where(
        and(
          eq(hackathonCollaborator.id, collaboratorId),
          eq(hackathonCollaborator.hackathonId, h.id),
        ),
      );
    return "Access removed";
  },
);

/** Permanently deletes a hackathon and everything in it. Owners/admins only, title must match. */
export async function deleteHackathonAction(_: FormState, formData: FormData): Promise<FormState> {
  const hackathonId = String(formData.get("hackathonId") ?? "");
  const check = await checkHackathonAccess(hackathonId, "admin");
  if ("error" in check) return { error: check.error };
  const { access } = check;
  if (String(formData.get("confirmTitle") ?? "").trim() !== access.hackathon.title) {
    return { error: "Type the hackathon's exact name to confirm." };
  }
  await db.delete(hackathon).where(eq(hackathon.id, hackathonId));
  revalidateHackathon(access.hackathon.slug, access.org.id, hackathonId);
  redirect(orgPath(access.org.id, "events"));
}

/** Copies this hackathon's setup into a new draft and opens it. */
export async function duplicateHackathonAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const hackathonId = String(formData.get("hackathonId") ?? "");
  const check = await checkHackathonAccess(hackathonId, "admin");
  if ("error" in check) return { error: check.error };
  let target: string;
  try {
    const copy = await duplicateHackathon(hackathonId, check.access.session.user.id);
    target = `${consolePath(check.access.org.id, copy.id)}?created=1`;
  } catch (error) {
    if (error instanceof ConsoleError) return { error: error.message };
    console.error("[duplicate] failed", error);
    return { error: "Could not duplicate this hackathon." };
  }
  revalidatePath(orgPath(check.access.org.id), "layout");
  redirect(target);
}
