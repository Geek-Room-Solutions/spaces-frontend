import "server-only";

import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { platformAdmin, user } from "@/db/schema";
import { superAdminEmails } from "@/server/access";

import { audit } from "./audit";
import { PlatformError } from "./errors";

export { PlatformError };

type Actor = { id: string; email: string };

/** Super admins (from the environment) and admins added in-app, each with their account if any. */
export async function listPlatformAdmins() {
  const rows = await db
    .select({
      email: platformAdmin.email,
      createdAt: platformAdmin.createdAt,
      addedByName: user.name,
    })
    .from(platformAdmin)
    .leftJoin(user, eq(user.id, platformAdmin.addedBy))
    .orderBy(asc(platformAdmin.createdAt));
  const supers = superAdminEmails();
  return {
    supers,
    // An address in both lists is a super admin; don't show it twice.
    admins: rows.filter((r) => !supers.includes(r.email)),
  };
}

export async function addPlatformAdmin(email: string, actor: Actor) {
  const address = email.trim().toLowerCase();
  if (superAdminEmails().includes(address)) {
    throw new PlatformError("That address is already a super admin.");
  }
  await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(platformAdmin)
      .values({ email: address, addedBy: actor.id })
      .onConflictDoNothing()
      .returning({ email: platformAdmin.email });
    if (!inserted.length) throw new PlatformError("That address is already an admin.");
    await audit(actor, "admin.add", address, {}, tx);
  });
}

export async function removePlatformAdmin(email: string, actor: Actor) {
  const address = email.trim().toLowerCase();
  if (superAdminEmails().includes(address)) {
    throw new PlatformError(
      "Super admins are set in PLATFORM_ADMIN_EMAILS and can't be removed here.",
    );
  }
  await db.transaction(async (tx) => {
    const removed = await tx
      .delete(platformAdmin)
      .where(eq(platformAdmin.email, address))
      .returning({ email: platformAdmin.email });
    if (!removed.length) throw new PlatformError("That address isn't an admin.");
    await audit(actor, "admin.remove", address, {}, tx);
  });
}
