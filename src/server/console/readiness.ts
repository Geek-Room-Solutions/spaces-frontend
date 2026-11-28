import "server-only";

import { and, count, eq } from "drizzle-orm";

import { db } from "@/db";
import { hackathon, hackathonPerson, phase, prize } from "@/db/schema";

export type ReadinessItem = { label: string; done: boolean; required: boolean; href: string };

/** Checklist shown on the dashboard; required items gate publishing. */
export async function getReadiness(hackathonId: string): Promise<ReadinessItem[]> {
  const h = await db.query.hackathon.findFirst({ where: eq(hackathon.id, hackathonId) });
  if (!h) return [];
  const [[phases], [prizes], [judges]] = await Promise.all([
    db.select({ value: count() }).from(phase).where(eq(phase.hackathonId, hackathonId)),
    db.select({ value: count() }).from(prize).where(eq(prize.hackathonId, hackathonId)),
    db
      .select({ value: count() })
      .from(hackathonPerson)
      .where(and(eq(hackathonPerson.hackathonId, hackathonId), eq(hackathonPerson.kind, "judge"))),
  ]);
  return [
    {
      label: "Name and dates set",
      done: !!h.title && h.endDate > h.startDate,
      required: true,
      href: "content/basics",
    },
    {
      label: "Overview written",
      done: h.content.overview.length > 0,
      required: true,
      href: "content/page",
    },
    {
      label: "At least one phase in the timeline",
      done: (phases?.value ?? 0) > 0,
      required: true,
      href: "phases",
    },
    {
      label: "Cover image uploaded",
      done: h.banner !== "/images/home/network.jpg",
      required: false,
      href: "content/branding",
    },
    { label: "Tagline added", done: h.tagline.length > 0, required: false, href: "content/basics" },
    {
      label: "Highlights listed",
      done: h.content.highlights.length > 0,
      required: false,
      href: "content/page",
    },
    {
      label: "Rules published",
      done: (h.content.rules?.length ?? 0) > 0,
      required: false,
      href: "content/rules",
    },
    { label: "Support email set", done: !!h.contactEmail, required: false, href: "content/basics" },
    {
      label: "Prizes listed",
      done: (prizes?.value ?? 0) > 0,
      required: false,
      href: "content/prizes",
    },
    {
      label: "Judges added",
      done: (judges?.value ?? 0) > 0,
      required: false,
      href: "people/judge",
    },
  ];
}
