import "server-only";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { FormState } from "@/components/forms/action-form";
import { db } from "@/db";
import { hackathon } from "@/db/schema";
import { ALL_PERMISSIONS, PERMISSION_LABEL, type Permission } from "@/lib/permissions";
import { consolePath } from "@/lib/routes";
import { can, getHackathonAccess, isHackathonAdmin, type HackathonAccess } from "@/server/access";
import { withinEmailLimit } from "@/lib/server/rate-limit";
import { publicReadCache } from "@/lib/server/public-read-cache";
import { measureWriteStage, withWriteProfile } from "@/lib/server/write-profile";

export class ConsoleError extends Error {}

/** FormData → plain object; repeated keys become arrays, checkboxes stay "on". */
export function formToObject(formData: FormData) {
  const out: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    const values = formData.getAll(key).filter((v): v is string => typeof v === "string");
    out[key] = values.length > 1 ? values : values[0];
  }
  return out;
}

/** Caps custom bulk emails per hackathon; throws a friendly error past the limit. */
export async function assertBulkEmailQuota(hackathonId: string, limit = 30) {
  if (!(await withinEmailLimit(`bulk:${hackathonId}`, limit))) {
    throw new ConsoleError("This hackathon has sent a lot of emails in the last hour. Try later.");
  }
}

/** Conservative policy for slug, publication and unclassified changes. */
export function revalidateHackathon(slug: string, orgId: string, hackathonId: string) {
  revalidatePath(`/hackathons/${slug}`);
  revalidatePath("/");
  revalidatePath(consolePath(orgId, hackathonId), "layout");
}

/** Repeated `permissions` checkboxes → a validated list (none ticked = view only). */
export const permissionsField = z.preprocess(
  (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]),
  z.array(z.enum(ALL_PERMISSIONS as [Permission, ...Permission[]])),
);

export type Requirement = Permission | "admin";
type ActionRefresh = {
  refresh: "detail";
  section: "content/page" | "content/rules" | "content/faqs";
};

export function denied(access: HackathonAccess, needed: Requirement) {
  if (needed === "admin") {
    return isHackathonAdmin(access) ? null : "Only organization owners and admins can do this.";
  }
  return can(access, needed)
    ? null
    : `You don't have the "${PERMISSION_LABEL[needed]}" responsibility on this hackathon.`;
}

export async function checkHackathonAccess(hackathonId: string, needed: Requirement) {
  const access = await getHackathonAccess(hackathonId);
  if (!access) return { error: "You don't have access to this hackathon." } as const;
  const error = denied(access, needed);
  return error ? ({ error } as const) : ({ access } as const);
}

/** Resolves permissions, validates inputs, mutates, then refreshes the affected surfaces. */
export function hackathonAction<S extends z.ZodType>(
  needed: Requirement,
  schema: S,
  handler: (data: z.infer<S>, access: HackathonAccess) => Promise<string | void>,
  options?: ActionRefresh,
) {
  return async (_prev: FormState, formData: FormData): Promise<FormState> =>
    withWriteProfile("console.action", async () => {
      const hackathonId = formData.get("hackathonId");
      if (typeof hackathonId !== "string") return { error: "Missing hackathon." };
      const access = await measureWriteStage("console.access", () =>
        getHackathonAccess(hackathonId),
      );
      if (!access) return { error: "You don't have access to this hackathon." };
      const error = denied(access, needed);
      if (error) return { error };
      const parsed = schema.safeParse(formToObject(formData));
      if (!parsed.success)
        return { error: parsed.error.issues[0]?.message ?? "Please check the form." };

      let message: string | void;
      try {
        message = await measureWriteStage("console.mutate", () => handler(parsed.data, access));
      } catch (error) {
        if (error instanceof ConsoleError) return { error: error.message };
        const code =
          (error as { code?: string; cause?: { code?: string } })?.code ??
          (error as { cause?: { code?: string } })?.cause?.code;
        if (code === "23505") return { error: "That already exists. Use a different value." };
        console.error("[console] action failed");
        return { error: "Something went wrong. Please try again." };
      }

      // Rotate before either refresh policy. The optional adapter bounds failures and
      // never lets Redis turn an already-committed mutation into a failed response.
      await publicReadCache.invalidate();

      if (options?.refresh === "detail") {
        // These handlers cannot change slug. Keep detail, editor and launch-checklist
        // freshness without invalidating the entire console layout/public listings.
        await measureWriteStage("console.refresh", async () => {
          revalidatePath(`/hackathons/${access.hackathon.slug}`);
          revalidatePath(consolePath(access.org.id, hackathonId, options.section));
          revalidatePath(consolePath(access.org.id, hackathonId));
        });
        return { ok: true, message: message || "Saved" };
      }

      // Defaults remain conservative for slug/publication changes and unclassified callers.
      const row = await measureWriteStage("console.slug", () =>
        db.query.hackathon.findFirst({
          where: eq(hackathon.id, hackathonId),
          columns: { slug: true },
        }),
      );
      const fresh = row?.slug ?? access.hackathon.slug;
      await measureWriteStage("console.refresh", async () =>
        revalidateHackathon(fresh, access.org.id, hackathonId),
      );
      if (fresh !== access.hackathon.slug) revalidatePath(`/hackathons/${access.hackathon.slug}`);
      return { ok: true, message: message || "Saved" };
    });
}
