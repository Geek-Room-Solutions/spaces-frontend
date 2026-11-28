"use server";

import type { FormState } from "@/components/forms/action-form";
import { submit } from "@/lib/api/actions";
import { apiRequest } from "@/lib/api/client";
import { hackathonApiPath } from "@/lib/api/console/read";

import { refreshAfter, toFormState } from "../action";

const formValue = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : undefined;
};

/**
 * Moves an item one place up or down, renumbering its siblings 0..n. Already at the edge, the
 * API answers ok without a message; the original then returned `{ ok: true }` and refreshed
 * nothing, so that case skips the refresh too.
 */
export async function moveItemAction(_: FormState, formData: FormData): Promise<FormState> {
  const hackathonId = formValue(formData, "hackathonId");
  if (!hackathonId) return { error: "Invalid move." };
  let response: Response;
  try {
    response = await apiRequest(hackathonApiPath(hackathonId, "/order/move"), {
      method: "POST",
      body: {
        kind: formValue(formData, "kind"),
        itemId: formValue(formData, "itemId"),
        dir: formValue(formData, "dir"),
      },
    });
  } catch {
    return { error: "We couldn't reach the server. Please try again." };
  }
  let payload: { message?: string; error?: { message?: string } } = {};
  try {
    payload = await response.json();
  } catch {
    // Empty or non-JSON body.
  }
  if (!response.ok)
    return {
      error:
        response.status === 401
          ? (payload.error?.message ?? "Please sign in again.")
          : (payload.error?.message ?? "Something went wrong. Please try again."),
    };
  if (!payload.message) return { ok: true };
  await refreshAfter(hackathonId, undefined);
  return { ok: true, message: payload.message };
}

/**
 * Saves a whole new order (from drag and drop). The ids must be exactly this event's items, so a
 * stale or forged list can't move anything else.
 */
export async function reorderItemsAction(input: {
  hackathonId: string;
  kind: "prize";
  ids: string[];
}): Promise<FormState> {
  if (typeof input?.hackathonId !== "string" || !input.hackathonId)
    return { error: "Invalid order." };
  const result = await submit(
    hackathonApiPath(input.hackathonId, "/order"),
    { kind: input.kind, ids: input.ids },
    { method: "PUT" },
  );
  if (result.ok) await refreshAfter(input.hackathonId, undefined);
  return toFormState(result);
}
