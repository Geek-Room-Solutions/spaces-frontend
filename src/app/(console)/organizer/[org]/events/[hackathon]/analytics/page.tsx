import { Eye, FileText, MousePointerClick, UserRound, UsersRound } from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { Funnel, HBars } from "@/components/console/charts";
import { MetricTile } from "@/components/console/metric-tile";
import { ReportPdfButton } from "@/components/console/report-pdf-button";
import { ConsoleHeader, Panel } from "@/components/console/ui";
import { ActivityTimeline, Columns, Donut, Timeline } from "@/components/console/viz";
import { foldSlices } from "@/lib/console/viz";
import { CountryList, WorldMap } from "@/components/console/world-map";
import { countryName } from "@/lib/countries";
import { formatDay } from "@/lib/dates";
import { formatNumber } from "@/lib/utils";
import type { AnalyticsData } from "@/lib/api/console/dashboard";
import { consoleGet, hackathonApiPath } from "@/lib/api/console/read";
import { consolePath } from "@/lib/routes";
import { GENDERS, PARTICIPANT_ROLES } from "@/lib/validation/registration";
import { requireHackathonAccess } from "@/server/access";

const ROLE: Record<string, string> = Object.fromEntries(
  PARTICIPANT_ROLES.map((r) => [r.value, r.label]),
);
const GENDER: Record<string, string> = {
  ...Object.fromEntries(GENDERS.map((g) => [g.value, g.label])),
  unspecified: "Not specified",
};

const share = (n: number, of: number) => (of ? Math.round((n / of) * 1000) / 10 : 0);

