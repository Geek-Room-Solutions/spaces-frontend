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

export async function submitAction(_: DashboardActionState, formData: FormData) {
  const phaseId = z.string().min(1).safeParse(formData.get("phaseId"));
  const title = z
    .string()
    .trim()
    .min(2, "Give your project a title")
    .max(120)
    .safeParse(formData.get("title"));
  if (!phaseId.success) return { error: "Unknown phase." };
  if (!title.success) return { error: title.error.issues[0]?.message };
  const body: Record<string, string> = { phaseId: phaseId.data, title: title.data };
  for (const [key, value] of formData) {
    if (key.startsWith("q_") && typeof value === "string") body[key] = value;
  }
  return run(formData.get("programSlug"), "/submissions", body);
}
