import "server-only";

import { revalidatePath } from "next/cache";

import type { FormState } from "@/components/forms/action-form";
import { getSession } from "@/lib/auth";
import { isPlatformAdmin, isSuperAdmin } from "@/server/access";

import { PlatformError } from "./errors";

type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>;
type Level = "admin" | "super";

/**
 * Every platform action re-checks the caller itself: server actions are public endpoints, so the
 * page guard is never enough on its own.
 */
export async function withPlatform(
  level: Level,
  fn: (session: Session) => Promise<string | void>,
  revalidate: string[] = [],
): Promise<FormState> {
  const session = await getSession();
  if (!session) return { error: "Please sign in again." };
  const allowed =
    level === "super" ? isSuperAdmin(session.user) : await isPlatformAdmin(session.user);
  if (!allowed) {
    return {
      error:
        level === "super" ? "Only super admins can do this." : "Only platform admins can do this.",
    };
  }
  try {
    const message = await fn(session);
    for (const path of revalidate) revalidatePath(path);
    return { ok: true, message: message || "Saved" };
  } catch (error) {
    if (error instanceof PlatformError) return { error: error.message };
    console.error("[admin] action failed");
    return { error: "Something went wrong. Please try again." };
  }
}
