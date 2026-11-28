import "server-only";

import { eq, inArray, and } from "drizzle-orm";
import { cache } from "react";

import { db } from "@/db";
import { hackathon, siteSetting } from "@/db/schema";
import { parseHomepage, type HomepageConfig } from "@/lib/homepage";

import { audit } from "./audit";
import { PlatformError } from "./errors";

const KEY = "homepage";

export const getHomepageConfig = cache(async () => {
  const row = await db.query.siteSetting.findFirst({ where: eq(siteSetting.key, KEY) });
  return parseHomepage(row?.value);
});

/** Saves the homepage config; every event it names must exist and be published. */
export async function saveHomepageConfig(
  config: HomepageConfig,
  actor: { id: string; email: string },
) {
  const ids = [
    ...new Set([
      ...(config.spotlight.mode === "manual" && config.spotlight.hackathonId
        ? [config.spotlight.hackathonId]
        : []),
      ...(config.featured.mode === "manual" ? config.featured.ids : []),
    ]),
  ];
  if (ids.length) {
    const found = await db
      .select({ id: hackathon.id })
      .from(hackathon)
      .where(and(inArray(hackathon.id, ids), eq(hackathon.status, "published")));
    if (found.length !== ids.length) {
      throw new PlatformError("Only published events can be shown on the homepage.");
    }
  }
  if (config.spotlight.mode === "manual" && !config.spotlight.hackathonId) {
    throw new PlatformError("Pick the spotlight event, or switch it to automatic.");
  }
  if (config.featured.mode === "manual" && !config.featured.ids.length) {
    throw new PlatformError("Pick at least one featured event, or switch to automatic.");
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(siteSetting)
      .values({ key: KEY, value: config, updatedBy: actor.id, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteSetting.key,
        set: { value: config, updatedBy: actor.id, updatedAt: new Date() },
      });
    await audit(actor, "homepage.update", KEY, { config }, tx);
  });
}
