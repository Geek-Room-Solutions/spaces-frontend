"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { FormState } from "@/components/forms/action-form";
import { submit } from "@/lib/api/actions";
import { orgPath } from "@/lib/routes";

const schema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  inviteId: z.string().min(1),
  answer: z.enum(["accept", "decline"]),
});

/** Accept or decline an organization invitation from its link. */
export async function respondInviteAction(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Something's missing. Refresh and try again." };
  const { token, inviteId, answer } = parsed.data;
  const result = await submit<{ organizationId: string }>(
    `/api/v1/invites/${encodeURIComponent(token)}/respond`,
    { inviteId, answer },
  );
  if (!result.ok) return { error: result.error };
  revalidatePath("/organizer");
  const organizationId = result.data?.organizationId;
  if (answer === "accept" && organizationId) redirect(orgPath(organizationId));
  return { ok: true, message: "Invitation declined." };
}
