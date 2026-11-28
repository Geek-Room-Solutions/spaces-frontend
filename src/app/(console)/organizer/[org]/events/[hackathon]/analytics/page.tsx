import { BarSeries, Funnel, HBars } from "@/components/console/charts";
import { ConsoleHeader, Panel, StatCard } from "@/components/console/ui";
import { CountryList, WorldMap } from "@/components/console/world-map";
import { countryName } from "@/lib/countries";
import { formatNumber } from "@/lib/utils";
import { requireHackathonAccess } from "@/server/access";
import {
  getBreakdowns,
  getCities,
  getCitiesIn,
  getCountries,
  getDashboardStats,
  getFunnel,
  getRegistrationSeries,
  getTeamSizes,
} from "@/server/console/stats";

const ROLE = {
  student: "Students",
  professional: "Professionals",
  founder: "Founders",
  other: "Other",
};

export default async function AnalyticsPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h } = await requireHackathonAccess(org, id);
  const home = h.audience === "country" ? h.audienceCountry : null;
  const [stats, series, breakdowns, funnel, sizes, cities, countries] = await Promise.all([
    getDashboardStats(h.id),
    getRegistrationSeries(h.id, 30),
    getBreakdowns(h.id),
    getFunnel(h.id),
    getTeamSizes(h.id),
    home ? getCitiesIn(h.id, home) : getCities(h.id),
    getCountries(h.id),
  ]);
  const known = countries.filter((c) => c.code);
  const withCountry = known.reduce((n, c) => n + c.value, 0);
  const inHome = home ? (known.find((c) => c.code === home)?.value ?? 0) : 0;
  const homeName = countryName(home) ?? "the event country";
  const pct = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);
  const last7 = series.slice(-7).reduce((a, d) => a + d.value, 0);
  const prev7 = series.slice(-14, -7).reduce((a, d) => a + d.value, 0);
  const trend = prev7 ? Math.round(((last7 - prev7) / prev7) * 100) : null;
  const peak = series.reduce((best, d) => (d.value > best.value ? d : best), series[0]!);

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Analytics"
        description={
          home
            ? `Registrations, audience and funnel. This event is for builders in ${homeName}.`
            : "Registrations, audience and funnel. This event is open worldwide."
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Page views" value={formatNumber(stats.views)} />
        <StatCard
          label="Registered"
          value={formatNumber(stats.participants)}
          hint={`${stats.conversion}% of views`}
        />
        <StatCard
          label="Last 7 days"
          value={formatNumber(last7)}
          hint={
            trend === null
              ? "New registrations"
              : `${trend >= 0 ? "▲" : "▼"} ${Math.abs(trend)}% vs the week before`
          }
        />
        {home ? (
          <StatCard
            label={`Based in ${homeName}`}
            value={`${pct(inHome, withCountry)}%`}
            hint={`${formatNumber(withCountry - inHome)} from elsewhere`}
          />
        ) : (
          <StatCard
            label="Countries"
            value={formatNumber(known.length)}
            hint={
              known[0]
                ? `Most from ${countryName(known[0].code)} (${pct(known[0].value, withCountry)}%)`
                : "None yet"
            }
          />
        )}
      </div>

      <Panel
        title="Where builders are"
        description={
          withCountry
            ? `${formatNumber(withCountry)} of ${formatNumber(stats.participants)} registrants have told us their country`
            : "From the country builders give when they register"
        }
      >
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
          <WorldMap counts={countries} focus={home} />
          {home ? (
            <div>
              <p className="text-paper text-sm font-medium">Top cities in {homeName}</p>
              <div className="mt-3">
                <HBars rows={cities} empty={`No registrants from ${homeName} yet`} />
              </div>
              <p className="text-paper mt-6 text-sm font-medium">Reach outside {homeName}</p>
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
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Panel
          title="Registrations, last 30 days"
          description={
            peak?.value
              ? `Best day: ${new Date(peak.day).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} with ${peak.value}`
              : undefined
          }
        >
          <BarSeries data={series} />
        </Panel>
        <Panel title="Funnel" description="Percentages are a share of registered builders">
          <Funnel steps={funnel.steps} base={1} />
          {funnel.checkedIn ? (
            <p className="text-subtle mt-4 text-xs">{funnel.checkedIn} checked in at the venue.</p>
          ) : null}
        </Panel>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Who's registering">
          <HBars rows={breakdowns.roles.map((r) => ({ key: ROLE[r.key], value: r.value }))} />
        </Panel>
        <Panel title="Top colleges & companies">
          <HBars rows={breakdowns.orgs} />
        </Panel>
        {home ? null : (
          <Panel title="Top cities" description="From builder profiles, all countries">
            <HBars rows={cities} />
          </Panel>
        )}
        {funnel.teams ? (
          <Panel title="Team sizes">
            <HBars rows={sizes} empty="No teams yet" />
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
      <Panel title="Review status">
        <div className="grid grid-cols-3 gap-3 text-center">
          {(["approved", "pending", "rejected"] as const).map((k) => (
            <div key={k} className="border-line rounded-xl border p-4">
              <p className="text-paper text-2xl font-semibold tracking-[-0.02em] tabular-nums">
                {stats.review[k] ?? 0}
              </p>
              <p className="text-subtle mt-1 text-xs font-medium">{k}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
