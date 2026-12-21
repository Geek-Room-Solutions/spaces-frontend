import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Globe2,
  MapPin,
  Trophy,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { LocalTime } from "@/components/ui/local-time";
import { ProgramCard } from "@/components/programs/program-card";
import {
  AccordionIcon,
  accordionItem,
  accordionSummary,
  FaqList,
} from "@/components/shared/faq-list";
import { JsonLd } from "@/components/shared/json-ld";
import { RichText } from "@/components/shared/rich-text";
import { AboutText } from "@/components/hackathon/about-text";
import { TrackLinks } from "@/components/hackathon/track-links";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { siteConfig } from "@/config/site";
import { isFree, plain, summary } from "@/lib/program-facts";
import { formatLongRange, toDate } from "@/lib/dates";
import { eligibilityRules } from "@/lib/eligibility";
import {
  CATEGORY_LABELS,
  getProgramStatus,
  getRegistrationTarget,
  programCounts,
  eventBadge,
} from "@/lib/programs";
import { publicRoundResults } from "@/content/round-results";
import { cn, formatNumber } from "@/lib/utils";
import type { PublicPerson, PublicWinner } from "@/lib/api/programs";
import type { Program } from "@/types/program";
import { placeLabel } from "@/lib/location";
import { safeHref } from "@/lib/safe-href";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";

import { HowToJoin } from "./how-to-join";
import { People } from "./people";
import { Prizes } from "./prizes";
import { ProgramMark } from "./program-mark";
import { QuickFacts } from "./quick-facts";
import { RegisterButton } from "./register-button";
import { Schedule } from "./schedule";
import { SectionCard } from "./section-card";
import { RoundResults } from "./round-results";
import { SectionNav, type SectionLink } from "./section-nav";
import { ShareButton } from "./share-button";
import { happeningLabel, KeyFacts, KeyFactsStatus, SidebarExtras } from "./sidebar";
import { Sponsors } from "./sponsors";

export function eventJsonLd(program: Program) {
  const online = program.mode === "online";
  const url = absoluteUrl(`/hackathons/${program.slug}`);
  const free = isFree(program);
  const event = {
    "@type": "Event",
    "@id": `${url}#event`,
    name: program.title,
    // What the event is (Google: describe the event, not the site; no dates or place here).
    description: [plain(program.tagline), summary(program)].filter(Boolean).join(" "),
    startDate: toDate(program.startDate).toISOString(),
    endDate: toDate(program.endDate).toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: online
      ? "https://schema.org/OnlineEventAttendanceMode"
      : program.mode === "hybrid"
        ? "https://schema.org/MixedEventAttendanceMode"
        : "https://schema.org/OfflineEventAttendanceMode",
    location: online
      ? { "@type": "VirtualLocation", url }
      : {
          "@type": "Place",
          name: program.venue && program.venue !== "Online" ? program.venue : placeLabel(program),
          address: {
            "@type": "PostalAddress",
            ...(program.cityName ? { addressLocality: program.cityName } : {}),
            ...(program.region ? { addressRegion: program.region } : {}),
            ...(program.country ? { addressCountry: program.country } : {}),
            ...(program.venue && program.venue !== "Online"
              ? { streetAddress: program.venue }
              : {}),
          },
        },
    url,
    image: [absoluteUrl(program.banner)],
    inLanguage: "en",
    ...(free ? { isAccessibleForFree: true } : {}),
    // Registration is free; Google needs offers to show the "Register" event panel.
    offers: {
      "@type": "Offer",
      price: 0,
      priceCurrency: "INR",
      availability:
        getProgramStatus(program) === "ended"
          ? "https://schema.org/SoldOut"
          : "https://schema.org/InStock",
      url,
      ...(program.registrationOpensAt ? { validFrom: program.registrationOpensAt } : {}),
      ...(program.registrationDeadline ? { validThrough: program.registrationDeadline } : {}),
    },
    organizer: {
      "@type": "Organization",
      name: program.organizer,
      url: siteConfig.mainSite,
      // The Geek Room entity on the home page, so engines connect the event to it.
      parentOrganization: { "@id": `${siteConfig.mainSite}/#organization` },
    },
    ...(program.sponsors?.length
      ? {
          sponsor: program.sponsors.map((s) => ({
            "@type": "Organization",
            name: s.name,
            ...(s.url ? { url: s.url } : {}),
          })),
        }
      : {}),
  };
  // The FAQs shown on the page, as FAQPage: answer engines quote these directly.
  const faq = program.faqs?.length
    ? {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: program.faqs.map((f) => ({
          "@type": "Question",
          name: plain(f.question),
          acceptedAnswer: { "@type": "Answer", text: plain(f.answer) },
        })),
      }
    : null;
  return { "@context": "https://schema.org", "@graph": faq ? [event, faq] : [event] };
}

