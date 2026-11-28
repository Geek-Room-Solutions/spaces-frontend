"use server";

import { submit } from "@/lib/api/actions";
import { contactSchema } from "@/lib/validation/contact";

export type ContactState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error";
      message: string;
      fieldErrors?: Record<string, string[] | undefined>;
    };

export async function submitContact(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  // Repeated keys keep the last value, as Object.fromEntries did.
  const fields = Object.fromEntries(
    [...formData].filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && !entry[0].startsWith("$ACTION"),
    ),
  );
  const parsed = contactSchema.safeParse(fields);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  // Bots fill hidden fields; pretend success so they don't retry.
  if (parsed.data.website) return { status: "success" };

  // The API saves the message, then queues the team notification (rate limited per visitor).
  const result = await submit("/api/v1/contact", fields);
  if (!result.ok) {
    return {
      status: "error",
      message: result.error ?? "Something went wrong. Please try again.",
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }
  return { status: "success" };
}
