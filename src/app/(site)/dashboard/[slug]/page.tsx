import { Lock, PartyPopper } from "lucide-react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { DoomsdayPassCard } from "@/components/doomsday/doomsday-pass-card";
import { DashboardHeader } from "@/components/event-dashboard/dashboard-header";
import { DashboardTabs } from "@/components/event-dashboard/dashboard-tabs";
import { MentorsPanel } from "@/components/event-dashboard/mentors-panel";
import { OverviewPanel } from "@/components/event-dashboard/overview-panel";
import { PanelNotice } from "@/components/event-dashboard/panel-notice";
import { SessionsPanel } from "@/components/event-dashboard/sessions-panel";
import { ChannelsPanel } from "@/components/event-dashboard/channels-panel";
import { CurrentRoundCard } from "@/components/event-dashboard/current-round-card";
import { ResultsOnlyDashboard } from "@/components/event-dashboard/results-only-dashboard";
import { RoundResultCard } from "@/components/event-dashboard/round-result-card";
import { RoundsPanel } from "@/components/event-dashboard/rounds-panel";
import { StatusCard } from "@/components/event-dashboard/status-card";
import { parseDashboardTab } from "@/components/event-dashboard/tabs";
import { TeamFinderPanel } from "@/components/event-dashboard/team-finder-panel";
import { TeamPanel } from "@/components/event-dashboard/team-panel";
import { Container } from "@/components/ui/container";
import { getRoundProgress } from "@/lib/api/forms";
import { getEventDashboard } from "@/lib/api/registrations";
import { requireSession } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { teamRoundResults } from "@/server/round-results";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Program dashboard", robots: { index: false } };

const REVIEW = {
  approved: { tone: "success", label: "You're in", text: "Your registration is confirmed." },
  pending: {
    tone: "teal",
    label: "Under review",
    text: "The organisers are reviewing registrations. We'll email you when there's an update.",
  },
  rejected: {
    tone: "neutral",
    label: "Not selected",
    text: "You weren't selected for this edition. Keep an eye out for the next one.",
  },
  waitlisted: {
    tone: "teal",
    label: "Waitlisted",
    text: "You're on the waitlist. We'll email you if a spot opens up.",
  },
} as const;

export default async function EventDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string; registered?: string; code?: string }>;
}) {
  const { slug } = await params;
  const { tab: rawTab, registered, code } = await searchParams;
  const session = await requireSession(`/dashboard/${slug}`);
  const tab = parseDashboardTab(rawTab);
  const data = await getEventDashboard(slug, tab);
  if (!data) notFound();
  // Published round results, matched against the event's submissions (the submitter and the
  // teammates named in the form), not its registrations.
  const results = teamRoundResults(slug, session.user.email);
  if (!data.registration) {
    // Someone who submitted without registering still gets their result here.
    if (results?.mine.length)
      return <ResultsOnlyDashboard slug={slug} title={data.hackathon?.title} {...results} />;
    redirect(`/hackathons/${slug}`);
  }
  // The rounds: where the team is, what it still has to submit, published results.
  const progress =
    tab === "overview" || tab === "submissions" ? await getRoundProgress(slug) : null;

  const h = data.hackathon;
  const review = REVIEW[data.registration.review];
  const now = new Date();
  const approved = data.registration.review === "approved";

  return (
    <section className="relative isolate pt-28 pb-24 sm:pt-32">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(60%_80%_at_30%_0%,var(--gr-orange-soft),transparent)]"
      />
      <Container>
        <DashboardHeader hackathon={h} review={review} now={now} />

        {registered ? (
          <div className="border-success/30 bg-success-soft mt-4 flex items-center gap-3 rounded-2xl border p-4">
            <PartyPopper className="text-success size-5 shrink-0" />
            <p className="text-paper text-sm">
              {data.registration.review === "pending"
                ? "Registration received. The organisers will review it shortly."
                : "You're registered. Set up your team and keep an eye on announcements here."}
            </p>
          </div>
        ) : null}

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-x-8">
          {/* Phones show the status card on the overview only, so other tabs open on their content. */}
          <aside
            className={cn("lg:col-start-2 lg:row-start-1", tab !== "overview" && "hidden lg:block")}
          >
            <div className="lg:sticky lg:top-[96px]">
              <StatusCard data={data} review={review} now={now} />
            </div>
          </aside>

          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <div className="sticky top-[76px] z-30 -mx-1 sm:top-[84px]">
              <DashboardTabs slug={slug} active={tab} />
            </div>

            <div className="mt-6">
              {tab === "overview" ? (
                <div className="space-y-6">
                  {results ? <RoundResultCard slug={slug} {...results} compact /> : null}
                  {h ? (
                    <DoomsdayPassCard slug={slug} title={h.title} holder={session.user.name} />
                  ) : null}
                  {progress ? <CurrentRoundCard slug={slug} progress={progress} /> : null}
                  <OverviewPanel data={data} now={now} />
                </div>
              ) : null}

              {tab === "team" ? (
                <TeamPanel
                  slug={slug}
                  registration={data.registration}
                  userId={session.user.id}
                  teamMax={h.teamMax}
                  individual={h.participation === "individual"}
                  tracks={data.tracks}
                  inviteCode={code && /^[A-Z0-9]{6}$/.test(code) ? code : undefined}
                  locked={
                    data.teamsLocked ||
                    h.status !== "published" ||
                    !!h.resultsPublishedAt ||
                    h.endDate < now
                  }
                  tracksRevealed={data.tracksRevealed}
                  tracksLocked={data.tracksLocked}
                />
              ) : null}
              {tab === "team" && h.participation === "team" ? (
                <TeamFinderPanel slug={slug} />
              ) : null}

              {tab === "submissions" ? (
                <div className="space-y-6">
                  {results ? <RoundResultCard slug={slug} {...results} /> : null}
                  {progress ? <RoundsPanel slug={slug} progress={progress} /> : null}
                </div>
              ) : null}

              {(tab === "mentors" || tab === "events" || tab === "channels") && !approved ? (
                <PanelNotice Icon={Lock} title="Opens once you're approved">
                  {data.registration.review === "rejected"
                    ? "Mentors, sessions, resources and channels are for approved participants."
                    : "Mentors, sessions, resources and channels open up once the organisers approve your registration."}
                </PanelNotice>
              ) : null}

              {tab === "mentors" && approved ? <MentorsPanel mentors={data.mentors} /> : null}

              {tab === "channels" && approved ? (
                <ChannelsPanel channels={h.communityChannels ?? []} />
              ) : null}

              {tab === "events" && approved ? (
                <SessionsPanel events={data.events} resources={data.resources} />
              ) : null}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
