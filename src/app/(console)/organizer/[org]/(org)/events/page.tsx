import { Download, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ConsoleHackathonCard } from "@/components/console/hackathon-card";
import { ConsoleHeader, EmptyState } from "@/components/console/ui";
import { ButtonLink } from "@/components/ui/button";
import { consolePath, orgPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { OrgEvents } from "@/lib/api/console/orgs";
import { consoleGet, orgApiPath } from "@/lib/api/console/read";
import { atLeast, requireOrgAccess } from "@/server/access";

export const metadata: Metadata = { title: "Events" };

const TABS = [
  { value: "all", label: "All" },
  { value: "live", label: "Live" },
  { value: "draft", label: "Drafts" },
  { value: "past", label: "Past" },
  { value: "archived", label: "Archived" },
] as const;

type Tab = (typeof TABS)[number]["value"];

/** Live = published and not over yet; past = published and finished. */
function tabOf(h: { status: string; endDate: Date }, now: Date): Exclude<Tab, "all"> {
  if (h.status === "draft") return "draft";
  if (h.status === "archived") return "archived";
  return h.endDate >= now ? "live" : "past";
}

export default async function OrgHackathonsPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { org: orgId } = await params;
  const { status } = await searchParams;
  const { org, role, limited } = await requireOrgAccess(orgId, "collaborator");
  const { hackathons } = await consoleGet<OrgEvents>(orgApiPath(org.id, "/events"), {
    signIn: orgPath(org.id, "events"),
  });
  const now = new Date();
  const current = TABS.find((t) => t.value === status)?.value ?? "all";
  const count = (tab: Tab) =>
    tab === "all" ? hackathons.length : hackathons.filter((h) => tabOf(h, now) === tab).length;
  const shown =
    current === "all" ? hackathons : hackathons.filter((h) => tabOf(h, now) === current);
  const canCreate = atLeast(role, "admin");
  const base = orgPath(org.id, "events");

  return (
    <div className="space-y-8">
      <ConsoleHeader
        title="Events"
        description={
          limited
            ? `The events ${org.name} shared with you. You have limited access, so the rest of the organization's events stay private.`
            : `Every event in ${org.name}'s bucket, live or past. Open one to run registrations, teams, submissions and judging.`
        }
        actions={
          canCreate ? (
            <>
              <ButtonLink href={`${base}/import`} variant="ghost" size="sm">
                <Download className="size-3.5" /> Import event
              </ButtonLink>
              <ButtonLink href={`${base}/new`} variant="accent" size="sm">
                <Plus className="size-3.5" /> New event
              </ButtonLink>
            </>
          ) : null
        }
      />

      <nav aria-label="Filter by status" className="border-line flex gap-6 border-b">
        {TABS.map((t) => {
          const n = count(t.value);
          return (
            <Link
              key={t.value}
              href={t.value === "all" ? base : `${base}?status=${t.value}`}
              aria-current={current === t.value ? "page" : undefined}
              className={cn(
                "-mb-px border-b-2 pb-3 text-sm transition-colors",
                current === t.value
                  ? "border-orange text-paper"
                  : "text-subtle hover:text-paper border-transparent",
              )}
            >
              {t.label} <span className="text-subtle font-mono text-[11px]">{n}</span>
            </Link>
          );
        })}
      </nav>

      {shown.length ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {shown.map((h) => (
            <li key={h.id}>
              <ConsoleHackathonCard href={consolePath(org.id, h.id)} h={h} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={hackathons.length ? "Nothing here" : "No events yet"}>
          {canCreate && !hackathons.length ? (
            <ButtonLink href={`${base}/new`} variant="accent" size="sm" className="mt-4">
              Create your first event
            </ButtonLink>
          ) : null}
        </EmptyState>
      )}
    </div>
  );
}