/**
 * Social proof next to the share button: everyone registered, each team member counted. A
 * pulsing dot while registrations are open.
 */
function RegisteredCount({ count, open }: { count: number; open: boolean }) {
  return (
    <p className="border-teal/30 bg-teal-soft text-paper inline-flex min-h-11 items-center gap-2.5 rounded-full border px-4 text-sm font-medium">
      <span className="relative flex size-2">
        {open ? (
          <span className="bg-teal absolute inset-0 animate-ping rounded-full opacity-60" />
        ) : null}
        <span className="bg-teal relative size-2 rounded-full" />
      </span>
      <span>
        <span className="font-semibold tabular-nums">{formatNumber(count)}</span>{" "}
        {count === 1 ? "builder has" : "builders have"} registered
      </span>
    </p>
  );
}

/** Public hackathon page body, shared by the live page and the organizer's draft preview. */
export function HackathonView({
  program,
  registrations,
  more,
  winners = [],
  people = [],
  preview = false,
}: {
  program: Program;
  /** Live registration count for platform programs. */
  registrations?: number;
  /** Other programs for the "Up next" strip. */
  more: Program[];
  /** Published results. */
  winners?: PublicWinner[];
  /** Judges and mentors the organizer chose to list. */
  people?: PublicPerson[];
  /** Draft preview: the page carries its own bottom bar. */
  preview?: boolean;
}) {
  const status = getProgramStatus(program);
  // Events that registered people elsewhere (e.g. Luma) show that count; their entries here are
  // projects, shown in the key facts.
  const counts = programCounts(program);
  const shownRegistrations = counts.submitted > 0 ? counts.registered : registrations;
  const target = getRegistrationTarget(program);
  const closedHref = target.kind === "closed" ? safeHref(target.href) : undefined;
  // Past the deadline nobody new can join, so sign-up steps and the sign-up bar would mislead.
  // (Paused or full can reopen, so those keep them.)
  const signupsOver =
    target.kind === "closed" && (target.reason === "deadline" || target.reason === "ended");
  const rules = eligibilityRules(program);
  const eligibility = [...rules, ...(program.eligibility ?? [])];

  const results = publicRoundResults[program.slug];
  const sections: SectionLink[] = [
    winners.length ? { id: "winners", label: "Winners" } : null,
    results ? { id: "results", label: "Results" } : null,
    { id: "overview", label: "About" },
    !signupsOver ? { id: "how-to-join", label: "How to join" } : null,
    program.schedule?.length ? { id: "schedule", label: "Schedule" } : null,
    program.themes?.length || status !== "ended" ? { id: "themes", label: "Themes" } : null,
    program.prizes?.length ? { id: "prizes", label: "Prizes" } : null,
    people.length ? { id: "people", label: "People" } : null,
    program.sponsors?.length ? { id: "sponsors", label: "Sponsors" } : null,
    eligibility.length ? { id: "eligibility", label: "Eligibility" } : null,
    program.rules?.length ? { id: "rules", label: "Rules" } : null,
    program.faqs?.length ? { id: "faqs", label: "FAQs" } : null,
  ].filter((s): s is SectionLink => s !== null);

  return (
    <>
      <JsonLd data={eventJsonLd(program)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Events", path: "/hackathons" },
          { name: program.title, path: `/hackathons/${program.slug}` },
        ])}
      />

      {/*
        Desktop: the poster (16:9, the size Branding asks for) with the event header under it on
        the left, and the registration card beside it on the right, sticky as you scroll. Phones
        stack poster → header → registration → sections.
      */}
      <section className="relative isolate pt-28 sm:pt-32">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(60%_80%_at_30%_0%,var(--gr-orange-soft),transparent)]"
        />
        <Container>
          <nav
            aria-label="Breadcrumb"
            className="text-subtle animate-fade-up flex items-center gap-1 text-[13px] font-medium"
          >
            <Link href="/hackathons" className="hover:text-paper transition-colors">
              Events
            </Link>
            <ChevronRight className="size-3.5" />
            <span className="text-paper max-w-[60vw] truncate">{program.title}</span>
          </nav>
        </Container>
      </section>

      <Container className="mt-4 grid grid-cols-1 gap-6 pb-20 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-x-8">
        <header className="min-w-0 lg:col-start-1 lg:row-start-1">
          <div className="surface animate-fade-up overflow-hidden rounded-[28px] p-1.5 [animation-delay:60ms] sm:p-2">
            <div className="relative aspect-video overflow-hidden rounded-[22px] bg-[#0b0b0c]">
              <Image
                src={program.banner}
                alt={program.title}
                fill
                priority
                sizes="(min-width: 1240px) 820px, 100vw"
                className={cn("object-cover", status === "ended" && "grayscale-[25%]")}
              />
            </div>
          </div>

          <div className="animate-fade-up mt-7 flex items-start gap-4 [animation-delay:120ms] sm:gap-5">
            <ProgramMark program={program} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const badge = eventBadge(program);
                  return badge.tone === "live" || badge.tone === "open" ? (
                    <Badge tone={badge.tone === "live" ? "orange" : "teal"}>
                      <span
                        className={cn(
                          "size-1.5 animate-pulse rounded-full",
                          badge.tone === "live" ? "bg-orange" : "bg-teal",
                        )}
                      />{" "}
                      {badge.label}
                    </Badge>
                  ) : (
                    <Badge tone={badge.tone === "upcoming" ? "teal" : undefined}>
                      {badge.label}
                    </Badge>
                  );
                })()}
                {program.categories.map((c) => (
                  <Badge key={c}>{CATEGORY_LABELS[c]}</Badge>
                ))}
              </div>
              <h1 className="text-paper mt-3 text-[clamp(2rem,4.2vw,3.4rem)] leading-[1.03] font-semibold tracking-[-0.045em] text-balance">
                {program.title}
              </h1>
            </div>
          </div>
          {program.tagline ? (
            <p className="text-muted animate-fade-up mt-4 max-w-3xl text-lg leading-relaxed tracking-[-0.01em] text-pretty [animation-delay:200ms] sm:text-xl">
              {program.tagline}
            </p>
          ) : null}

          <ul className="animate-fade-up mt-6 grid grid-cols-1 gap-3 [animation-delay:240ms] sm:grid-cols-2 xl:grid-cols-3">
            <li className="border-line bg-ink-2/60 flex items-center gap-3 rounded-2xl border px-4 py-3">
              <Building2 className="text-orange size-5 shrink-0" />
              <span className="min-w-0">
                <span className="text-subtle block text-xs">Organised by</span>
                <span className="text-paper block text-sm leading-snug font-semibold">
                  {program.organizer}
                </span>
              </span>
            </li>
            <li className="border-line bg-ink-2/60 flex items-center gap-3 rounded-2xl border px-4 py-3">
              <CalendarDays className="text-orange size-5 shrink-0" />
              <span className="min-w-0">
                <span className="text-subtle block text-xs">When</span>
                <span className="text-paper block text-sm leading-snug font-semibold">
                  {program.dateLabel ?? formatLongRange(program.startDate, program.endDate)}
                </span>
              </span>
            </li>
            <li className="border-line bg-ink-2/60 flex items-center gap-3 rounded-2xl border px-4 py-3">
              {program.mode === "online" ? (
                <Globe2 className="text-orange size-5 shrink-0" />
              ) : (
                <MapPin className="text-orange size-5 shrink-0" />
              )}
              <span className="min-w-0">
                <span className="text-subtle block text-xs">Where</span>
                <span className="text-paper block text-sm leading-snug font-semibold">
                  {happeningLabel(program)}
                </span>
              </span>
            </li>
          </ul>

          <div className="animate-fade-up mt-5 flex flex-wrap items-center gap-3 [animation-delay:280ms]">
            {shownRegistrations ? (
              <RegisteredCount count={shownRegistrations} open={target.kind === "platform"} />
            ) : null}
            <ShareButton title={program.title} text={program.tagline} />
            {closedHref ? (
              <ButtonLink href={closedHref} external variant="ghost" size="lg">
                Event page <ArrowUpRight className="size-4" />
              </ButtonLink>
            ) : null}
          </div>
        </header>

        <aside className="relative z-10 space-y-3 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="space-y-3 lg:sticky lg:top-[96px]">
            <KeyFacts
              program={program}
              registrations={registrations}
              hasWinners={winners.length > 0}
            />
            <KeyFactsStatus program={program} />
            <SidebarExtras program={program} anchor className="hidden lg:block" />
          </div>
        </aside>

        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <div className="sticky top-[76px] z-30 -mx-1 sm:top-[84px]">
            <SectionNav sections={sections} />
          </div>

          <div className="mt-6 space-y-4">
            {winners.length ? (
              <SectionCard id="winners" eyebrow="Results" title="Winners">
                <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {winners.map((w, i) => (
                    <li
                      key={`${w.prize}-${w.project}`}
                      className={cn(
                        "relative overflow-hidden rounded-[24px] p-6",
                        i === 0
                          ? "bg-[linear-gradient(140deg,var(--gr-orange),#ff9d5c)] text-white sm:col-span-2"
                          : "bg-ink-3/60",
                      )}
                    >
                      <p
                        className={cn(
                          "flex items-center gap-2 text-[13px] font-semibold",
                          i === 0 ? "text-white/85" : "text-orange",
                        )}
                      >
                        <Trophy className="size-4" /> {w.prize} · {w.value}
                      </p>
                      <p
                        className={cn(
                          "mt-3 font-semibold tracking-[-0.035em]",
                          i === 0 ? "text-3xl sm:text-4xl" : "text-paper text-xl",
                        )}
                      >
                        {w.project}
                      </p>
                      <p className={cn("mt-1 text-sm", i === 0 ? "text-white/85" : "text-muted")}>
                        by {w.team}
                      </p>
                      {w.note ? (
                        <p
                          className={cn("mt-2 text-xs", i === 0 ? "text-white/75" : "text-subtle")}
                        >
                          {w.note}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ol>
                <Link
                  href={`/hackathons/${program.slug}/projects`}
                  className="text-orange mt-5 inline-flex items-center gap-1 text-sm font-medium hover:underline"
                >
                  See every project from this event →
                </Link>
              </SectionCard>
            ) : null}

            {results ? (
              <SectionCard
                id="results"
                eyebrow={`Results · ${results.title}`}
                title={`Through to the ${results.next.title.toLowerCase()}`}
              >
                <RoundResults results={results} slug={program.slug} />
              </SectionCard>
            ) : null}

            <SectionCard id="overview" eyebrow="Overview" title="About">
              <div className="prose-gr">
                {program.overviewImage ? (
                  <div className="relative mb-6 aspect-[3/1] overflow-hidden rounded-[20px]">
                    <Image
                      src={program.overviewImage.src}
                      alt={program.overviewImage.alt}
                      fill
                      sizes="(min-width: 1024px) 760px, 100vw"
                      className="object-cover"
                    />
                  </div>
                ) : null}
                <AboutText paragraphs={program.overview} />
              </div>
            </SectionCard>

            {!signupsOver ? (
              <SectionCard
                id="how-to-join"
                eyebrow="Participate"
                title="How to join"
                description="From sign-up to results, here's what taking part looks like."
              >
                <HowToJoin program={program} />
              </SectionCard>
            ) : null}

            {program.schedule?.length ? (
              <SectionCard id="schedule" eyebrow="Timeline" title="Schedule">
                <Schedule programTitle={program.title} stages={program.schedule} />
              </SectionCard>
            ) : null}

            {program.themes?.length || status !== "ended" ? (
              <SectionCard id="themes" eyebrow="Tracks" title="Themes">
                {program.themes?.length ? (
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {program.themes.map((t, i) => (
                      <li key={t.title} className="bg-ink-3/50 rounded-[20px] p-5">
                        <span className="text-orange text-[12px] font-semibold">Track {i + 1}</span>
                        <p className="text-paper mt-1 font-semibold tracking-tight">{t.title}</p>
                        <p className="text-muted mt-1.5 text-sm leading-relaxed">{t.description}</p>
                        <TrackLinks links={t.links} className="mt-4" />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="border-line-strong flex items-center gap-5 rounded-[24px] border border-dashed p-6">
                    <span className="bg-orange-soft text-orange grid size-12 shrink-0 place-items-center rounded-2xl">
                      <Clock3 className="size-6" />
                    </span>
                    <div>
                      <p className="text-paper text-lg font-semibold tracking-tight">
                        To be announced soon
                      </p>
                      <p className="text-muted mt-1 text-sm">
                        Problem statements will be announced soon. Stay tuned.
                      </p>
                    </div>
                  </div>
                )}
              </SectionCard>
            ) : null}

            {program.prizes?.length ? (
              <SectionCard id="prizes" eyebrow="Rewards" title="Prizes">
                <Prizes prizes={program.prizes} pool={program.prizePool} />
              </SectionCard>
            ) : null}

            {people.length ? (
              <SectionCard
                id="people"
                eyebrow="People"
                title={
                  people.every((p) => p.kind === "judge")
                    ? "Judges"
                    : people.every((p) => p.kind === "mentor")
                      ? "Mentors"
                      : "Judges & Mentors"
                }
              >
                <People people={people} />
              </SectionCard>
            ) : null}

            {program.sponsors?.length ? (
              <SectionCard id="sponsors" eyebrow="Backed by" title="Partners & Sponsors">
                <Sponsors sponsors={program.sponsors} />
              </SectionCard>
            ) : null}

            {eligibility.length ? (
              <SectionCard id="eligibility" eyebrow="Who can join" title="Eligibility">
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {eligibility.map((e, i) => (
                    <li
                      key={i}
                      className="bg-ink-3/50 text-muted [&_strong]:text-paper flex gap-3 rounded-[20px] p-4 text-sm leading-relaxed"
                    >
                      <Check className="text-orange mt-0.5 size-4 shrink-0" strokeWidth={2.5} />
                      <span>
                        <RichText text={e} />
                      </span>
                    </li>
                  ))}
                </ul>
              </SectionCard>
            ) : null}

            {program.rules?.length ? (
              <SectionCard id="rules" eyebrow="Play fair" title="Rules">
                <ul className="space-y-2">
                  {program.rules.map((rule, i) => (
                    <li key={`${i}-${rule.title}`}>
                      <details className={accordionItem} name="rules">
                        <summary className={accordionSummary}>
                          <span className="text-subtle w-5 shrink-0 text-[13px] font-medium tabular-nums">
                            {i + 1}
                          </span>
                          <span className="text-paper flex-1 text-[15px] font-medium tracking-tight">
                            {rule.title}
                          </span>
                          <AccordionIcon />
                        </summary>
                        <div className="prose-gr pr-6 pb-5 pl-14 sm:pr-14 sm:pl-15">
                          {rule.body.map((b, j) => (
                            <p key={j}>
                              <RichText text={b} />
                            </p>
                          ))}
                          {rule.list ? (
                            <ul>
                              {rule.list.map((item, j) => (
                                <li key={j}>
                                  <RichText text={item} />
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </SectionCard>
            ) : null}

            {program.faqs?.length ? (
              <SectionCard id="faqs" eyebrow="Questions" title="FAQs">
                <QuickFacts program={program} />
                <FaqList faqs={program.faqs} numbered />
              </SectionCard>
            ) : null}

            {status === "ended" ? (
              <Link
                href={`/contact-us?topic=notify&program=${program.slug}`}
                className="group flex flex-col items-start justify-between gap-6 rounded-[32px] bg-[linear-gradient(120deg,var(--gr-orange),#ff9d5c)] p-7 text-white sm:flex-row sm:items-center sm:p-9"
              >
                <span>
                  <span className="block text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
                    Want the next edition?
                  </span>
                  <span className="mt-1 block text-white/85">
                    This one has wrapped. Tell us and we&apos;ll ping you when registrations open.
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-black transition-transform group-hover:scale-[1.03]">
                  Notify me <ArrowUpRight className="size-4" />
                </span>
              </Link>
            ) : null}
          </div>
        </div>

        <SidebarExtras program={program} className="lg:hidden" />
      </Container>

      {preview || signupsOver ? null : (
        <>
          {/* Phones: a floating island keeps the action in reach on a long page. */}
          <div className="glass-strong fixed inset-x-3 bottom-3 z-40 flex items-center gap-3 rounded-[24px] py-2.5 pr-2.5 pl-4 lg:hidden">
            <div className="min-w-0 flex-1">
              <p className="text-paper truncate text-sm font-semibold tracking-tight">
                {program.title}
              </p>
              <p className="text-subtle truncate text-[12px]">
                {target.kind === "platform" ? (
                  <>
                    Closes <LocalTime iso={target.closesAt} />
                  </>
                ) : (
                  (program.dateLabel ?? formatLongRange(program.startDate, program.endDate))
                )}
              </p>
            </div>
            <RegisterButton
              target={target}
              slug={program.slug}
              size="sm"
              className="w-auto shrink-0"
            />
          </div>
          <div aria-hidden="true" className="h-20 lg:hidden" />
        </>
      )}

      {more.length ? (
        <section className="pt-8 pb-16 sm:pb-24">
          <Container>
            <SectionHeading
              eyebrow="Keep exploring"
              title="Up"
              highlight="next."
              action={
                <ButtonLink href="/hackathons" variant="link">
                  All events <ArrowRight className="size-4" />
                </ButtonLink>
              }
            />
            <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {more.map((p) => (
                <li key={p.slug} className="reveal">
                  <ProgramCard program={p} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}
    </>
  );
}
