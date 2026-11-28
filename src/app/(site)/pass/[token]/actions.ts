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
 * Check-in (or undo) from a scanned QR pass. The organizer module checks access and the
 * "participants" responsibility; the refreshes mirror the console action wrapper's defaults.
 */
export async function passCheckInAction(_: FormState, formData: FormData): Promise<FormState> {
  const hackathonId = formData.get("hackathonId");
  if (typeof hackathonId !== "string") return { error: "Missing hackathon." };
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Please check the form." };
  const { token, undo, organizationId, eventSlug } = parsed.data;
  const result = await submit(
    `/api/v1/hackathons/${encodeURIComponent(hackathonId)}/checkin/passes`,
    { token, ...(undo ? { undo } : {}) },
  );
  if (!result.ok) return { error: result.error };
  revalidatePath(`/hackathons/${eventSlug}`);
  revalidatePath("/");
  revalidatePath(consolePath(organizationId, hackathonId), "layout");
  revalidatePath(`/pass/${token}`);
  return { ok: true, message: result.message };
}
