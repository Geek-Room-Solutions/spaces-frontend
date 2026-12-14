import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Award,
  Bot,
  Boxes,
  Briefcase,
  ChevronRight,
  Coins,
  Gift,
  Languages,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { Fragment_Mono, Outfit } from "next/font/google";
import Link from "next/link";

import { LogoMark } from "@/components/brand/logo";
import { AboutText } from "@/components/hackathon/about-text";
import { LocalTime } from "@/components/ui/local-time";
import { eventJsonLd } from "@/components/hackathon/hackathon-view";
import { LiveCountdown } from "@/components/hackathon/live-countdown";
import { People } from "@/components/hackathon/people";
import { RegisterButton } from "@/components/hackathon/register-button";
import { countdownFor } from "@/components/hackathon/sidebar";
import { Sponsors } from "@/components/hackathon/sponsors";
import { TrackLinks } from "@/components/hackathon/track-links";
import { ProgramCard } from "@/components/programs/program-card";
import {
  AccordionIcon,
  accordionItem,
  accordionSummary,
  FaqList,
} from "@/components/shared/faq-list";
import { JsonLd } from "@/components/shared/json-ld";
import { RichText } from "@/components/shared/rich-text";
import { Container } from "@/components/ui/container";
import { Marquee } from "@/components/ui/marquee";
import {
  graftcode,
  graftFeatures,
  graftLanguages,
  graftPackageManagers,
  graftSections,
  graftStats,
} from "@/content/graft-hacks";
import { impactStats } from "@/content/stats";
import type { PublicPerson, PublicWinner } from "@/lib/api/programs";
import { formatLongRange } from "@/lib/dates";
import { eligibilityRules } from "@/lib/eligibility";
import { eventBadge, getProgramStatus, getRegistrationTarget } from "@/lib/programs";
import { breadcrumbJsonLd } from "@/lib/seo";
import { cn } from "@/lib/utils";
import type { Program, ProgramPrize } from "@/types/program";

import { CodeCompare } from "./code-compare";
import { CountUp } from "@/components/motion/count-up";
import { GraftLogo, GraftMark } from "./graft-mark";
import { GraftTimeline } from "./graft-timeline";
import { HeroStreams } from "./hero-streams";
import { HowItWorks } from "./how-it-works";
import { PolyglotOrbit } from "./polyglot-orbit";
import { ShortcutNav } from "./shortcut-nav";

import "./graft-hacks.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });
const fragmentMono = Fragment_Mono({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-fragment-mono",
  display: "swap",
});

const PRIZE_ICONS: Record<ProgramPrize["icon"], LucideIcon> = {
  cash: Trophy,
  credits: Coins,
  certificate: Award,
  swag: Gift,
  job: Briefcase,
  other: Sparkles,
};
const TRACK_ICONS: LucideIcon[] = [Bot, Languages, Boxes, Sparkles];

/** Mono `/NN LABEL` eyebrow and a large headline, in graftcode.com's section style. */
function Heading({
  index,
  label,
  title,
  accent,
  description,
  center,
}: {
  index: string;
  label: string;
  title: React.ReactNode;
  accent?: React.ReactNode;
  description?: React.ReactNode;
  center?: boolean;
}) {
  return (
    <div className={cn("reveal max-w-3xl", center && "mx-auto text-center")}>
      <p className="graft-mono text-[12px] text-white/45 uppercase">
        <span className="text-orange">/{index}</span> {label}
      </p>
      <h2 className="text-paper mt-4 text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.02] font-medium tracking-[-0.045em] text-balance">
        {title} {accent ? <span className="graft-gradient-text">{accent}</span> : null}
      </h2>
      {description ? (
        <p className="text-muted mt-5 text-lg leading-relaxed text-pretty">{description}</p>
      ) : null}
    </div>
  );
}

