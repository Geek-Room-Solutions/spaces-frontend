import "server-only";

import { desc } from "drizzle-orm";

import { db } from "@/db";
import { platformAuditLog } from "@/db/schema";

export type AuditAction =
  | "admin.add"
  | "admin.remove"
  | "event.submit"
  | "event.withdraw"
  | "event.approve"
  | "event.request_changes"
  | "event.reject"
  | "event.unlist"
  | "event.self_approve"
  | "homepage.update";

type Actor = { id: string; email: string };
type Executor = Pick<typeof db, "insert">;

/** Records one platform action. Runs inside the caller's transaction when given one. */
export async function audit(
  actor: Actor,
  action: AuditAction,
  target: string | null,
  detail: Record<string, unknown> = {},
  executor: Executor = db,
) {
  await executor.insert(platformAuditLog).values({
    actorId: actor.id,
    actorEmail: actor.email.toLowerCase(),
    action,
    target,
    detail,
  });
}

export async function recentAudit(limit = 50) {
  return db
    .select()
    .from(platformAuditLog)
    .orderBy(desc(platformAuditLog.createdAt))
    .limit(Math.min(Math.max(limit, 1), 200));
}
