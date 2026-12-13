import {
  ArrowRight,
  CalendarDays,
  Eye,
  FileText,
  Fingerprint,
  Globe,
  Lock,
  Plus,
  Settings,
  UserRound,
  Users,
  Zap,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EventSlider } from "@/components/console/event-slider";
import { ConsoleHackathonCard } from "@/components/console/hackathon-card";
import { OrgAvatar } from "@/components/console/org-sidebar";
import { EmptyState, Panel, StatCard } from "@/components/console/ui";
import { CountryList, WorldMap } from "@/components/console/world-map";
import { ButtonLink } from "@/components/ui/button";
import { consolePath, orgPath } from "@/lib/routes";
import { formatNumber } from "@/lib/utils";
import type { OrgOverview } from "@/lib/api/console/orgs";
import { consoleGet, orgApiPath } from "@/lib/api/console/read";
import { atLeast, getOrgAccess, requireOrgAccess } from "@/server/access";

type Params = { org: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const access = await getOrgAccess((await params).org);
  return { title: access?.org.name ?? "Organization" };
}

export default async function OrganizationOverview({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ denied?: string }>;
}) {
  const { org: orgId } = await params;
  const { denied } = await searchParams;
  const { org, role, limited } = await requireOrgAccess(orgId, "collaborator");
  const { stats, hackathons, reach } = await consoleGet<OrgOverview>(
    orgApiPath(org.id, "/overview"),
    { signIn: orgPath(org.id) },
  );
  const reachKnown = reach ? reach.countries.filter((c) => c.code) : [];
  const reachTotal = reachKnown.reduce((n, c) => n + c.value, 0);
  const canAdmin = atLeast(role, "admin");
  // Only events that are live and not over yet; everything else lives on the Events page.
  const now = new Date();
  const live = hackathons
    .filter((h) => h.status === "published" && h.endDate >= now)
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

  const links = limited
    ? [
        {
          title: "Events",
          text: `The ${hackathons.length === 1 ? "event" : "events"} ${org.name} shared with you`,
          href: orgPath(org.id, "events"),
          Icon: Zap,
        },
      ]
    : [
        {
          title: "Events",
          text: "Create, publish and run every event, live or past",
          href: orgPath(org.id, "events"),
          Icon: Zap,
        },
        {
          title: "User management",
          text: "Members, roles and who handles what",
          href: orgPath(org.id, "users"),
          Icon: Users,
        },
        {
          title: "Organization settings",
          text: "Profile, logo and danger zone",
          href: orgPath(org.id, "settings"),
          Icon: Settings,
        },
      ];

  return (
    <div className="space-y-8">
      {denied ? (
        <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {limited
            ? `That page is only for ${org.name} members.`
            : `You need a higher role in ${org.name} for that page.`}
        </p>
      ) : null}

      {limited ? (
        <div className="border-orange/30 bg-orange-soft flex items-start gap-3 rounded-xl border px-4 py-3 text-sm">
          <Lock className="text-orange mt-0.5 size-4 shrink-0" />
          <p className="text-muted">
            <span className="text-paper font-medium">Limited access.</span> {org.name} shared{" "}
            {hackathons.length === 1 ? "one event" : `${formatNumber(hackathons.length)} events`}{" "}
            with you, so you see only {hackathons.length === 1 ? "that event" : "those"} and{" "}
            {hackathons.length === 1 ? "its" : "their"} numbers here. The rest of the organization
            stays private.
          </p>
        </div>
      ) : null}

      <section className="border-line bg-ink-2 flex flex-col gap-6 rounded-xl border p-6 sm:flex-row sm:items-center sm:p-8">
        <OrgAvatar name={org.name} logo={org.logo} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-paper text-2xl font-semibold tracking-[-0.02em]">{org.name}</h1>
          <p className="text-muted mt-2 max-w-3xl text-sm">
            {org.description ??
              (limited ? "" : "Add a short description in settings so your team knows the org.")}
          </p>
          <dl className="text-subtle mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5" />
              <dt className="sr-only">Created</dt>
              <dd>
                Created on{" "}
                {org.createdAt.toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  timeZone: "Asia/Kolkata",
                })}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Fingerprint className="size-3.5" />
              <dt className="sr-only">Organization id</dt>
              <dd className="font-mono">{org.id}</dd>
            </div>
            {org.website ? (
              <div className="flex items-center gap-1.5">
                <Globe className="size-3.5" />
                <dt className="sr-only">Website</dt>
                <dd>
                  <a
                    href={org.website}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-paper underline underline-offset-4"
                  >
                    {org.website.replace(/^https?:\/\//, "")}
                  </a>
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
        {canAdmin ? (
          <ButtonLink href={orgPath(org.id, "events/new")} variant="accent" size="sm">
            <Plus className="size-3.5" /> New event
          </ButtonLink>
        ) : null}
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Events"
          value={formatNumber(stats.hackathons)}
          hint={`${stats.live} live · ${stats.drafts} in draft · ${stats.past} past`}
          icon={<Zap className="size-5" />}
        />
        <StatCard
          label="Participants"
          value={formatNumber(stats.participants)}
          hint={`${formatNumber(stats.teams)} ${stats.teams === 1 ? "team" : "teams"}`}
          icon={<UserRound className="size-5" />}
        />
        <StatCard
          label="Submissions"
          value={formatNumber(stats.submissions)}
          hint="Across every round"
          icon={<FileText className="size-5" />}
        />
        <StatCard
          label="Impressions"
          value={formatNumber(stats.views)}
          hint={`${formatNumber(stats.visitors ?? 0)} unique ${stats.visitors === 1 ? "visitor" : "visitors"}`}
          icon={<Eye className="size-5" />}
        />
      </div>

      <div className={limited ? "grid grid-cols-1 gap-4" : "grid grid-cols-1 gap-4 md:grid-cols-3"}>
        {links.map(({ title, text, href, Icon }) => (
          <Link
            key={title}
            href={href}
            className="group border-line bg-ink-2 hover:border-orange/50 flex items-center gap-4 rounded-xl border p-5 transition-colors"
          >
            <span className="bg-ink-3 text-orange grid size-11 shrink-0 place-items-center rounded-xl">
              <Icon className="size-5" strokeWidth={1.75} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="text-paper block font-semibold">{title}</span>
              <span className="text-subtle block text-xs">{text}</span>
            </span>
            <ArrowRight className="text-subtle group-hover:text-orange size-4 shrink-0 transition-colors" />
          </Link>
        ))}
      </div>

      {reach ? (
        <Panel
          title="Where your builders are"
          description={`Unique builders across ${reach.global} global and ${reach.country} country ${reach.country === 1 ? "event" : "events"} · ${reachKnown.length} ${reachKnown.length === 1 ? "country" : "countries"}`}
        >
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
            <WorldMap counts={reach.countries} />
            <CountryList counts={reach.countries} total={reachTotal} />
          </div>
        </Panel>
      ) : null}

      <section>
        <h2 className="text-subtle flex items-center gap-2 text-xs font-medium">
          <span className="bg-success size-1.5 animate-pulse rounded-full" /> Live now ·{" "}
          {live.length}
        </h2>
        <div className="mt-4">
          {live.length ? (
            <EventSlider label="Live events" arrows={live.length > 3}>
              {live.map((h) => (
                <li key={h.id} className="w-[min(22rem,82vw)] shrink-0 snap-start">
                  <ConsoleHackathonCard href={consolePath(org.id, h.id)} h={h} />
                </li>
              ))}
            </EventSlider>
          ) : (
            <EmptyState title="Nothing live right now">
              <Link href={orgPath(org.id, "events")} className="text-orange">
                See all events
              </Link>
            </EmptyState>
          )}
        </div>
      </section>
    </div>
  );
}