/**
 * The Graft Hacks page: the hackathon Geek Room runs with Graftcode, dressed in Graftcode's
 * brand (dark canvas, pink → magenta, Outfit + Fragment Mono) with motion that tells what
 * Graftcode does. Every event fact still comes from the API, so the organizer edits it in the
 * console like any program; registration, the countdown and the dashboard link work as usual.
 */
export function GraftHacksView({
  program,
  registrations,
  more,
  winners = [],
  people = [],
  preview = false,
}: {
  program: Program;
  registrations?: number;
  more: Program[];
  winners?: PublicWinner[];
  people?: PublicPerson[];
  preview?: boolean;
}) {
  const status = getProgramStatus(program);
  const target = getRegistrationTarget(program);
  const signupsOver =
    target.kind === "closed" && (target.reason === "deadline" || target.reason === "ended");
  const countdown = countdownFor(program);
  const eligibility = [...eligibilityRules(program), ...(program.eligibility ?? [])];
  const otherSponsors = (program.sponsors ?? []).filter((s) => !/graftcode/i.test(s.name));
  const when = program.dateLabel ?? formatLongRange(program.startDate, program.endDate);
  const words = program.title.trim().split(/\s+/);
  const lead = words.slice(0, -1).join(" ");
  const last = words[words.length - 1];
  const teamSize = program.teamSize
    ? program.teamSize.min === program.teamSize.max
      ? `${program.teamSize.max}`
      : `${program.teamSize.min}–${program.teamSize.max}`
    : null;
  const joined = registrations ?? program.registered;
  // Sections are numbered in the order they render, so optional ones never leave gaps.
  let sectionNo = 0;
  const no = () => String(++sectionNo).padStart(2, "0");

  const register = (size: "sm" | "md" | "lg" = "lg", className?: string) => (
    <RegisterButton target={target} slug={program.slug} size={size} className={className} />
  );

  const facts = [
    program.prizePool ? { label: "Prize pool", value: program.prizePool } : null,
    { label: "Format", value: program.mode === "online" ? "Online · Global" : program.mode },
    teamSize ? { label: "Team size", value: teamSize } : null,
    joined ? { label: "Builders in", value: joined.toLocaleString("en-IN") } : null,
  ].filter((f): f is { label: string; value: string } => f !== null);

  const sections = graftSections.filter((s) =>
    s.id === "tracks"
      ? program.themes?.length
      : s.id === "prizes"
        ? program.prizes?.length
        : s.id === "schedule"
          ? program.schedule?.length
          : s.id === "faqs"
            ? program.faqs?.length || eligibility.length || program.rules?.length
            : true,
  );

  return (
    <div
      className={cn(
        outfit.variable,
        fragmentMono.variable,
        "graft dark bg-ink text-paper relative isolate -mb-px overflow-clip rounded-b-[40px]",
      )}
    >
      <JsonLd data={eventJsonLd(program)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Events", path: "/hackathons" },
          { name: program.title, path: `/hackathons/${program.slug}` },
        ])}
      />

      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative isolate overflow-hidden pt-28 pb-10 sm:pt-32">
        <div aria-hidden="true" className="graft-grid absolute inset-0 -z-20" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 bg-[radial-gradient(50%_60%_at_80%_20%,rgb(186_20_153/0.28),transparent_70%),radial-gradient(40%_50%_at_10%_90%,rgb(227_11_90/0.16),transparent_70%)]"
        />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-[55%] opacity-45 sm:opacity-60 lg:inset-y-0 lg:right-0 lg:left-auto lg:h-full lg:w-[62%] lg:[mask-image:linear-gradient(to_right,transparent,#000_22%)] lg:opacity-100">
          <HeroStreams />
        </div>

        <Container>
          <nav
            aria-label="Breadcrumb"
            className="graft-mono animate-fade-up flex items-center gap-1 text-[11.5px] text-white/45 uppercase"
          >
            <Link href="/hackathons" className="hover:text-paper transition-colors">
              Events
            </Link>
            <ChevronRight className="size-3.5" />
            <span className="text-white/75">{program.title}</span>
          </nav>

          <div className="max-w-[680px]">
            <div className="animate-fade-up mt-8 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pr-4 pl-2 backdrop-blur-md [animation-delay:60ms]">
              <span className="flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1">
                <LogoMark className="h-4" />
                <span className="text-[13px] font-medium tracking-[-0.01em]">Geek Room</span>
              </span>
              <span className="graft-mono text-orange text-[13px]">×</span>
              <GraftLogo className="text-[15px] text-white" />
            </div>

            <p className="graft-mono animate-fade-up mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-white/55 uppercase [animation-delay:100ms]">
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    "size-2 rounded-full",
                    status === "ended" ? "bg-white/40" : "graft-pulse bg-[#00ffb2]",
                  )}
                />
                {eventBadge(program).label}
              </span>
              <span className="text-white/25">/</span>
              <span>Global hackathon</span>
              <span className="text-white/25">/</span>
              <span>{when}</span>
            </p>

            <h1 className="animate-fade-up mt-5 text-[clamp(3.4rem,10vw,8rem)] leading-[0.9] font-medium tracking-[-0.06em] [animation-delay:140ms]">
              {lead ? <span className="text-white">{lead} </span> : null}
              <span className="graft-gradient-text">{last}</span>
            </h1>

            <p className="animate-fade-up mt-6 text-[clamp(1.35rem,2.6vw,2rem)] leading-tight font-medium tracking-[-0.03em] [animation-delay:200ms]">
              <span className="block text-white/60">Stop wiring code.</span>
              <span className="block text-white">
                <span className="graft-typed">Start building ideas</span>
                <span className="graft-caret" aria-hidden="true" />
              </span>
            </p>

            {program.tagline ? (
              <p className="text-muted animate-fade-up mt-5 max-w-xl text-[17px] leading-relaxed text-pretty [animation-delay:260ms]">
                {program.tagline}
              </p>
            ) : null}

            <div className="animate-fade-up mt-8 flex flex-wrap items-center gap-3 [animation-delay:320ms]">
              {register(
                "lg",
                "graft-gradient-bg shadow-[0_14px_40px_-12px_rgb(227_11_90/0.9)] hover:brightness-110",
              )}
              <a
                href="#graftcode"
                className="graft-mono inline-flex min-h-12 items-center gap-2 rounded-full border border-white/15 px-6 text-[12.5px] text-white/80 uppercase transition-colors hover:border-white/30 hover:text-white"
              >
                What is Graftcode <ArrowDown className="size-3.5" />
              </a>
            </div>
          </div>

          {/* Launch panel: the live numbers, in a ring that slowly turns. */}
          <div className="graft-ring animate-fade-up relative mt-14 rounded-[28px] p-1.5 [animation-delay:380ms]">
            <div
              className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] bg-white/[0.06] md:grid-cols-[1.6fr_repeat(var(--n),1fr)]"
              style={{ ["--n" as string]: facts.length }}
            >
              <div className="col-span-2 bg-[#100d0f] p-5 sm:p-6 md:col-span-1">
                {countdown && !preview ? (
                  <LiveCountdown
                    to={countdown.to}
                    label={countdown.label}
                    doneLabel={countdown.done}
                    size="sm"
                    className="[&_li]:bg-white/[0.05] [&_ol]:max-w-[300px]"
                  />
                ) : (
                  <p className="text-paper text-lg font-medium">{when}</p>
                )}
              </div>
              {facts.map((f) => (
                <div key={f.label} className="bg-[#100d0f] p-5 sm:p-6">
                  <p className="graft-mono text-[11px] text-white/45 uppercase">{f.label}</p>
                  <p className="mt-2 text-2xl font-medium tracking-[-0.03em] text-white capitalize sm:text-[1.75rem]">
                    {f.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* Languages ticker */}
      <div className="border-y border-white/[0.06] py-4">
        <Marquee duration={40} gap="2.25rem" listClassName="graft-mono text-[13px] uppercase">
          {[...graftLanguages, ...graftPackageManagers].map((l, i) => (
            <li key={l} className="flex items-center gap-[2.25rem] whitespace-nowrap text-white/50">
              <span className={i < graftLanguages.length ? "text-white/75" : undefined}>{l}</span>
              <GraftMark mono className="size-3 text-white/20" />
            </li>
          ))}
        </Marquee>
      </div>

      <div className="sticky top-[76px] z-30 mt-8 px-3 sm:top-[84px]">
        <ShortcutNav sections={sections.map((s) => ({ ...s }))} />
      </div>

      {winners.length ? (
        <section className="pt-20">
          <Container>
            <Heading index="00" label="Results" title="And the" accent="winners are" />
            <ol className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {winners.map((w, i) => (
                <li
                  key={`${w.prize}-${w.project}`}
                  className={cn(
                    "reveal rounded-[26px] p-7",
                    i === 0 ? "graft-gradient-bg sm:col-span-2" : "graft-card",
                  )}
                >
                  <p className="graft-mono flex items-center gap-2 text-[12px] text-white/75 uppercase">
                    <Trophy className="size-4" /> {w.prize} · {w.value}
                  </p>
                  <p
                    className={cn(
                      "mt-3 font-medium tracking-[-0.035em] text-white",
                      i === 0 ? "text-4xl" : "text-2xl",
                    )}
                  >
                    {w.project}
                  </p>
                  <p className="mt-1 text-white/70">by {w.team}</p>
                </li>
              ))}
            </ol>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- Graftcode */}
      <section id="graftcode" className="pt-24 sm:pt-32">
        <Container>
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div>
              <Heading
                index={no()}
                label="Meet Graftcode"
                title="The integration-free"
                accent="development layer."
                description="Graftcode lets you call methods across services and languages without APIs, queues or SDKs. Your modules talk as if they lived in one codebase: no glue code, no plumbing, just logic."
              />
              <div className="reveal mt-10 flex items-end gap-5 border-t border-white/10 pt-8">
                <p className="graft-gradient-text shrink-0 text-[clamp(3rem,6vw,5rem)] leading-[0.85] font-medium tracking-[-0.06em] whitespace-nowrap">
                  30–40%
                </p>
                <p className="text-muted max-w-[230px] pb-1 text-[15px] leading-snug">
                  of engineering time is lost to API plumbing, DTOs, queues and versioning.
                </p>
              </div>
            </div>
            <div className="reveal">
              <CodeCompare />
            </div>
          </div>

          <ul className="mt-20 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {graftFeatures.map((f) => (
              <li key={f.title} className="graft-card reveal rounded-[24px] p-6">
                <p className="graft-mono text-orange text-[12px]">[{f.key}]</p>
                <p className="mt-4 text-xl font-medium tracking-[-0.025em] text-white">{f.title}</p>
                <p className="text-muted mt-2 text-[15px] leading-relaxed">{f.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- How it works */}
      <section id="how-it-works" className="pt-24 sm:pt-32">
        <Container>
          <Heading
            index={no()}
            label="How it works"
            title="From code to connection"
            accent="in 3 steps."
            description="What you'll do in the first hour of the hackathon, without writing a single endpoint."
          />
          <div className="reveal mt-12">
            <HowItWorks />
          </div>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- Polyglot */}
      <section className="relative pt-24 sm:pt-32">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
            <div>
              <Heading
                index={no()}
                label="Any stack"
                title="Every language."
                accent="One process."
                description="Run Python, .NET, Java, Node.js, Go or C++ modules side by side and call between them like local functions. Pick the best tool for each part of your project, and let Graftcode join them."
              />
              <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[24px] bg-white/[0.07]">
                {graftStats.map((s) => (
                  <div key={s.label} className="reveal flex flex-col bg-[#0e0b0d] p-5 sm:p-6">
                    <dt className="text-muted order-2 mt-2 text-[13.5px] leading-snug">
                      {s.label}
                    </dt>
                    <dd className="text-[2.6rem] leading-none font-medium tracking-[-0.05em] text-white">
                      <CountUp value={s.value} prefix={s.prefix} suffix={s.suffix} />
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="graft-mono mt-3 text-[11px] text-white/35 uppercase">
                Figures from graftcode.com
              </p>
            </div>
            <div className="reveal">
              <PolyglotOrbit />
            </div>
          </div>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- Tracks */}
      {program.themes?.length ? (
        <section id="tracks" className="pt-24 sm:pt-32">
          <Container>
            <Heading
              index={no()}
              label="Tracks"
              title="Pick a track."
              accent="Graft it together."
              description="Every project uses Graftcode for at least one integration between modules, services or runtimes."
            />
            {program.themes?.length ? (
              <ul className="mt-12 grid grid-cols-1 gap-3 md:grid-cols-2">
                {program.themes.map((t, i) => {
                  const Icon = TRACK_ICONS[i % TRACK_ICONS.length];
                  return (
                    <li
                      key={t.title}
                      className="graft-card reveal group overflow-hidden rounded-[28px] p-7 sm:p-8"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <span className="grid size-12 place-items-center rounded-2xl bg-white/[0.06] text-white transition-colors duration-500 group-hover:bg-[#e30b5a]">
                          <Icon className="size-5" />
                        </span>
                        <span className="graft-mono text-[12px] text-white/35">[T{i + 1}]</span>
                      </div>
                      <p className="mt-8 text-2xl font-medium tracking-[-0.03em] text-white">
                        {t.title}
                      </p>
                      <p className="text-muted mt-2 text-[15px] leading-relaxed">{t.description}</p>
                      <TrackLinks links={t.links} className="mt-5" />
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- Prizes */}
      {program.prizes?.length ? (
        <section id="prizes" className="pt-24 sm:pt-32">
          <Container>
            <Heading index={no()} label="Prizes" title="Ship it." accent="Get rewarded." />
            <div className="mt-12 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
              <div className="graft-gradient-bg reveal relative overflow-hidden rounded-[32px] p-8 sm:p-10">
                <div
                  aria-hidden="true"
                  className="absolute -top-20 -right-20 size-80 rounded-full bg-white/15 blur-3xl"
                />
                <GraftMark mono className="absolute right-8 bottom-8 size-28 text-white/10" />
                <p className="graft-mono relative text-[12px] text-white/75 uppercase">
                  Total prize pool
                </p>
                <p className="relative mt-3 text-[clamp(3.5rem,8vw,6rem)] leading-[0.9] font-medium tracking-[-0.06em] text-white">
                  {program.prizePool ?? program.prizes[0].value}
                </p>
                <p className="relative mt-4 max-w-xs text-white/80">
                  Across {program.prizes.length} awards, plus the attention of the Graftcode team.
                </p>
              </div>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {program.prizes.map((p, i) => {
                  const Icon = PRIZE_ICONS[p.icon];
                  return (
                    <li key={`${i}-${p.title}`} className="graft-card reveal rounded-[24px] p-6">
                      <div className="flex items-center justify-between">
                        <Icon
                          className={cn("size-5", i === 0 ? "text-[#ff3d7f]" : "text-white/60")}
                        />
                        <span className="graft-mono text-[11px] text-white/35">#{i + 1}</span>
                      </div>
                      <p className="mt-6 text-[1.7rem] leading-none font-medium tracking-[-0.04em] text-white">
                        {p.value}
                      </p>
                      <p className="mt-2 font-medium text-white/85">{p.title}</p>
                      {p.description ? (
                        <p className="text-muted mt-1 text-sm leading-relaxed">{p.description}</p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- Schedule */}
      {program.schedule?.length ? (
        <section id="schedule" className="pt-24 sm:pt-32">
          <Container>
            <Heading index={no()} label="Timeline" title="From kickoff" accent="to demo day." />
            <div className="graft-card reveal mt-12 rounded-[32px] p-6 sm:p-10">
              <GraftTimeline stages={program.schedule} />
            </div>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- About + why us */}
      <section className="pt-24 sm:pt-32">
        <Container>
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
            <div>
              <Heading index={no()} label="The event" title="About" accent={program.title} />
              <div className="prose-gr reveal mt-8 text-[16px]">
                <AboutText paragraphs={program.overview} />
              </div>
            </div>
            <div className="reveal space-y-3">
              <div className="graft-card rounded-[28px] p-7 sm:p-8">
                <div className="flex items-center gap-3">
                  <LogoMark className="h-5" />
                  <p className="text-lg font-medium text-white">Run by Geek Room</p>
                </div>
                <p className="text-muted mt-3 text-[15px] leading-relaxed">
                  The builder community behind some of India&apos;s biggest hackathons, now taking
                  Graftcode to developers everywhere.
                </p>
                <dl className="mt-7 grid grid-cols-2 gap-x-4 gap-y-6">
                  {impactStats.map((s) => (
                    <div key={s.label} className="flex flex-col">
                      <dt className="text-muted order-2 mt-1.5 text-[13px] leading-snug">
                        {s.label}
                      </dt>
                      <dd className="text-[2rem] leading-none font-medium tracking-[-0.04em] text-white">
                        {s.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="graft-card rounded-[28px] p-7 sm:p-8">
                <div className="flex items-center justify-between gap-3">
                  <GraftLogo className="text-lg text-white" />
                  <a
                    href={graftcode.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="graft-mono inline-flex items-center gap-1 text-[11.5px] text-white/60 uppercase hover:text-white"
                  >
                    graftcode.com <ArrowUpRight className="size-3.5" />
                  </a>
                </div>
                <p className="text-muted mt-3 text-[15px] leading-relaxed">
                  Join the grafters community before kickoff and get a head start.
                </p>
                <ul className="mt-5 grid grid-cols-2 gap-2">
                  {graftcode.community.map((c) => (
                    <li key={c.label}>
                      <a
                        href={c.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3 transition-colors hover:bg-white/[0.08]"
                      >
                        <span>
                          <span className="block text-[15px] font-medium text-white">
                            {c.label}
                          </span>
                          <span className="text-subtle block text-[12px]">{c.note}</span>
                        </span>
                        <ArrowUpRight className="size-4 text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                      </a>
                    </li>
                  ))}
                </ul>
                <div className="graft-mono mt-5 flex items-center gap-3 overflow-x-auto rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-[12.5px]">
                  <span className="shrink-0 text-white/35">PS&gt;</span>
                  <code className="shrink-0 text-white/85">{graftcode.install}</code>
                  <span className="ml-auto shrink-0 text-[10.5px] text-white/35 uppercase">
                    Windows
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {people.length ? (
        <section className="pt-24 sm:pt-32">
          <Container>
            <Heading index={no()} label="People" title="Judges" accent="& mentors." />
            <div className="reveal mt-10">
              <People people={people} />
            </div>
          </Container>
        </section>
      ) : null}

      {otherSponsors.length ? (
        <section className="pt-24 sm:pt-32">
          <Container>
            <Heading index={no()} label="Backed by" title="Partners" accent="& sponsors." />
            <div className="reveal mt-10">
              <Sponsors sponsors={otherSponsors} />
            </div>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- FAQ */}
      {program.faqs?.length || eligibility.length || program.rules?.length ? (
        <section id="faqs" className="pt-24 sm:pt-32">
          <Container>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <div>
                <Heading index={no()} label="Questions" title="Good to" accent="know." />
                {eligibility.length ? (
                  <ul className="reveal mt-8 space-y-2">
                    {eligibility.map((e, i) => (
                      <li key={i} className="text-muted flex gap-3 text-[15px] leading-relaxed">
                        <span className="text-[#00ffb2]">✓</span>
                        <span>
                          <RichText text={e} />
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <div className="reveal space-y-6">
                {program.faqs?.length ? <FaqList faqs={program.faqs} /> : null}
                {program.rules?.length ? (
                  <ul className="space-y-2">
                    {program.rules.map((rule, i) => (
                      <li key={`${i}-${rule.title}`}>
                        <details className={accordionItem} name="rules">
                          <summary className={accordionSummary}>
                            <span className="graft-mono text-orange w-8 shrink-0 text-[12px]">
                              R{i + 1}
                            </span>
                            <span className="text-paper flex-1 text-[15px] font-medium tracking-tight">
                              {rule.title}
                            </span>
                            <AccordionIcon />
                          </summary>
                          <div className="prose-gr pr-6 pb-5 pl-17">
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
                ) : null}
              </div>
            </div>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- Final call */}
      <section className="pt-24 pb-16 sm:pt-32 sm:pb-24">
        <Container>
          <div className="reveal relative overflow-hidden rounded-[40px] border border-white/10 bg-[#0e0b0d] px-6 py-16 text-center sm:px-12 sm:py-24">
            <div aria-hidden="true" className="graft-grid absolute inset-0" />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_120%,rgb(227_11_90/0.45),transparent_70%),radial-gradient(40%_50%_at_50%_-10%,rgb(203_44_234/0.25),transparent_70%)]"
            />
            <GraftMark className="relative mx-auto size-12" />
            <p className="relative mt-8 text-[clamp(2.4rem,6vw,4.75rem)] leading-[0.95] font-medium tracking-[-0.055em] text-white">
              Stop wiring code.
              <br />
              <span className="graft-gradient-text">Start building ideas</span>
              <span className="graft-caret" aria-hidden="true" />
            </p>
            {signupsOver ? (
              <div className="relative mt-10 flex justify-center">
                <Link
                  href={`/contact-us?topic=notify&program=${program.slug}`}
                  className="graft-gradient-bg inline-flex min-h-12 items-center gap-2 rounded-full px-7 font-medium text-white"
                >
                  Notify me about the next edition <ArrowRight className="size-4" />
                </Link>
              </div>
            ) : (
              <>
                <p className="text-muted relative mx-auto mt-6 max-w-md text-lg">
                  {target.kind === "platform" ? (
                    <>
                      Registrations close <LocalTime iso={target.closesAt} />.
                    </>
                  ) : (
                    when
                  )}{" "}
                  Free to join, solo or in a team.
                </p>
                <div className="relative mt-10 flex justify-center">
                  {register(
                    "lg",
                    "graft-gradient-bg px-9 shadow-[0_14px_40px_-12px_rgb(227_11_90/0.9)] hover:brightness-110",
                  )}
                </div>
              </>
            )}
          </div>
        </Container>
      </section>

      {more.length ? (
        <section className="pb-20">
          <Container>
            <div className="flex items-end justify-between gap-4">
              <p className="graft-mono text-[12px] text-white/45 uppercase">
                <span className="text-orange">/</span> More on Geek Space
              </p>
              <Link
                href="/hackathons"
                className="graft-mono inline-flex items-center gap-1 text-[12px] text-white/60 uppercase hover:text-white"
              >
                All events <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {more.map((p) => (
                <li key={p.slug} className="reveal">
                  <ProgramCard program={p} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      {preview || signupsOver ? null : (
        <>
          {/* Phones: the action stays in reach on a long page. */}
          <div className="glass-strong fixed inset-x-3 bottom-3 z-40 flex items-center gap-3 rounded-[24px] py-2.5 pr-2.5 pl-3 lg:hidden">
            <GraftMark className="size-7 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{program.title}</p>
              <p className="text-subtle truncate text-[12px]">
                {target.kind === "platform" ? (
                  <>
                    Closes <LocalTime iso={target.closesAt} />
                  </>
                ) : (
                  when
                )}
              </p>
            </div>
            {register("sm", "graft-gradient-bg w-auto shrink-0")}
          </div>
          <div aria-hidden="true" className="h-20 lg:hidden" />
        </>
      )}
    </div>
  );
}
