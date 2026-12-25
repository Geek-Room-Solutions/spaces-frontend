"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { submit } from "@/lib/api/actions";
import { inviteCodeSchema } from "@/lib/validation/registration";

export type DashboardActionState = { error?: string; ok?: boolean; message?: string };

const slugSchema = z.string().min(1).max(80);

/**
 * Calls `/api/v1/me/programs/<slug><path>` for the builder (the API checks the session and
 * owns the rules), then refreshes the pages that show the result.
 */
async function run(
  slug: unknown,
  path: string,
  body: Record<string, unknown> = {},
  method: "POST" | "PUT" | "DELETE" = "POST",
): Promise<DashboardActionState> {
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) return { error: "Unknown program." };
  const result = await submit(
    `/api/v1/me/programs/${encodeURIComponent(parsed.data)}${path}`,
    body,
    { method },
  );
  if (!result.ok) return { error: result.error };
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/${parsed.data}`);
  revalidatePath(`/hackathons/${parsed.data}`);
  // The API answers "Saved" when the original action had no message of its own.
  return { ok: true, message: result.message === "Saved" ? undefined : result.message };
}

export async function leaveTeamAction(_: DashboardActionState, formData: FormData) {
  return run(formData.get("programSlug"), "/team/leave");
}

export async function withdrawAction(_: DashboardActionState, formData: FormData) {
  return run(formData.get("programSlug"), "/withdraw");
}

export async function joinTeamAction(_: DashboardActionState, formData: FormData) {
  const code = inviteCodeSchema.safeParse(formData.get("inviteCode"));
  if (!code.success) return { error: code.error.issues[0]?.message ?? "Invalid invite code." };
  return run(formData.get("programSlug"), "/team/join", { inviteCode: code.data });
}

export async function createTeamAction(_: DashboardActionState, formData: FormData) {
  const name = z.string().trim().min(2, "Team name must be at least 2 characters").max(40);
  const parsed = name.safeParse(formData.get("teamName"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  return run(formData.get("programSlug"), "/team", { teamName: parsed.data });
}

export async function renameTeamAction(_: DashboardActionState, formData: FormData) {
  const name = z.string().trim().min(2, "Team name must be at least 2 characters").max(40);
  const parsed = name.safeParse(formData.get("teamName"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  return run(formData.get("programSlug"), "/team/name", { teamName: parsed.data }, "PUT");
}

export async function removeMemberAction(_: DashboardActionState, formData: FormData) {
  const memberId = z.string().min(1).safeParse(formData.get("memberId"));
  if (!memberId.success) return { error: "Unknown member." };
  return run(
    formData.get("programSlug"),
    `/team/members/${encodeURIComponent(memberId.data)}`,
    {},
    "DELETE",
  );
}

export async function inviteMemberAction(_: DashboardActionState, formData: FormData) {
  const email = z.string().trim().email("Enter a valid email").safeParse(formData.get("email"));
  if (!email.success) return { error: email.error.issues[0]?.message };
  // The API queues the invite email (verified senders only, within their hourly limit).
  return run(formData.get("programSlug"), "/team/invites", { email: email.data });
}

export async function chooseTrackAction(_: DashboardActionState, formData: FormData) {
  const trackId = String(formData.get("trackId") ?? "");
  return run(formData.get("programSlug"), "/team/track", { trackId }, "PUT");
}

/** Show or hide the builder's project in the event's public showcase (any team member). */
export async function setShowcaseVisibilityAction(_: DashboardActionState, formData: FormData) {
  const slug = formData.get("slug");
  const result = await run(slug, "/project/visibility", {
    hidden: formData.get("show") === "on" ? "" : "on",
  });
  if (result.ok && typeof slug === "string") revalidatePath(`/hackathons/${slug}/projects`);
  return result;
}

// Team finder.

export async function finderLookingAction(_: DashboardActionState, formData: FormData) {
  return run(formData.get("slug"), "/team-finder/me", {
    looking: formData.get("looking") === "on" ? "on" : "",
    pitch: String(formData.get("pitch") ?? "").slice(0, 200),
  });
}

export async function finderRecruitingAction(_: DashboardActionState, formData: FormData) {
  return run(formData.get("slug"), "/team-finder/team", {
    recruiting: formData.get("recruiting") === "on" ? "on" : "",
    lookingFor: String(formData.get("lookingFor") ?? "").slice(0, 200),
  });
}

export async function finderInviteAction(_: DashboardActionState, formData: FormData) {
  return run(formData.get("slug"), "/team-finder/invite", {
    registrationId: String(formData.get("registrationId") ?? ""),
  });
}

export async function finderRequestAction(_: DashboardActionState, formData: FormData) {
  return run(formData.get("slug"), "/team-finder/request", {
    teamId: String(formData.get("teamId") ?? ""),
    note: String(formData.get("note") ?? "").slice(0, 300),
    shareEmail: formData.get("shareEmail") === "on" ? "on" : "",
  });
}

const REQUEST_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** Accept or decline a request to join the leader's team. */
async function answerRequest(formData: FormData, answer: "accept" | "decline") {
  const id = String(formData.get("requestId") ?? "");
  if (!REQUEST_ID.test(id)) return { error: "Unknown request." };
  return run(formData.get("slug"), `/team-finder/requests/${id}/${answer}`, {});
}

export async function finderAcceptAction(_: DashboardActionState, formData: FormData) {
  return answerRequest(formData, "accept");
}

export async function finderDeclineAction(_: DashboardActionState, formData: FormData) {
  return answerRequest(formData, "decline");
}
