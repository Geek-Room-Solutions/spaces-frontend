"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { FormState } from "@/components/forms/action-form";
import { submit } from "@/lib/api/actions";
import { consolePath } from "@/lib/routes";

const schema = z.object({
  hackathonId: z.string().min(1).max(64),
  token: z.string().min(1).max(64),
  undo: z.literal("1").optional(),
  // Only used to refresh the right pages afterwards.
  organizationId: z.string().min(1).max(64),
  eventSlug: z.string().regex(/^[a-z0-9-]{1,80}$/),
});

/**
 * Check-in (or undo) from a scanned QR pass (`POST /api/v1/passes/{token}/checkin`). The
 * refreshes mirror the console action wrapper's defaults.
 */
export async function passCheckInAction(_: FormState, formData: FormData): Promise<FormState> {
  const hackathonId = formData.get("hackathonId");
  if (typeof hackathonId !== "string") return { error: "Missing hackathon." };
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Please check the form." };
  const { token, undo, organizationId, eventSlug } = parsed.data;
  // The pass names its hackathon; the API repeats the "participants" check and messages.
  const result = await submit(
    `/api/v1/passes/${encodeURIComponent(token)}/checkin`,
    undo ? { undo } : {},
  );
  if (!result.ok) return { error: result.error };
  revalidatePath(`/hackathons/${eventSlug}`);
  revalidatePath("/");
  revalidatePath(consolePath(organizationId, hackathonId), "layout");
  return { ok: true, message: result.message };
}
