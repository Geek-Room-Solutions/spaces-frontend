import "server-only";

import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { hackathonPerson, phase, resource, sideEvent, sponsor } from "@/db/schema";

import {
  checkEventDates,
  checkLinks,
  linksInText,
  type CheckedLink,
  type Issue,
  type LinkRef,
} from "./checks";

type EventRow = {
  id: string;
  status: "draft" | "published" | "archived";
  startDate: Date;
  endDate: Date;
  registrationDeadline: Date | null;
  externalUrl: string | null;
  communityUrl: string | null;
  contactEmail: string | null;
  content: unknown;
};

export type EventHealth = {
  dates: Issue[];
  links: CheckedLink[];
  /** Links with a problem, errors first. */
  brokenLinks: CheckedLink[];
  errors: number;
  warnings: number;
};

/** Reads everything an event links to or schedules and runs the console checks over it. */
export async function getEventHealth(h: EventRow, now = new Date()): Promise<EventHealth> {
  const [phases, sessions, resources, sponsors, people] = await Promise.all([
    db.query.phase.findMany({ where: eq(phase.hackathonId, h.id), orderBy: [asc(phase.startsAt)] }),
    db.query.sideEvent.findMany({ where: eq(sideEvent.hackathonId, h.id) }),
    db.query.resource.findMany({ where: eq(resource.hackathonId, h.id) }),
    db.query.sponsor.findMany({ where: eq(sponsor.hackathonId, h.id) }),
    db.query.hackathonPerson.findMany({ where: eq(hackathonPerson.hackathonId, h.id) }),
  ]);

  const dates = checkEventDates(
    {
      status: h.status,
      startDate: h.startDate,
      endDate: h.endDate,
      registrationDeadline: h.registrationDeadline,
      phases: phases.map((p) => ({ title: p.title, startsAt: p.startsAt, endsAt: p.endsAt })),
      sideEvents: sessions.map((s) => ({ title: s.title, startsAt: s.startsAt, endsAt: s.endsAt })),
    },
    now,
  );

  const refs: LinkRef[] = [];
  const add = (
    url: string | null | undefined,
    label: string,
    fix: string,
    kind: LinkRef["kind"] = "url",
  ) => {
    if (url?.trim()) refs.push({ url: url.trim(), label, fix, kind });
  };
  add(h.externalUrl, "Registration link", "content/basics");
  add(h.communityUrl, "Community link", "content/basics");
  add(h.contactEmail, "Contact email", "content/basics", "email");
  for (const r of resources) add(r.url, `Resource · ${r.title}`, "resources");
  for (const s of sponsors) add(s.url, `Sponsor · ${s.name}`, "content/sponsors");
  for (const s of sessions) add(s.link, `Session · ${s.title}`, "events");
  for (const p of people)
    add(
      p.linkedinUrl,
      `${p.kind[0]!.toUpperCase()}${p.kind.slice(1)} · ${p.name}`,
      `people/${p.kind}`,
    );
  for (const url of linksInText(h.content)) add(url, "Link in page text", "content/page");

  const links = checkLinks(refs);
  const rank = { error: 0, warning: 1, info: 2 } as const;
  const brokenLinks = links
    .filter((l) => l.verdict && l.verdict.severity !== "info")
    .sort((a, b) => rank[a.verdict!.severity] - rank[b.verdict!.severity]);

  const all = [...dates.map((d) => d.severity), ...brokenLinks.map((l) => l.verdict!.severity)];
  return {
    dates,
    links,
    brokenLinks,
    errors: all.filter((s) => s === "error").length,
    warnings: all.filter((s) => s === "warning").length,
  };
}