export default async function AnalyticsPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  await requireHackathonAccess(org, id);
  // Country events show that country's cities; global ones the profile cities.
  const {
    hackathon: h,
    home,
    stats,
    breakdowns,
    funnel,
    sizes,
    cities,
    countries,
    activity,
    // Defaults keep the page working against an API from before visitor tracking.
    traffic = [],
    demographics: d,
  } = await consoleGet<AnalyticsData>(hackathonApiPath(id, "/analytics"), {
    query: { orgId: org },
    signIn: consolePath(org, id, "analytics"),
  });
  const known = countries.filter((c) => c.code);
  const withCountry = known.reduce((n, c) => n + c.value, 0);
  const inHome = home ? (known.find((c) => c.code === home)?.value ?? 0) : 0;
  const homeName = countryName(home) ?? "the event country";
  const teamEvent = h.participation === "team";

  const last7 = activity.slice(-7).reduce((a, x) => a + x.participants, 0);
  const prev7 = activity.slice(-14, -7).reduce((a, x) => a + x.participants, 0);
  const trend = prev7 ? Math.round(((last7 - prev7) / prev7) * 100) : null;
  const peak = activity.reduce<(typeof activity)[number] | null>(
    (best, x) => (!best || x.participants > best.participants ? x : best),
    null,
  );

  // Page traffic: impressions and the people behind them, with the registrations they led to.
  // (Colours are the --viz-* tokens; viz.tsx is a client module, so its VIZ array can't be
  // read here on the server.)
  const trafficSeries = [
    { key: "views", label: "Impressions", color: "var(--viz-1)" },
    { key: "visitors", label: "Unique visitors", color: "var(--viz-2)" },
    { key: "registered", label: "Registered", color: "var(--viz-3)" },
  ] as const;
  const busiest = traffic.reduce<(typeof traffic)[number] | null>(
    (best, x) => (!best || x.visitors > best.visitors ? x : best),
    null,
  );
  const since = stats.trackedSince ? formatDay(stats.trackedSince) : null;

  const genders = foldSlices(
    d.genders.map((g) => ({ label: GENDER[g.key] ?? g.key, value: g.value })),
  );
  const roles = foldSlices(
    breakdowns.roles.map((r) => ({ label: ROLE[r.key] ?? r.key, value: r.value })),
  );
  const topRole = roles[0];
  const review = [
    { label: "Selected", value: stats.review.approved ?? 0 },
    { label: "Pending", value: stats.review.pending ?? 0 },
    { label: "Rejected", value: stats.review.rejected ?? 0 },
  ];
  const topYears = [...d.years].sort((a, b) => b.value - a.value).slice(0, 2);
  const dateShort = (day: string) =>
    new Date(`${day}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  const generated = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  return (
    <div data-report className="space-y-6">
      {/* The PDF's cover line: only printed. */}
      <div className="border-line hidden items-center justify-between gap-6 border-b pb-5 print:flex">
        <div className="flex items-center gap-3">
          <LogoMark className="h-8" />
          <div>
            <p className="text-paper text-[15px] font-semibold">Spaces by Geek Room</p>
            <p className="text-subtle text-xs">spaces.geekroom.co.in</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-paper text-xl font-semibold tracking-[-0.02em]">{h.title}</p>
          <p className="text-subtle text-xs">Analytics report · {generated}</p>
        </div>
      </div>
      <ConsoleHeader
        title="Analytics"
        actions={<ReportPdfButton fileName={`${h.title} analytics, ${generated}`} />}
        description={
          home
            ? `Who's registering, when, and how far they get. This event is for builders in ${homeName}.`
            : "Who's registering, when, and how far they get. This event is open worldwide."
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5 print:grid-cols-5">
        <MetricTile
          icon={<Eye />}
          label="Impressions"
          value={formatNumber(stats.views)}
          hint="Event page opens"
        />
        <MetricTile
          icon={<MousePointerClick />}
          label="Unique visitors"
          value={formatNumber(stats.visitors ?? 0)}
          hint={since ? `${stats.conversion}% registered` : "From the next visit"}
        />
        <MetricTile
          icon={<UserRound />}
          label="Participants"
          value={formatNumber(stats.participants)}
          hint={
            trend === null
              ? `${formatNumber(last7)} in the last 7 days`
              : `${trend >= 0 ? "▲" : "▼"} ${Math.abs(trend)}% vs the week before`
          }
        />
        <MetricTile
          icon={<UsersRound />}
          label="Teams"
          value={formatNumber(stats.teams)}
          hint={teamEvent ? `Teams of ${h.teamMin}–${h.teamMax}` : "Solo event"}
        />
        <MetricTile
          icon={<FileText />}
          label="Submissions"
          value={formatNumber(stats.submissions)}
          hint={`${stats.submissionRate}% of entries`}
        />
      </div>

      <Panel
        title="Event page traffic"
        description={
          since
            ? busiest?.visitors
              ? `Impressions and unique visitors per day since ${since} · busiest day ${dateShort(busiest.day)} with ${formatNumber(busiest.visitors)} visitors`
              : `Impressions and unique visitors per day since ${since}`
            : "Impressions and unique visitors per day appear here from the next visit to the event page"
        }
      >
        <Timeline
          data={traffic}
          series={trafficSeries}
          label="Impressions, unique visitors and registrations per day"
        />
      </Panel>

      <Panel
        title="Activity timeline"
        description={
          peak?.participants
            ? `New sign-ups per day · best day ${dateShort(peak.day)} with ${peak.participants}`
            : "New sign-ups, teams and submissions per day"
        }
      >
        <ActivityTimeline data={activity} teams={teamEvent} />
      </Panel>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4 print:grid-cols-4">
        <Panel
          title="Gender split"
          description={`All ${formatNumber(stats.participants)} participants`}
        >
          <Donut slices={genders} centerLabel="participants" />
        </Panel>
        <Panel
          title="Profile type"
          description={
            topRole?.value
              ? `${topRole.label} lead with ${share(topRole.value, stats.participants)}%`
              : "How builders describe themselves"
          }
        >
          <Donut slices={roles} centerLabel="participants" />
        </Panel>
        {teamEvent ? (
          <Panel
            title="Team formation"
            description={`${share(d.inTeam, d.inTeam + d.solo)}% are in a team`}
          >
            <Donut
              slices={[
                { label: "In a team", value: d.inTeam },
                { label: "No team", value: d.solo, color: "var(--viz-muted)" },
              ]}
              centerLabel="participants"
            />
          </Panel>
        ) : null}
        <Panel
          title="Review status"
          description={`${share(review[0]!.value, stats.participants)}% selected so far`}
        >
          <Donut
            slices={[
              { ...review[0]!, color: "var(--viz-3)" },
              { ...review[1]!, color: "var(--viz-2)" },
              { ...review[2]!, color: "var(--viz-muted)" },
            ]}
            centerLabel="reviewed"
          />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 print:grid-cols-2">
        <Panel
          title="Graduation year"
          description={
            topYears.length
              ? `${topYears.map((y) => y.key).join(" & ")} graduates are most active`
              : "From the graduation year students give"
          }
        >
          <Columns rows={d.years} empty="No graduation years given yet" />
        </Panel>
        <Panel
          title="Working professionals"
          description={
            d.jobTitles[0] ? `Most common role: ${d.jobTitles[0].key}` : "Job titles on profiles"
          }
        >
          <HBars rows={d.jobTitles} empty="No job titles on profiles yet" />
        </Panel>
      </div>

      <Panel
        title="Where builders are"
        description={
          withCountry
            ? `${formatNumber(withCountry)} of ${formatNumber(stats.participants)} registrants have told us their country`
            : "From the country builders give when they register"
        }
      >
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] print:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <WorldMap counts={countries} focus={home} />
          {home ? (
            <div>
              <p className="text-paper text-sm font-medium">Top cities in {homeName}</p>
              <div className="mt-3">
                <HBars rows={cities} empty={`No registrants from ${homeName} yet`} />
              </div>
              <p className="text-paper mt-6 text-sm font-medium">
                Reach outside {homeName} ({formatNumber(withCountry - inHome)})
              </p>
              <div className="mt-3">
                <CountryList
                  counts={countries.filter((c) => c.code !== home)}
                  total={withCountry}
                  limit={5}
                />
              </div>
            </div>
          ) : (
            <CountryList counts={countries} total={withCountry} />
          )}
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 print:grid-cols-2">
        <Panel title="Funnel" description="Percentages are a share of registered builders">
          <Funnel steps={funnel.steps} base={1} />
          {funnel.checkedIn ? (
            <p className="text-subtle mt-4 text-xs">{funnel.checkedIn} checked in at the venue.</p>
          ) : null}
        </Panel>
        <Panel title="Top colleges & companies">
          <HBars rows={breakdowns.orgs} />
        </Panel>
        <Panel title="Top skills" description="From builder profiles">
          <HBars rows={d.skills} empty="No skills on profiles yet" />
        </Panel>
        <Panel title="How they heard about it" description="From the registration form">
          <HBars rows={d.heardFrom} empty="No answers yet" />
        </Panel>
        {home ? null : (
          <Panel title="Top cities" description="From builder profiles, all countries">
            <HBars rows={cities} />
          </Panel>
        )}
        {funnel.teams ? (
          <Panel title="Team sizes">
            <Columns rows={sizes} empty="No teams yet" color="var(--viz-2)" />
          </Panel>
        ) : null}
        <Panel title="Referral links" description="Registrations attributed to each ?ref= link">
          <HBars
            rows={breakdowns.referrals.map((r) => ({ key: r.label, value: r.registrations }))}
            empty="No referral links yet"
          />
        </Panel>
        <Panel title="Submissions by round">
          <HBars
            rows={breakdowns.phases.map((p) => ({ key: p.title, value: p.submissions }))}
            empty="No submission rounds yet"
          />
        </Panel>
      </div>
    </div>
  );
}
