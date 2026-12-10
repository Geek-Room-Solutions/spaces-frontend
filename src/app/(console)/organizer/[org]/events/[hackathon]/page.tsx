import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Circle,
  Eye,
  FileText,
  PartyPopper,
  Pencil,
  PenLine,
  MousePointerClick,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";
import Link from "next/link";

import { CopyLink } from "@/components/console/copy-link";
import { MetricTile } from "@/components/console/metric-tile";
import { Panel } from "@/components/console/ui";
import { Donut } from "@/components/console/viz";
import { BannerImage } from "@/components/ui/banner-image";
import { consoleGet, hackathonApiPath } from "@/lib/api/console/read";
import type { DashboardData } from "@/lib/api/console/dashboard";
import { closesIn, formatDay, formatLongRange, formatStamp } from "@/lib/dates";
import { placeLabel } from "@/lib/location";
import { consolePath } from "@/lib/routes";
import { cn, formatNumber } from "@/lib/utils";
import { requireHackathonAccess } from "@/server/access";

export default async function HackathonDashboard({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; hackathon: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { created } = await searchParams;
  await requireHackathonAccess(org, id);
  const {
    hackathon: h,
    stats,
    readiness,
    recent,
    attention,
    phases,
    health,
    publicUrl,
  } = await consoleGet<DashboardData>(hackathonApiPath(id, "/dashboard"), {
    query: { orgId: org },
    signIn: consolePath(org, id),
  });
  const base = consolePath(org, h.id);
  const now = new Date();
  const live = h.status === "published" && h.startDate <= now && h.endDate >= now;
  const closesAt = h.registrationDeadline ?? h.endDate;
  // Conversion is out of unique visitors once they're counted; older events use page views.
  // (`?? 0` keeps the page working against an API from before visitor tracking.)
  const visitors = stats.visitors ?? 0;
  const tracked = visitors > 0;
  const reach = tracked ? visitors : stats.views;
  const converted = tracked
    ? Math.min(reach, Math.round((stats.conversion / 100) * reach))
    : Math.min(stats.participants, stats.views);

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

      {/* Hero: what this event is and when, with the cover and the things you do most. */}
      <header className="border-line relative overflow-hidden rounded-3xl border">
        <div
          aria-hidden="true"
          className="from-orange/25 via-orange/[0.07] absolute inset-0 bg-gradient-to-br to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 [background-image:linear-gradient(var(--color-line)_1px,transparent_1px),linear-gradient(90deg,var(--color-line)_1px,transparent_1px)] [mask-image:linear-gradient(to_right,black,transparent_85%)] [background-size:44px_44px] opacity-60"
        />
        <div className="relative flex flex-col gap-6 p-6 md:flex-row md:items-center md:p-8">
          <div className="min-w-0 flex-1">
            <span className="border-line bg-ink-2/70 text-paper inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur">
              <span className={cn("size-1.5 rounded-full", status.dot)} />
              {status.label}
            </span>
            <h1 className="text-paper mt-4 text-[clamp(1.75rem,3.4vw,2.6rem)] leading-[1.05] font-semibold tracking-[-0.035em] break-words">
              {h.title}
            </h1>
            {h.tagline ? <p className="text-muted mt-2 text-base">{h.tagline}</p> : null}
            <p className="text-subtle mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
              <span>{formatLongRange(h.startDate.toISOString(), h.endDate.toISOString())}</span>
              <span className="text-line-strong">·</span>
              <span className="capitalize">{place}</span>
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Link
                href={`${base}/content/basics`}
                className="bg-paper text-ink hover:bg-paper/90 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-medium"
              >
                <PenLine className="size-3.5" /> Edit details
              </Link>
              <a
                href={h.status === "published" ? publicUrl : `/preview/${h.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="border-line-strong bg-ink-2/60 text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3.5 text-[13px] backdrop-blur"
              >
                {h.status === "published" ? "View page" : "Preview"}
                <ArrowUpRight className="size-3.5" />
              </a>
              {h.status === "published" ? <CopyLink value={publicUrl} /> : null}
            </div>
          </div>
          <Link
            href={`${base}/content/branding`}
            className="group border-line-strong bg-ink-2 relative block aspect-video w-full shrink-0 overflow-hidden rounded-2xl border p-1.5 shadow-xl md:w-[22rem] xl:w-[26rem]"
            title="Change cover image"
          >
            <span className="relative block size-full overflow-hidden rounded-xl">
              <BannerImage
                src={h.banner}
                alt="Cover image"
                sizes="(min-width: 1280px) 416px, (min-width: 768px) 352px, 100vw"
              />
            </span>
            <span className="bg-ink/70 text-paper absolute right-3 bottom-3 grid size-9 place-items-center rounded-full backdrop-blur transition-transform group-hover:scale-110">
              <Pencil className="size-4" />
              <span className="sr-only">Change cover image</span>
            </span>
          </Link>
        </div>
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

      {/* Headline numbers, a way into analytics, and the two rates that matter most. */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <MetricTile
            icon={<Eye />}
            label="Impressions"
            value={formatNumber(stats.views)}
            hint="Event page opens"
          />
          <MetricTile
            icon={<MousePointerClick />}
            label="Unique visitors"
            value={formatNumber(visitors)}
            hint={
              stats.trackedSince ? `Since ${formatDay(stats.trackedSince)}` : "From the next visit"
            }
          />
          <MetricTile
            icon={<UserRound />}
            label="Participants"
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
          <MetricTile
            icon={<UsersRound />}
            label="Teams"
            value={formatNumber(stats.teams)}
            hint={h.participation === "team" ? `Teams of ${h.teamMin}–${h.teamMax}` : "Solo event"}
          />
          <MetricTile
            icon={<FileText />}
            label="Submissions"
            value={formatNumber(stats.submissions)}
            hint="Across all rounds"
          />
          <Link
            href={`${base}/analytics`}
            className="group border-line bg-ink-2 hover:bg-ink-3/60 flex items-center gap-4 rounded-2xl border px-5 py-4 transition-colors"
          >
            <span className="bg-ink-3 text-paper grid size-11 shrink-0 place-items-center rounded-xl">
              <BarChart3 className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="text-paper block font-semibold">View full analytics</span>
              <span className="text-subtle block text-sm">
                Traffic, activity, demographics, funnel &amp; more
              </span>
            </span>
            <ArrowRight className="text-muted group-hover:text-paper size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="border-line bg-ink-2 rounded-2xl border p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-subtle text-[11px] font-semibold tracking-[0.08em] uppercase">
                  Conversion rate
                </p>
                <p className="text-muted mt-0.5 text-xs">
                  {tracked ? "Unique visitors who registered" : "Participants from page views"}
                </p>
              </div>
              <p className="text-paper text-2xl font-semibold tracking-[-0.03em] tabular-nums">
                {stats.conversion}%
              </p>
            </div>
            <div className="mt-4">
              <Donut
                size={150}
                centerLabel={tracked ? "visitors" : "views"}
                slices={[
                  { label: "Registered", value: converted },
                  {
                    label: "Didn't register",
                    value: Math.max(0, reach - converted),
                    color: "var(--viz-muted)",
                  },
                ]}
              />
            </div>
          </div>
          <div className="border-line bg-ink-2 rounded-2xl border p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-subtle text-[11px] font-semibold tracking-[0.08em] uppercase">
                  Submission rate
                </p>
                <p className="text-muted mt-0.5 text-xs">
                  {h.participation === "team" ? "Teams and solo builders" : "Participants"} who
                  submitted
                </p>
              </div>
              <p className="text-paper text-2xl font-semibold tracking-[-0.03em] tabular-nums">
                {stats.entries
                  ? Math.round(
                      (Math.min(stats.submittedEntries, stats.entries) / stats.entries) * 100,
                    )
                  : 0}
                %
              </p>
            </div>
            <div className="mt-4">
              <Donut
                size={150}
                centerLabel="entries"
                slices={[
                  {
                    label: "Submitted",
                    value: Math.min(stats.submittedEntries, stats.entries),
                    color: "var(--viz-2)",
                  },
                  {
                    label: "Not submitted",
                    value: Math.max(0, stats.entries - stats.submittedEntries),
                    color: "var(--viz-muted)",
                  },
                ]}
              />
            </div>
          </div>
        </div>
      </section>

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
