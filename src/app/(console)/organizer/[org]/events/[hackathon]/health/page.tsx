import { AlertCircle, AlertTriangle, ArrowUpRight, CheckCircle2, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ConsoleHeader, EmptyState, Panel } from "@/components/console/ui";
import type { Severity } from "@/lib/console/checks";
import type { EventHealth } from "@/lib/api/console/dashboard";
import { consoleGet, hackathonApiPath } from "@/lib/api/console/read";
import { consolePath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { requireHackathonAccess } from "@/server/access";

export const metadata: Metadata = { title: "Health check" };

const ICON = { error: AlertCircle, warning: AlertTriangle, info: Info } as const;
const TONE = {
  error: "text-red-400",
  warning: "text-amber-300",
  info: "text-subtle",
} as const;

function SeverityIcon({ severity }: { severity: Severity }) {
  const Icon = ICON[severity];
  return <Icon className={cn("mt-0.5 size-4 shrink-0", TONE[severity])} aria-label={severity} />;
}

export default async function HealthPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string }>;
  searchParams: Promise<{ links?: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { links: show } = await searchParams;
  const { hackathon: h } = await requireHackathonAccess(org, id);
  const health = await consoleGet<EventHealth>(hackathonApiPath(h.id, "/health"), {
    query: { orgId: org },
    signIn: consolePath(org, id, "health"),
  });
  const base = consolePath(org, h.id);
  const showAll = show === "all";
  const listed = showAll ? health.links : health.brokenLinks;
  const okLinks = health.links.length - health.brokenLinks.length;

  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const summary = [
    health.errors ? plural(health.errors, "problem to fix", "problems to fix") : null,
    health.warnings
      ? plural(health.warnings, "thing to double-check", "things to double-check")
      : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Health check"
        description="Every date and link on this event, checked each time you open this page. Fix the red ones before you publish."
      />

      <div
        className={cn(
          "flex items-center gap-3 rounded-xl border px-4 py-3",
          health.errors
            ? "border-red-500/30 bg-red-500/5"
            : health.warnings
              ? "border-amber-400/25 bg-amber-400/5"
              : "border-success/25 bg-success-soft",
        )}
      >
        {health.errors ? (
          <AlertCircle className="size-5 shrink-0 text-red-400" />
        ) : health.warnings ? (
          <AlertTriangle className="size-5 shrink-0 text-amber-300" />
        ) : (
          <CheckCircle2 className="text-success size-5 shrink-0" />
        )}
        <div className="min-w-0">
          <p className="text-paper text-sm font-semibold">
            {summary ? `${summary[0]!.toUpperCase()}${summary.slice(1)}` : "Everything looks right"}
          </p>
          <p className="text-subtle text-xs">
            {health.dates.length} date {health.dates.length === 1 ? "note" : "notes"} ·{" "}
            {health.links.length} links checked, {okLinks} fine
          </p>
        </div>
      </div>

      <Panel title="Dates" description="Event dates, registration deadline, phases and sessions">
        {health.dates.length ? (
          <ul className="divide-line -my-2 divide-y">
            {health.dates.map((issue) => (
              <li key={issue.message} className="flex items-start gap-3 py-2.5">
                <SeverityIcon severity={issue.severity} />
                <p className="text-paper flex-1 text-sm">{issue.message}</p>
                {issue.fix ? (
                  <Link
                    href={`${base}/${issue.fix}`}
                    className="text-muted hover:text-paper hover:bg-ink-3 shrink-0 rounded-md px-2 py-1 text-xs"
                  >
                    Fix
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted flex items-center gap-2 text-sm">
            <CheckCircle2 className="text-success size-4" /> Dates are consistent.
          </p>
        )}
      </Panel>

      <Panel
        title="Links"
        description="Registration and community links, sponsors, resources, sessions, people and links in your page text"
        actions={
          health.links.length ? (
            <div className="border-line flex rounded-md border p-0.5 text-xs">
              {[
                { key: "problems", label: `Problems (${health.brokenLinks.length})`, href: "?" },
                { key: "all", label: `All (${health.links.length})`, href: "?links=all" },
              ].map((tab) => {
                const on = (tab.key === "all") === showAll;
                return (
                  <Link
                    key={tab.key}
                    href={tab.href}
                    scroll={false}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "rounded px-2.5 py-1",
                      on ? "bg-ink-3 text-paper" : "text-subtle hover:text-paper",
                    )}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </div>
          ) : null
        }
      >
        {!health.links.length ? (
          <EmptyState title="No links yet">
            Add a registration or community link in{" "}
            <Link href={`${base}/content/basics`} className="text-paper underline">
              Basics
            </Link>
            .
          </EmptyState>
        ) : listed.length ? (
          <ul className="divide-line -my-2 divide-y">
            {listed.map((link, i) => (
              <li key={`${link.label}-${link.url}-${i}`} className="flex items-start gap-3 py-2.5">
                {link.verdict ? (
                  <SeverityIcon severity={link.verdict.severity} />
                ) : (
                  <CheckCircle2 className="text-success mt-0.5 size-4 shrink-0" aria-label="ok" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-paper text-sm">{link.label}</p>
                  <p className="text-subtle truncate text-xs">{link.url}</p>
                  {link.verdict ? (
                    <p className={cn("mt-0.5 text-xs", TONE[link.verdict.severity])}>
                      {link.verdict.message}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {link.kind === "url" && link.verdict?.severity !== "error" ? (
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted hover:text-paper hover:bg-ink-3 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs"
                    >
                      Open <ArrowUpRight className="size-3" />
                    </a>
                  ) : null}
                  <Link
                    href={`${base}/${link.fix}`}
                    className="text-muted hover:text-paper hover:bg-ink-3 rounded-md px-2 py-1 text-xs"
                  >
                    Edit
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted flex items-center gap-2 text-sm">
            <CheckCircle2 className="text-success size-4" /> All {health.links.length} links are
            well-formed. Use “All” to open and spot-check them.
          </p>
        )}
      </Panel>

      <p className="text-subtle text-xs">
        Links are checked for format (missing https://, typos, local addresses, Google edit links).
        Whether each page actually loads can only be confirmed by opening it.
      </p>
    </div>
  );
}
