import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Award,
  Briefcase,
  ChevronRight,
  Coins,
  Gift,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { Inter, JetBrains_Mono } from "next/font/google";
import Link from "next/link";

import { LocalTime } from "@/components/ui/local-time";
import { LogoMark } from "@/components/brand/logo";
import { eventJsonLd } from "@/components/hackathon/hackathon-view";
import { LiveCountdown } from "@/components/hackathon/live-countdown";
import { People } from "@/components/hackathon/people";
import { RegisterButton } from "@/components/hackathon/register-button";
import { countdownFor } from "@/components/hackathon/sidebar";
import { Sponsors } from "@/components/hackathon/sponsors";
import { TrackLinks } from "@/components/hackathon/track-links";
import {
  AccordionIcon,
  accordionItem,
  accordionSummary,
  FaqList,
} from "@/components/shared/faq-list";
import { CountUp } from "@/components/motion/count-up";
import { JsonLd } from "@/components/shared/json-ld";
import { RichText } from "@/components/shared/rich-text";
import { Container } from "@/components/ui/container";
import { futureAgi, launchSections, loopStages } from "@/content/future-agi-hacks";
import type { PublicPerson, PublicWinner } from "@/lib/api/programs";
import { formatLongRange } from "@/lib/dates";
import { eligibilityRules } from "@/lib/eligibility";
import { eventBadge, getProgramStatus, getRegistrationTarget } from "@/lib/programs";
import { breadcrumbJsonLd } from "@/lib/seo";
import { cn } from "@/lib/utils";
import type { Program, ProgramPrize } from "@/types/program";

import { FagiLogo, FagiMark } from "./fagi-mark";
import { HeroScene } from "./hero-scene";
import { LoopOrbit } from "./loop-orbit";
import { MissionNav } from "./mission-nav";
import { MissionTimeline } from "./mission-timeline";
import { ProblemGlyph } from "./problem-glyph";
import { AboutText } from "@/components/hackathon/about-text";

import { ProductStory } from "./product-story";
import { Starfield } from "./starfield";

import "./future-agi-hacks.css";

// "optional": the page never swaps fonts after first paint (the cause of the old flicker);
// with the preload they're almost always ready in time.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "optional" });
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "optional",
});

const PRIZE_ICONS: Record<ProgramPrize["icon"], LucideIcon> = {
  cash: Trophy,
  credits: Coins,
  certificate: Award,
  swag: Gift,
  job: Briefcase,
  other: Sparkles,
};

/** `// NN LABEL` eyebrow and a headline. */
function Heading({
  index,
  label,
  title,
  accent,
  description,
}: {
  index: string;
  label: string;
  title: React.ReactNode;
  accent?: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <div className="max-w-3xl">
      <p className="lp-mono flex items-center gap-2 text-[11.5px] tracking-[0.14em] text-[#71717a] uppercase">
        <span className="text-[#a78bfa]">{`// ${index}`}</span>
        <span className="h-px w-6 bg-[#3f3f46]" />
        {label}
      </p>
      <h2 className="mt-3 text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.05] font-semibold tracking-[-0.04em] text-balance text-white">
        {title} {accent ? <span className="lp-gradient-text">{accent}</span> : null}
      </h2>
      {description ? (
        <p className="mt-3 text-[17px] leading-relaxed text-pretty text-[#a1a1aa]">{description}</p>
      ) : null}
    </div>
  );
}

/**
 * The Future AGI Hacks page: Geek Room's online global hackathon, with
 * Future AGI. Kept short on purpose: a hero, the problem statements, prizes, the schedule and
 * FAQs, with Future AGI itself in one strip. Every event fact comes from the API, so organizers
 * edit it in the console; registration, the countdown and the dashboard link work as usual.
 */
