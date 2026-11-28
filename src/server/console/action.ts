import "server-only";

import { revalidatePath } from "next/cache";

import type { FormState } from "@/components/forms/action-form";
import { submit, type ActionResult } from "@/lib/api/actions";
import { api } from "@/lib/api/client";
import { hackathonApiPath } from "@/lib/api/console/read";
import type { Refresh } from "@/lib/api/console/types";
import { consolePath } from "@/lib/routes";

/** What a console mutation's `data` may carry (eventcore `ActionData`, withOrg results). */
export type MutationData = {
  refresh?: Refresh;
  /** Where the original action redirected (delete, duplicate, create…). */
  redirect?: string;
  id?: string;
  [key: string]: unknown;
};

type Method = "POST" | "PUT" | "PATCH" | "DELETE";

/** Conservative policy for slug, publication and unclassified changes. */
export function revalidateHackathon(slug: string, orgId: string, hackathonId: string) {
  revalidatePath(`/hackathons/${slug}`);
  revalidatePath("/");
  revalidatePath(consolePath(orgId, hackathonId), "layout");
}

/** Applies the API's refresh hint exactly like the original hackathonAction did. */
export function applyRefresh(refresh: Refresh) {
  const { organizationId: org, hackathonId: id, slug } = refresh;
  if (refresh.policy === "detail") {
    // These handlers cannot change slug: detail, editor and launch checklist only.
    revalidatePath(`/hackathons/${slug}`);
    revalidatePath(consolePath(org, id, refresh.section ?? ""));
    revalidatePath(consolePath(org, id));
    return;
  }
  revalidateHackathon(slug, org, id);
  if (refresh.previousSlug && refresh.previousSlug !== slug)
    revalidatePath(`/hackathons/${refresh.previousSlug}`);
}

/**
 * The console modules (dashboard, people, referrals, participants, teams, check-in) answer
 * without a refresh hint; the original still ran the default policy with the slug re-read
 * after the save, so read it (and the organization) from the console context.
 */
async function defaultRefresh(hackathonId: string) {
  try {
    const ctx = await api<{ hackathon: { slug: string }; org: { id: string } }>(
      hackathonApiPath(hackathonId, "/console"),
    );
    revalidateHackathon(ctx.hackathon.slug, ctx.org.id, hackathonId);
  } catch {
    // The mutation already succeeded; a failed refresh must not turn it into an error.
  }
}

/** Revalidates after a successful console mutation: the API's hint, else the default policy. */
export async function refreshAfter(hackathonId: string, data: MutationData | undefined) {
  if (data?.refresh) applyRefresh(data.refresh);
  else await defaultRefresh(hackathonId);
}

/** ActionResult → the plain FormState the forms render. */
export function toFormState(result: ActionResult): FormState {
  return result.ok ? { ok: true, message: result.message } : { error: result.error };
}

/**
 * Port of `hackathonAction`: the hackathon comes from the form's hidden `hackathonId` field and
 * goes in the path; the API checks access and the responsibility, validates and mutates with
 * the original messages; then the pages are refreshed like the original did.
 *
 * `path` is the part after `/api/v1/hackathons/{hackathonId}` (e.g. `/prizes/{prizeId}`).
 */
export async function hackathonMutation(
  formData: FormData,
  path: string | ((hackathonId: string) => string),
  options: { method?: Method; body?: FormData | Record<string, unknown>; multipart?: boolean } = {},
): Promise<ActionResult<MutationData>> {
  const hackathonId = formData.get("hackathonId");
  if (typeof hackathonId !== "string" || !hackathonId) return { error: "Missing hackathon." };
  const sub = typeof path === "function" ? path(hackathonId) : path;
  const result = await submit<MutationData>(
    hackathonApiPath(hackathonId, sub),
    options.body ?? formData,
    { method: options.method ?? "POST", multipart: options.multipart },
  );
  if (!result.ok) return result;
  await refreshAfter(hackathonId, result.data);
  return result;
}

/** hackathonMutation for the common case: just the FormState. */
export async function hackathonAction(
  formData: FormData,
  path: string | ((hackathonId: string) => string),
  options: { method?: Method; body?: FormData | Record<string, unknown>; multipart?: boolean } = {},
): Promise<FormState> {
  return toFormState(await hackathonMutation(formData, path, options));
}

/** A string form field for building API paths (`prizeId`, `phaseId`…); empty when missing. */
export function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? encodeURIComponent(value) : "";
}
