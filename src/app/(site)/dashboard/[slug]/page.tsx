import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  CalendarClock,
  FileText,
  GraduationCap,
  LayoutGrid,
  Megaphone,
  MessagesSquare,
  PartyPopper,
  Ticket,
  Trophy,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { WithdrawButton } from "@/components/dashboard/registration-actions";
import { SubmissionPanel } from "@/components/event-dashboard/submission-panel";
import { TeamPanel } from "@/components/event-dashboard/team-panel";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getEventDashboard } from "@/lib/api/registrations";
import { requireSession } from "@/lib/auth";
import { formatLongRange, formatStamp } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { passCode } from "@/lib/pass";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Program dashboard", robots: { index: false } };

const TABS = [
  { id: "overview", label: "Overview", hint: "Status & updates", Icon: LayoutGrid },
  { id: "team", label: "Team", hint: "Invite & manage", Icon: Users },
  { id: "submissions", label: "Submissions", hint: "Every round", Icon: FileText },
  { id: "mentors", label: "Mentors", hint: "Get unstuck", Icon: GraduationCap },
  { id: "events", label: "Events", hint: "Sessions & resources", Icon: CalendarClock },
] as const;
type Tab = (typeof TABS)[number]["id"];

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
  const tab: Tab = TABS.some((t) => t.id === rawTab) ? (rawTab as Tab) : "overview";
  const data = await getEventDashboard(slug, tab);
  if (!data) notFound();
  if (!data.registration) redirect(`/hackathons/${slug}`);

  const h = data.hackathon;
  const review = REVIEW[data.registration.review];
  const now = new Date();
  const nextPhase = data.phases.find((p) => p.endsAt > now);
  // Loaded with the overview tab only.
  const certificate = tab === "overview" ? data.certificate : null;
  const venue = h.mode !== "online" && data.registration.review === "approved";

  return (
    <section className="pt-28 pb-24 sm:pt-32">
      <Container>
        <Link
          href="/dashboard"
          className="text-muted hover:text-orange inline-flex items-center gap-2 text-sm"
        >
          <ArrowLeft className="size-4" /> My programs
        </Link>

        {/* Header */}
        <div className="border-line bg-ink-2 relative isolate mt-6 overflow-hidden rounded-[24px] border p-6 sm:p-8">
          <Image
            src={h.banner}
            alt=""
            fill
            sizes="100vw"
            className="-z-10 object-cover opacity-15"
          />
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={review.tone}>{review.label}</Badge>
                <span className="text-subtle font-mono text-[11px]">
                  by {h.organizerLabel ?? h.organization.name}
                </span>
              </div>
              <h1 className="font-display text-paper mt-4 text-3xl leading-none font-extrabold uppercase [font-stretch:110%] sm:text-5xl">
                {h.title}
              </h1>
              <p className="text-muted mt-3 text-sm">
                {formatLongRange(h.startDate.toISOString(), h.endDate.toISOString())} · {h.mode}
                {data.registration.team ? ` · Team ${data.registration.team.name}` : ""}
              </p>
            </div>
            <ButtonLink href={`/hackathons/${slug}`} variant="ghost" size="sm">
              Program page <ArrowUpRight className="size-3.5" />
            </ButtonLink>
          </div>
        </div>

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

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <nav aria-label="Dashboard sections" className="lg:sticky lg:top-28 lg:self-start">
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
              {TABS.map(({ id, label, hint, Icon }) => (
                <li key={id}>
                  <Link
                    href={`/dashboard/${slug}?tab=${id}`}
                    aria-current={tab === id ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl px-4 py-3 whitespace-nowrap transition-colors",
                      tab === id
                        ? "bg-paper text-ink"
                        : "text-muted hover:bg-ink-2 hover:text-paper",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span>
                      <span className="block text-sm font-semibold">{label}</span>
                      <span
                        className={cn(
                          "hidden text-[11px] lg:block",
                          tab === id ? "text-ink/60" : "text-subtle",
                        )}
                      >
                        {hint}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0">
            {tab === "overview" ? (
              <div className="space-y-6">
                {data.wins.length ? (
                  <Link
                    href={`/hackathons/${slug}#winners`}
                    className="border-orange/50 bg-orange-soft flex items-center gap-4 rounded-[20px] border p-6"
                  >
                    <Trophy className="text-orange size-8 shrink-0" strokeWidth={1.5} />
                    <div>
                      <p className="font-display text-paper text-2xl font-extrabold uppercase">
                        You won!
                      </p>
                      <p className="text-muted text-sm">
                        {data.wins
                          .map((w) => `${w.prize} (${w.value}) for ${w.project}`)
                          .join(" · ")}
                      </p>
                    </div>
                  </Link>
                ) : null}

                {certificate?.issued || (venue && !(h.endDate < now)) ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {certificate?.issued ? (
                      <Link
                        href={`/certificates/${certificate.id}`}
                        className="group border-line hover:border-orange/50 flex items-center gap-4 rounded-[20px] border p-6 transition-colors"
                      >
                        <Award className="text-orange size-7 shrink-0" strokeWidth={1.5} />
                        <div>
                          <p className="text-paper group-hover:text-orange font-semibold">
                            Your certificate is ready
                          </p>
                          <p className="text-muted text-sm">
                            {certificate.wins.length ? "Achievement" : "Participation"} · download
                            the PDF or share the link
                          </p>
                        </div>
                      </Link>
                    ) : null}
                    {venue && !(h.endDate < now) ? (
                      <div className="border-line flex items-center gap-4 rounded-[20px] border p-6">
                        <Ticket className="text-orange size-7 shrink-0" strokeWidth={1.5} />
                        <div>
                          <p className="text-subtle font-mono text-[11px] uppercase">Entry pass</p>
                          <p className="text-paper font-mono text-2xl tracking-[0.25em]">
                            {passCode(data.registration.id)}
                          </p>
                          <p className="text-muted text-xs">
                            {data.registration.checkedInAt
                              ? `Checked in ${formatStamp(data.registration.checkedInAt.toISOString())}`
                              : "Show this code at the registration desk."}
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {h.communityUrl && data.registration.review === "approved" ? (
                  <a
                    href={h.communityUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group border-line hover:border-orange/50 flex items-center gap-4 rounded-[20px] border p-6 transition-colors"
                  >
                    <MessagesSquare className="text-orange size-7 shrink-0" strokeWidth={1.5} />
                    <div className="flex-1">
                      <p className="text-paper group-hover:text-orange font-semibold">
                        Join the participant group
                      </p>
                      <p className="text-muted text-sm">
                        Updates, team hunting and help from the organisers, in one place.
                      </p>
                    </div>
                    <ArrowUpRight className="text-subtle size-4 shrink-0" />
                  </a>
                ) : null}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="border-line rounded-[20px] border p-6">
                    <p className="text-subtle font-mono text-[11px] uppercase">Registration</p>
                    <p className="text-paper mt-2 font-semibold">{review.label}</p>
                    <p className="text-muted mt-1 text-sm">{review.text}</p>
                  </div>
                  <div className="border-line rounded-[20px] border p-6">
                    <p className="text-subtle font-mono text-[11px] uppercase">Up next</p>
                    {nextPhase ? (
                      <>
                        <p className="text-paper mt-2 font-semibold">{nextPhase.title}</p>
                        <p className="text-muted mt-1 text-sm">
                          {nextPhase.startsAt > now ? "Starts" : "Ends"}{" "}
                          {formatStamp(
                            (nextPhase.startsAt > now
                              ? nextPhase.startsAt
                              : nextPhase.endsAt
                            ).toISOString(),
                          )}
                        </p>
                      </>
                    ) : (
                      <p className="text-muted mt-2 text-sm">Every phase has wrapped.</p>
                    )}
                  </div>
                </div>

                <div>
                  <h2 className="font-display text-paper flex items-center gap-2 text-xl font-extrabold uppercase">
                    <Megaphone className="text-orange size-5" /> Announcements
                  </h2>
                  {data.announcements.length ? (
                    <ul className="mt-4 space-y-3">
                      {data.announcements.map((a) => (
                        <li
                          key={a.id}
                          className={cn(
                            "rounded-[20px] border p-5",
                            a.pinned ? "border-orange/40 bg-orange-soft" : "border-line",
                          )}
                        >
                          <p className="text-subtle font-mono text-[11px]">
                            {a.pinned ? <span className="text-orange">Pinned · </span> : null}
                            {formatStamp(a.createdAt.toISOString())}
                          </p>
                          <p className="text-paper mt-1 font-semibold">{a.title}</p>
                          <p className="text-muted mt-2 text-sm whitespace-pre-line">{a.body}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted mt-3 text-sm">No announcements yet.</p>
                  )}
                </div>

                {data.phases.length ? (
                  <div>
                    <h2 className="font-display text-paper text-xl font-extrabold uppercase">
                      Timeline
                    </h2>
                    <ol className="border-line mt-4 border-t">
                      {data.phases.map((p) => {
                        const live = now >= p.startsAt && now <= p.endsAt;
                        return (
                          <li
                            key={p.id}
                            className="border-line flex flex-wrap items-center justify-between gap-3 border-b py-4"
                          >
                            <span className="text-paper text-sm font-medium">
                              {p.title} {live ? <Badge tone="orange">Live</Badge> : null}
                            </span>
                            <span className="text-subtle font-mono text-[11px]">
                              {formatStamp(p.startsAt.toISOString())} →{" "}
                              {formatStamp(p.endsAt.toISOString())}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ) : null}

                {now <= h.endDate ? (
                  <WithdrawButton programSlug={slug} programTitle={h.title} />
                ) : null}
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
                locked={h.status !== "published" || !!h.resultsPublishedAt || h.endDate < now}
              />
            ) : null}

            {tab === "submissions" ? <SubmissionPanel data={data} now={now} /> : null}

            {(tab === "mentors" || tab === "events") && data.registration.review !== "approved" ? (
              <p className="text-muted text-sm">
                {data.registration.review === "rejected"
                  ? "Mentors, sessions and resources are for approved participants."
                  : "Mentors, sessions and resources open up once the organisers approve your registration."}
              </p>
            ) : null}

            {tab === "mentors" && data.registration.review === "approved" ? (
              data.mentors.length ? (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {data.mentors.map((m) => (
                    <li key={m.id} className="border-line rounded-[20px] border p-5">
                      {m.image && /^(https:\/\/|\/uploads\/)/i.test(m.image) ? (
                        // Organizer photos are served from the uploads CDN.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={m.image}
                          alt=""
                          loading="lazy"
                          className="mb-3 size-14 rounded-full object-cover"
                        />
                      ) : null}
                      <p className="text-paper font-semibold">{m.name}</p>
                      {m.industry ? (
                        <p className="text-orange mt-0.5 font-mono text-[11px] uppercase">
                          {m.industry}
                        </p>
                      ) : null}
                      {m.about ? <p className="text-muted mt-2 text-sm">{m.about}</p> : null}
                      <a
                        href={`mailto:${m.email}`}
                        className="text-paper hover:text-orange mt-3 inline-block text-sm underline underline-offset-4"
                      >
                        {m.email}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted text-sm">
                  Mentors will appear here once the organisers add them.
                </p>
              )
            ) : null}

            {tab === "events" && data.registration.review === "approved" ? (
              <div className="space-y-8">
                <div>
                  <h2 className="font-display text-paper text-xl font-extrabold uppercase">
                    Sessions
                  </h2>
                  {data.events.length ? (
                    <ul className="border-line mt-4 border-t">
                      {data.events.map((e) => (
                        <li
                          key={e.id}
                          className="border-line flex flex-wrap items-center justify-between gap-3 border-b py-4"
                        >
                          <span>
                            <span className="text-paper block text-sm font-semibold">
                              {e.title}
                            </span>
                            {e.description ? (
                              <span className="text-muted block text-xs">{e.description}</span>
                            ) : null}
                          </span>
                          <span className="flex items-center gap-4">
                            <span className="text-subtle font-mono text-[11px]">
                              {formatStamp(e.startsAt.toISOString())}
                            </span>
                            {e.link ? (
                              <a
                                href={e.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-orange text-xs"
                              >
                                Join →
                              </a>
                            ) : null}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted mt-3 text-sm">No sessions scheduled yet.</p>
                  )}
                </div>
                <div>
                  <h2 className="font-display text-paper text-xl font-extrabold uppercase">
                    Resources
                  </h2>
                  {data.resources.length ? (
                    <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {data.resources.map((r) => (
                        <li key={r.id}>
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group border-line hover:border-orange/50 flex h-full items-start justify-between gap-3 rounded-[20px] border p-5"
                          >
                            <span>
                              <span className="text-paper block text-sm font-semibold">
                                {r.title}
                              </span>
                              {r.description ? (
                                <span className="text-muted mt-1 block text-xs">
                                  {r.description}
                                </span>
                              ) : null}
                            </span>
                            <ArrowUpRight className="text-subtle group-hover:text-orange size-4 shrink-0" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted mt-3 text-sm">No resources shared yet.</p>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