export function FutureAgiHacksView({
  program,
  registrations,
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
  const otherSponsors = (program.sponsors ?? []).filter((s) => !/future\s*agi/i.test(s.name));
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
  const global = program.categories.includes("global-hackathon");
  const reach = global ? "Global" : "India";
  const closes = target.kind === "platform" ? <LocalTime iso={target.closesAt} /> : null;
  // The pool counts up when it's a plain amount such as "$500" or "₹1,00,000".
  const poolText = program.prizePool ?? program.prizes?.[0]?.value ?? "";
  const poolMatch = /^(\D*)([\d,]+)(\D*)$/.exec(poolText);
  const poolNode = poolMatch ? (
    <CountUp
      value={Number(poolMatch[2].replace(/,/g, ""))}
      prefix={poolMatch[1]}
      suffix={poolMatch[3]}
    />
  ) : (
    poolText
  );
  let sectionNo = 0;
  const no = () => String(++sectionNo).padStart(2, "0");

  const register = (size: "sm" | "md" | "lg" = "lg", className?: string) => (
    <RegisterButton target={target} slug={program.slug} size={size} className={className} />
  );
  const primary =
    "lp-violet-bg shadow-[0_14px_40px_-12px_rgb(139_92_246/0.9)] hover:brightness-110";

  const facts = [
    program.prizePool ? { label: "Prize pool", value: program.prizePool } : null,
    { label: "Format", value: program.mode === "online" ? `Online · ${reach}` : program.mode },
    teamSize ? { label: "Team size", value: teamSize } : null,
    joined ? { label: "Registered", value: joined.toLocaleString("en-IN") } : null,
  ].filter((f): f is { label: string; value: string } => f !== null);

  const sections = launchSections.filter((s) =>
    s.id === "about"
      ? program.overview?.length
      : s.id === "problems"
        ? program.themes?.length
        : s.id === "prizes"
          ? program.prizes?.length
          : s.id === "schedule"
            ? program.schedule?.length
            : s.id === "how"
              ? true
              : program.faqs?.length || eligibility.length || program.rules?.length,
  );

  return (
    <div
      className={cn(
        inter.variable,
        jetbrains.variable,
        "launch dark bg-ink text-paper relative isolate -mb-px overflow-clip rounded-b-[40px]",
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
      <section className="relative isolate overflow-hidden pt-28 pb-10 sm:pt-32 lg:min-h-[100svh]">
        <div aria-hidden="true" className="lp-dots absolute inset-0 -z-20" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(45%_55%_at_75%_40%,rgb(109_40_217/0.32),transparent_70%),radial-gradient(35%_40%_at_10%_100%,rgb(129_140_248/0.12),transparent_70%)]"
        />

        <Container className="lp-enter">
          <nav
            aria-label="Breadcrumb"
            className="lp-mono flex items-center gap-1 text-[11.5px] tracking-[0.08em] text-[#71717a] uppercase"
          >
            <Link href="/hackathons" className="transition-colors hover:text-white">
              Events
            </Link>
            <ChevronRight className="size-3.5" />
            <span className="text-[#d4d4d8]">{program.title}</span>
          </nav>

          <div className="mt-6 grid grid-cols-1 items-center gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-8">
            <div>
              <div className="inline-flex items-center gap-3 rounded-full border border-[#27272a] bg-white/[0.03] py-1.5 pr-4 pl-2">
                <span className="flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1">
                  <LogoMark className="h-4" />
                  <span className="text-[13px] font-medium">Geek Room</span>
                </span>
                <span className="lp-mono text-[13px] text-[#a78bfa]">×</span>
                <FagiLogo className="text-[15px] text-white" />
              </div>

              <p className="lp-mono mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] tracking-[0.1em] text-[#a1a1aa] uppercase">
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      status === "ended" ? "bg-[#52525b]" : "lp-blip bg-[#22c55e]",
                    )}
                  />
                  {eventBadge(program).label}
                </span>
                <span className="text-[#3f3f46]">{"//"}</span>
                <span>{global ? "Online · Global" : "Online · India"}</span>
                <span className="text-[#3f3f46]">{"//"}</span>
                <span>{when}</span>
              </p>

              <h1 className="mt-4 text-[clamp(3rem,7.6vw,6.4rem)] leading-[0.92] font-semibold tracking-[-0.055em]">
                {lead ? <span className="lp-silver-text">{lead} </span> : null}
                <span className="lp-gradient-text">{last}</span>
              </h1>

              <p className="mt-5 max-w-xl text-[clamp(1.15rem,2vw,1.4rem)] leading-snug font-medium tracking-[-0.02em] text-[#d4d4d8]">
                AI agents hallucinate.{" "}
                <span className="text-white">Build ones that don&apos;t.</span>
              </p>
              {program.tagline ? (
                <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-pretty text-[#a1a1aa]">
                  {program.tagline}
                </p>
              ) : null}

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {register("lg", primary)}
                <a
                  href={program.themes?.length ? "#problems" : "#schedule"}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[#3f3f46] px-6 text-[14px] font-medium text-[#d4d4d8] transition-colors hover:border-[#71717a] hover:text-white"
                >
                  {program.themes?.length ? "Problem statements" : "Timeline"}{" "}
                  <ArrowDown className="size-4" />
                </a>
              </div>
            </div>

            {/* Phones: a 3D block under the text. Desktop: full-bleed behind the hero (the grid and
                Container are unpositioned, so lg:absolute resolves to the section). */}
            <div className="relative -mx-4 h-[340px] sm:-mx-6 lg:absolute lg:inset-0 lg:-z-20 lg:mx-0 lg:h-auto">
              <HeroScene
                fallback={
                  <>
                    <Starfield />
                    <div className="absolute inset-0 hidden items-center justify-end lg:flex">
                      <div className="w-[46%]">
                        <LoopOrbit />
                      </div>
                    </div>
                  </>
                }
              />
              {/* Desktop: keeps the headline readable over the scene. */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(to_right,rgb(10_10_11/0.9)_22%,transparent_58%)] lg:block"
              />
            </div>
          </div>

          {/* Key facts. */}
          <div className="mt-10 overflow-hidden rounded-[22px] border border-[#27272a] bg-[#0d0d0f]/85 backdrop-blur-md">
            <div
              className="grid grid-cols-2 gap-px bg-[#1f1f23] md:[grid-template-columns:1.4fr_repeat(var(--n),1fr)] max-md:[&>*:last-child:nth-child(even)]:col-span-2"
              style={{ ["--n" as string]: facts.length }}
            >
              <div className="col-span-2 bg-[#0d0d0f] p-5 md:col-span-1">
                {countdown && !preview ? (
                  <LiveCountdown
                    to={countdown.to}
                    label={countdown.label}
                    doneLabel={countdown.done}
                    size="sm"
                    className="[&_li]:rounded-xl [&_li]:bg-white/[0.04] [&_ol]:max-w-[280px]"
                  />
                ) : (
                  <p className="text-lg font-semibold text-white">{when}</p>
                )}
              </div>
              {facts.map((f) => (
                <div key={f.label} className="bg-[#0d0d0f] p-5">
                  <p className="lp-mono text-[10.5px] tracking-[0.14em] text-[#71717a] uppercase">
                    {f.label}
                  </p>
                  <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white capitalize">
                    {f.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <div className="sticky top-[76px] z-30 mt-4 px-3 sm:top-[84px]">
        <MissionNav sections={sections.map((s) => ({ ...s }))} />
      </div>

      {winners.length ? (
        <section className="pt-16">
          <Container>
            <Heading index="00" label="Results" title="And the" accent="winners are" />
            <ol className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {winners.map((w, i) => (
                <li
                  key={`${w.prize}-${w.project}`}
                  className={cn(
                    "rounded-[22px] p-6",
                    i === 0 ? "lp-violet-bg sm:col-span-2" : "lp-panel",
                  )}
                >
                  <p className="lp-mono flex items-center gap-2 text-[11.5px] tracking-[0.1em] text-white/75 uppercase">
                    <Trophy className="size-4" /> {w.prize} · {w.value}
                  </p>
                  <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white">
                    {w.project}
                  </p>
                  <p className="mt-1 text-white/70">by {w.team}</p>
                </li>
              ))}
            </ol>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- Problem statements */}
      {program.themes?.length ? (
        <section id="problems" className="pt-16 sm:pt-20">
          <Container>
            <Heading
              index={no()}
              label="Problem statements"
              title="Pick a problem."
              accent="Ship an agent."
              description="Build an AI agent for one of these, and use Future AGI to show how reliable you made it."
            />
            {program.themes?.length ? (
              <ol className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2">
                {program.themes.map((t, i) => (
                  <li key={t.title} className="lp-panel group flex gap-5 rounded-[22px] p-6 sm:p-7">
                    <ProblemGlyph index={i} />
                    <div className="min-w-0">
                      <p className="lp-mono text-[10.5px] tracking-[0.14em] text-[#a78bfa]">
                        PROBLEM {String(i + 1).padStart(2, "0")}
                      </p>
                      <p className="mt-1 text-xl font-semibold tracking-[-0.025em] text-white">
                        {t.title}
                      </p>
                      <p className="mt-2 text-[15px] leading-relaxed text-[#a1a1aa]">
                        {t.description}
                      </p>
                      <TrackLinks links={t.links} className="mt-4" />
                    </div>
                  </li>
                ))}
              </ol>
            ) : null}
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- About */}
      {program.overview?.length ? (
        <section id="about" className="pt-16 sm:pt-20">
          <Container>
            <Heading index={no()} label="About" title={`About ${program.title}`} />
            <div className="lp-panel lp-panel-static mt-8 max-w-3xl rounded-[24px] p-6 text-[16px] leading-relaxed text-[#d4d4d8] sm:p-8 [&_p+p]:mt-4 [&_strong]:text-white">
              <AboutText paragraphs={program.overview} />
            </div>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- How it works */}
      <ProductStory />

      {/* ---------------------------------------------------------------- Prizes */}
      {program.prizes?.length ? (
        <section id="prizes" className="pt-16 sm:pt-20">
          <Container>
            <Heading index={no()} label="Prizes" title="What's" accent="up for grabs." />
            <div className="mt-8 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)]">
              <div className="relative overflow-hidden rounded-[24px] border border-[#8b5cf6]/40 bg-[#0d0b14] p-7">
                <div
                  aria-hidden="true"
                  className="absolute -top-24 -right-24 size-72 rounded-full bg-[radial-gradient(closest-side,rgb(139_92_246/0.5),transparent)]"
                />
                <div aria-hidden="true" className="lp-shimmer absolute inset-0" />
                <p className="lp-mono relative text-[11px] tracking-[0.14em] text-[#a78bfa]">
                  TOTAL PRIZE POOL
                </p>
                <p className="lp-silver-text relative mt-3 text-[clamp(3.2rem,6vw,4.6rem)] leading-[0.9] font-semibold tracking-[-0.06em]">
                  {poolNode}
                </p>
              </div>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {program.prizes.map((p, i) => {
                  const Icon = PRIZE_ICONS[p.icon];
                  return (
                    <li key={`${i}-${p.title}`} className="lp-panel rounded-[20px] p-5">
                      <Icon
                        className={cn("size-5", i === 0 ? "text-[#a78bfa]" : "text-[#71717a]")}
                      />
                      <p className="mt-4 text-[1.6rem] leading-none font-semibold tracking-[-0.04em] text-white">
                        {p.value}
                      </p>
                      <p className="mt-2 text-[14px] font-medium text-[#d4d4d8]">{p.title}</p>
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
        <section id="schedule" className="pt-16 sm:pt-20">
          <Container>
            <Heading index={no()} label="Schedule" title="From kickoff" accent="to demo day." />
            <div className="lp-panel lp-panel-static mt-8 rounded-[24px] p-6 sm:p-8">
              <MissionTimeline stages={program.schedule} />
            </div>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- Built with Future AGI */}
      <section className="pt-16 sm:pt-20">
        <Container>
          <div className="lp-panel lp-panel-static flex flex-col gap-6 rounded-[24px] p-6 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <FagiMark className="size-10 shrink-0" />
              <div>
                <p className="text-lg font-semibold text-white">Built with Future AGI</p>
                <p className="mt-1 max-w-md text-[15px] leading-relaxed text-[#a1a1aa]">
                  {futureAgi.line}
                </p>
                <ul className="lp-mono mt-3 flex flex-wrap gap-1.5 text-[10.5px] tracking-[0.1em]">
                  {loopStages.map((s) => (
                    <li
                      key={s.key}
                      className="rounded-md border border-[#27272a] px-2 py-1 text-[#a78bfa]"
                    >
                      {s.title.toUpperCase()}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {futureAgi.links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#3f3f46] px-4 text-[13.5px] font-medium text-[#d4d4d8] transition-colors hover:border-[#71717a] hover:text-white"
                >
                  {l.label} <ArrowUpRight className="size-3.5" />
                </a>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {people.length ? (
        <section className="pt-16 sm:pt-20">
          <Container>
            <Heading index={no()} label="People" title="Judges" accent="& mentors." />
            <div className="mt-8">
              <People people={people} />
            </div>
          </Container>
        </section>
      ) : null}

      {otherSponsors.length ? (
        <section className="pt-16 sm:pt-20">
          <Container>
            <Heading index={no()} label="Backed by" title="Partners" accent="& sponsors." />
            <div className="mt-8">
              <Sponsors sponsors={otherSponsors} />
            </div>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- FAQ */}
      {program.faqs?.length || eligibility.length || program.rules?.length ? (
        <section id="faqs" className="pt-16 sm:pt-20">
          <Container>
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]">
              <div>
                <Heading index={no()} label="FAQ" title="Good" accent="to know." />
                {eligibility.length ? (
                  <ul className="mt-6 space-y-2">
                    {eligibility.map((e, i) => (
                      <li key={i} className="flex gap-3 text-[15px] leading-relaxed text-[#a1a1aa]">
                        <span className="text-[#22c55e]">✓</span>
                        <span>
                          <RichText text={e} />
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <div className="space-y-6">
                {program.faqs?.length ? <FaqList faqs={program.faqs} /> : null}
                {program.rules?.length ? (
                  <ul className="space-y-2">
                    {program.rules.map((rule, i) => (
                      <li key={`${i}-${rule.title}`}>
                        <details className={accordionItem} name="rules">
                          <summary className={accordionSummary}>
                            <span className="lp-mono w-8 shrink-0 text-[12px] text-[#a78bfa]">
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
      <section className="pt-16 pb-16 sm:pt-20 sm:pb-20">
        <Container>
          <div className="relative overflow-hidden rounded-[28px] border border-[#27272a] bg-[#0b0b0d] px-6 py-12 text-center sm:px-10 sm:py-14">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(55%_80%_at_50%_120%,rgb(139_92_246/0.45),transparent_70%)]"
            />
            <p className="relative text-[clamp(1.9rem,4vw,3rem)] leading-tight font-semibold tracking-[-0.045em]">
              <span className="lp-silver-text">Your agent is </span>
              <span className="lp-gradient-text">ready for launch.</span>
            </p>
            {signupsOver ? (
              <div className="relative mt-7 flex justify-center">
                <Link
                  href={`/contact-us?topic=notify&program=${program.slug}`}
                  className="lp-violet-bg inline-flex min-h-12 items-center gap-2 rounded-full px-7 font-medium text-white"
                >
                  Notify me about the next one <ArrowRight className="size-4" />
                </Link>
              </div>
            ) : (
              <>
                <p className="relative mx-auto mt-3 max-w-md text-[16px] text-[#a1a1aa]">
                  {closes ? <>Registrations close {closes}. </> : ""}Free, solo or in a team.
                </p>
                <div className="relative mt-7 flex justify-center">
                  {register("lg", cn(primary, "px-9"))}
                </div>
              </>
            )}
          </div>
        </Container>
      </section>

      {preview || signupsOver ? null : (
        <>
          {/* Phones: the action stays in reach on a long page. */}
          <div className="glass-strong fixed inset-x-3 bottom-3 z-40 flex items-center gap-3 rounded-[20px] py-2.5 pr-2.5 pl-3 lg:hidden">
            <FagiMark className="size-7 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{program.title}</p>
              <p className="truncate text-[12px] text-[#71717a]">
                {closes ? <>Closes {closes}</> : when}
              </p>
            </div>
            {register("sm", "lp-violet-bg w-auto shrink-0")}
          </div>
          <div aria-hidden="true" className="h-20 lg:hidden" />
        </>
      )}
    </div>
  );
}
