import { asc, eq } from "drizzle-orm";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  PartyPopper,
  PenLine,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";

import { CopyLink } from "@/components/console/copy-link";
import { Panel, StatCard } from "@/components/console/ui";
import { BannerImage } from "@/components/ui/banner-image";
import { siteConfig } from "@/config/site";
import { db } from "@/db";
import { phase } from "@/db/schema";
import { getEventHealth } from "@/lib/console/health-data";
import { closesIn, formatLongRange, formatStamp } from "@/lib/dates";
import { placeLabel } from "@/lib/location";
import { consolePath } from "@/lib/routes";
import { cn, formatNumber } from "@/lib/utils";
import { requireHackathonAccess } from "@/server/access";
import { getReadiness } from "@/server/console/readiness";
import { getAttention, getDashboardStats, getRecentRegistrations } from "@/server/console/stats";

export default async function HackathonDashboard({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { created } = await searchParams;
  const { hackathon: h } = await requireHackathonAccess(org, id);
  const [stats, readiness, recent, attention, phases, health] = await Promise.all([
    getDashboardStats(h.id),
    getReadiness(h.id),
    getRecentRegistrations(h.id),
    getAttention(h.id),
    db.query.phase.findMany({
      where: eq(phase.hackathonId, h.id),
      orderBy: [asc(phase.startsAt)],
    }),
    getEventHealth(h),
  ]);
  const base = consolePath(org, h.id);
  const now = new Date();
  const publicUrl = `${siteConfig.url}/hackathons/${h.slug}`;
  const live = h.status === "published" && h.startDate <= now && h.endDate >= now;
  const closesAt = h.registrationDeadline ?? h.endDate;

  const relative = (d: Date) => {
    const hours = Math.round(Math.abs(d.getTime() - now.getTime()) / 3_600_000);
    if (hours < 1) return "under an hour";
    if (hours < 48) return `${hours}h`;
    return `${Math.round(hours / 24)} days`;
  };
  const place =
    h.mode === "online"
      ? (h.onlinePlatform ?? "Online")
      : placeLabel({
          mode: h.mode,
          city: h.city,
          venue: h.venue ?? "",
          cityName: h.cityName ?? undefined,
          region: h.region ?? undefined,
          country: h.country ?? undefined,
        });
  const status = live
    ? { dot: "bg-success", label: "Live" }
    : h.status === "published"
      ? {
          dot: h.endDate < now ? "bg-subtle" : "bg-success",
          label: h.endDate < now ? "Ended" : "Published",
        }
      : h.status === "archived"
        ? { dot: "bg-subtle", label: "Archived" }
        : { dot: "bg-amber-400", label: "Draft" };

  // One to-do list: things waiting on you first, then unfinished setup (required before optional).
  const setupLeft = readiness
    .filter((r) => !r.done)
    .sort((a, b) => Number(b.required) - Number(a.required));
  const doneCount = readiness.length - setupLeft.length;

  const current = phases.filter((p) => p.startsAt <= now && p.endsAt >= now);
  const next = phases.filter((p) => p.startsAt > now).slice(0, 2);
  const timeline = [
    ...current.map((p) => ({ p, state: "now" as const })),
    ...next.map((p) => ({ p, state: "next" as const })),
  ];

  return (
    <div className="space-y-6">
      {created ? (
        <div className="border-success/30 bg-success-soft flex items-start gap-3 rounded-xl border px-4 py-3">
          <PartyPopper className="text-success mt-0.5 size-4 shrink-0" />
          <p className="text-paper text-sm">
            Draft created. Work through the to-do list below, then submit it for review in{" "}
            <Link href={`${base}/settings`} className="underline">
              Publish &amp; access
            </Link>
            .
          </p>
        </div>
      ) : null}

      {/* Header: what this event is and when, with the two things you do most. */}
      <header className="border-line flex flex-col gap-5 border-b pb-6 md:flex-row md:items-start">
        <div className="min-w-0 flex-1">
          <p className="text-muted flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
            <span className="text-paper inline-flex items-center gap-1.5 font-medium">
              <span className={cn("size-1.5 rounded-full", status.dot)} />
              {status.label}
            </span>
            <span className="text-line-strong">·</span>
            <span>{formatLongRange(h.startDate.toISOString(), h.endDate.toISOString())}</span>
            <span className="text-line-strong">·</span>
            <span className="capitalize">{place}</span>
          </p>
          <h1 className="text-paper mt-2 text-[26px] leading-tight font-semibold tracking-[-0.025em] break-words">
            {h.title}
          </h1>
          {h.tagline ? <p className="text-muted mt-1 text-sm">{h.tagline}</p> : null}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link
              href={`${base}/content/basics`}
              className="bg-paper text-ink hover:bg-paper/90 inline-flex min-h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium"
            >
              <PenLine className="size-3.5" /> Edit details
            </Link>
            <a
              href={h.status === "published" ? publicUrl : `/preview/${h.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px]"
            >
              {h.status === "published" ? "View page" : "Preview"}
              <ArrowUpRight className="size-3.5" />
            </a>
            {h.status === "published" ? <CopyLink value={publicUrl} /> : null}
          </div>
        </div>
        <Link
          href={`${base}/content/branding`}
          className="group border-line relative hidden aspect-video w-56 shrink-0 overflow-hidden rounded-lg border md:block"
          title="Change cover image"
        >
          <BannerImage src={h.banner} alt="Cover image" sizes="224px" />
        </Link>
      </header>

      {/* Health: dates and links, with a way straight to the details. */}
      <Link
        href={`${base}/health`}
        className={cn(
          "group flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors",
          health.errors
            ? "border-red-500/30 bg-red-500/5 hover:bg-red-500/10"
            : health.warnings
              ? "border-amber-400/25 bg-amber-400/5 hover:bg-amber-400/10"
              : "border-line bg-ink-2 hover:bg-ink-3/60",
        )}
      >
        {health.errors ? (
          <AlertCircle className="size-4 shrink-0 text-red-400" />
        ) : health.warnings ? (
          <AlertTriangle className="size-4 shrink-0 text-amber-300" />
        ) : (
          <ShieldCheck className="text-success size-4 shrink-0" />
        )}
        <span className="text-paper flex-1 text-sm">
          {health.errors
            ? `${health.errors} ${health.errors === 1 ? "problem" : "problems"} with dates or links`
            : health.warnings
              ? `${health.warnings} ${health.warnings === 1 ? "thing" : "things"} to double-check in dates or links`
              : `Dates and ${health.links.length} links look right`}
          {health.errors || health.warnings ? (
            <span className="text-subtle ml-2 hidden text-xs sm:inline">
              {[
                ...health.dates,
                ...health.brokenLinks.map((l) => ({ message: l.verdict!.message })),
              ][0]?.message ?? ""}
            </span>
          ) : null}
        </span>
        <span className="text-muted group-hover:text-paper inline-flex shrink-0 items-center gap-1 text-xs">
          <span className="hidden sm:inline">Health check</span> <ArrowRight className="size-3.5" />
        </span>
      </Link>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Registered"
          value={
            h.capacity
              ? `${formatNumber(stats.participants)} / ${formatNumber(h.capacity)}`
              : formatNumber(stats.participants)
          }
          hint={
            h.registrationsPaused
              ? "Registrations paused"
              : closesAt < now
                ? "Registrations closed"
                : `Closes ${closesIn(closesAt.toISOString(), now).replace(/^closes /i, "")}`
          }
        />
        <StatCard
          label="Teams"
          value={formatNumber(stats.teams)}
          hint={h.participation === "team" ? `Teams of ${h.teamMin}–${h.teamMax}` : "Solo event"}
        />
        <StatCard
          label="Submissions"
          value={formatNumber(stats.submissions)}
          hint={`${stats.submissionRate}% of entries`}
        />
        <StatCard
          label="Page views"
          value={formatNumber(stats.views)}
          hint={`${stats.conversion}% registered`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel
          title="To do"
          description={`${attention.length ? `${attention.length} waiting on you · ` : ""}Setup ${doneCount} of ${readiness.length} done`}
        >
          {attention.length || setupLeft.length ? (
            <ul className="-mx-2 -my-1">
              {attention.map((a) => (
                <li key={a.title}>
                  <Link
                    href={`${base}/${a.href}`}
                    className="group hover:bg-ink-3/60 flex items-center gap-3 rounded-md px-2 py-2 text-sm"
                  >
                    <span className="bg-orange size-1.5 shrink-0 rounded-full" />
                    <span className="text-paper flex-1">{a.title}</span>
                    <ArrowRight className="text-subtle group-hover:text-paper size-3.5" />
                  </Link>
                </li>
              ))}
              {setupLeft.map((item) => (
                <li key={item.label}>
                  <Link
                    href={`${base}/${item.href}`}
                    className="group hover:bg-ink-3/60 flex items-center gap-3 rounded-md px-2 py-2 text-sm"
                  >
                    <Circle className="text-subtle size-3.5 shrink-0" />
                    <span className="text-paper flex-1">{item.label}</span>
                    {item.required ? (
                      <span className="text-orange text-xs">Needed to publish</span>
                    ) : null}
                    <ArrowRight className="text-subtle group-hover:text-paper size-3.5" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted flex items-center gap-2 text-sm">
              <CheckCircle2 className="text-success size-4" /> Nothing waiting. Setup is complete.
            </p>
          )}
          {readiness.length ? (
            <div className="bg-ink-3 mt-4 h-1 overflow-hidden rounded-full" aria-hidden="true">
              <div
                className="bg-success h-full rounded-full"
                style={{ width: `${Math.round((doneCount / readiness.length) * 100)}%` }}
              />
            </div>
          ) : null}
        </Panel>

        <Panel
          title="Timeline"
          actions={
            <Link href={`${base}/phases`} className="text-muted hover:text-paper text-xs">
              Edit
            </Link>
          }
        >
          {timeline.length ? (
            <ol className="space-y-3">
              {timeline.map(({ p, state }) => (
                <li key={p.id} className="flex gap-3">
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      state === "now" ? "bg-success" : "border-line-strong border",
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-paper text-sm font-medium">{p.title}</p>
                    <p className="text-subtle text-xs">
                      {state === "now"
                        ? `Happening now · ends in ${relative(p.endsAt)}`
                        : `${formatStamp(p.startsAt.toISOString())} · in ${relative(p.startsAt)}`}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-muted text-sm">
              {phases.length ? (
                "Every phase has finished."
              ) : (
                <>
                  No phases yet.{" "}
                  <Link href={`${base}/phases`} className="text-paper underline">
                    Add the timeline
                  </Link>
                </>
              )}
            </p>
          )}
        </Panel>
      </div>

      <Panel
        title="Latest registrations"
        actions={
          <Link href={`${base}/participants`} className="text-muted hover:text-paper text-xs">
            View all
          </Link>
        }
      >
        {recent.length ? (
          <ul className="divide-line -my-2 divide-y">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="text-paper block truncate text-sm">{r.name}</span>
                  {r.organisation ? (
                    <span className="text-subtle block truncate text-xs">{r.organisation}</span>
                  ) : null}
                </span>
                <span className="text-subtle shrink-0 text-xs tabular-nums">
                  {formatStamp(r.createdAt.toISOString())}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-sm">
            No registrations yet.{" "}
            {h.status === "published"
              ? "Share the event page to get the first few."
              : "They'll appear here once the event is published."}
          </p>
        )}
      </Panel>
    </div>
  );
}
