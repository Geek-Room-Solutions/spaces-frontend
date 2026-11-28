import "server-only";

import { and, count, desc, eq, gte, lte } from "drizzle-orm";

import { db } from "@/db";
import { hackathon, organization, registration, user } from "@/db/schema";

/** Headline numbers for the platform admin overview. */
export async function platformOverview() {
  const now = new Date();
  const [[live], [published], [drafts], [orgs], [users], [registrations], waiting] =
    await Promise.all([
      db
        .select({ n: count() })
        .from(hackathon)
        .where(
          and(
            eq(hackathon.status, "published"),
            lte(hackathon.startDate, now),
            gte(hackathon.endDate, now),
          ),
        ),
      db.select({ n: count() }).from(hackathon).where(eq(hackathon.status, "published")),
      db.select({ n: count() }).from(hackathon).where(eq(hackathon.status, "draft")),
      db.select({ n: count() }).from(organization),
      db.select({ n: count() }).from(user),
      db.select({ n: count() }).from(registration),
      db
        .select({
          id: hackathon.id,
          title: hackathon.title,
          organizationName: organization.name,
          submittedAt: hackathon.reviewSubmittedAt,
          banner: hackathon.banner,
        })
        .from(hackathon)
        .innerJoin(organization, eq(organization.id, hackathon.organizationId))
        .where(eq(hackathon.review, "pending"))
        .orderBy(desc(hackathon.reviewSubmittedAt))
        .limit(5),
    ]);
  return {
    live: live?.n ?? 0,
    published: published?.n ?? 0,
    drafts: drafts?.n ?? 0,
    organizations: orgs?.n ?? 0,
    users: users?.n ?? 0,
    registrations: registrations?.n ?? 0,
    waiting,
  };
}
