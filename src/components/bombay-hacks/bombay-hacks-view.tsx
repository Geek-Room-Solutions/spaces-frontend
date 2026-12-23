import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Award,
  Briefcase,
  ChevronRight,
  Coins,
  Gift,
  MapPin,
  Sparkles,
  TrainFront,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { Anton, DM_Sans, Kalam, Space_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";

import { LocalTime } from "@/components/ui/local-time";
import { LogoMark } from "@/components/brand/logo";
import { AboutText } from "@/components/hackathon/about-text";
import { eventJsonLd } from "@/components/hackathon/hackathon-view";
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
  audiences,
  boardMessages,
  bombaySections,
  icitStats,
  perks,
  stations,
  tourStops,
  traditions,
  venue,
} from "@/content/bombay-hacks";
import { impactStats } from "@/content/stats";
import type { PublicPerson, PublicWinner } from "@/lib/api/programs";
import { formatLongRange } from "@/lib/dates";
import { eligibilityRules } from "@/lib/eligibility";
import { getProgramStatus, getRegistrationTarget } from "@/lib/programs";
import { breadcrumbJsonLd } from "@/lib/seo";
import { cn } from "@/lib/utils";
import type { Program, ProgramPrize } from "@/types/program";

import { FlapCountdown } from "./flap-countdown";
import { AutoTour } from "./auto-tour";
import { BombayRoad } from "./bombay-road";
import { GatewayScene } from "./gateway-scene";
import { LedBoard } from "./led-board";
import { MumbaiIcon } from "./mumbai-icons";
import { RouteMap } from "./route-map";
import { StationNav } from "./station-nav";

import "./bombay-hacks.css";
import { asset } from "@/lib/asset";

const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bh-display",
  display: "swap",
});
const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-bh-mono",
  display: "swap",
});
const kalam = Kalam({
  subsets: ["devanagari", "latin"],
  weight: "700",
  variable: "--font-bh-deva",
  display: "swap",
});
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-bh-sans", display: "swap" });

const PRIZE_ICONS: Record<ProgramPrize["icon"], LucideIcon> = {
  cash: Trophy,
  credits: Coins,
  certificate: Award,
  swag: Gift,
  job: Briefcase,
  other: Sparkles,
};

/** Pink `STOP NN · LABEL` eyebrow and a big poster headline. */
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
      <p className="bh-mono text-[11.5px] text-[#ff2e93]">
        Stop {index} <span className="text-[#ffd400]">✦</span> {label}
      </p>
      <h2 className="bh-display mt-4 text-[clamp(2.8rem,6.4vw,5.4rem)] text-[#ffd400]">
        {title} {accent ? <span className="bh-outline">{accent}</span> : null}
      </h2>
      {description ? (
        <p className="text-muted mt-5 text-lg leading-relaxed text-pretty">{description}</p>
      ) : null}
    </div>
  );
}

/**
 * The Bombay Hacks page: Geek Room × ICIT's in-person hackathon in Mumbai, dressed as a Bombay
 * street poster (kaali-peeli yellow, the Gateway of India, local-train boards) with motion
 * throughout. Every event fact still comes from the API, so the organizer edits it in the
 * console like any program; registration, the countdown and the dashboard link work as usual.
 */
export function BombayHacksView({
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
  const when = program.dateLabel ?? formatLongRange(program.startDate, program.endDate);
  // "BLA Business Park, Goregaon East" + Mumbai → "BLA Business Park" / "Goregaon East, Mumbai".
  const [place, ...locality] = (
    program.venue && program.venue !== "Online" ? program.venue : venue.name
  )
    .split(",")
    .map((part) => part.trim());
  const city = program.cityName ?? "Mumbai";
  const where = place;
  const area = city;
  const locale = [...locality, city].filter(Boolean).join(", ");
  const words = program.title.trim().split(/\s+/);
  const first = words.slice(0, -1).join(" ") || program.title;
  const last = words.length > 1 ? words[words.length - 1] : "";
  const teamSize = program.teamSize
    ? program.teamSize.min === program.teamSize.max
      ? `${program.teamSize.max}`
      : `${program.teamSize.min}–${program.teamSize.max}`
    : null;
  // Everyone registered, each team member counted.
  const joined = registrations ?? program.registered;
  const open = target.kind === "platform";
  // The departure board announces the head count too.
  const messages = joined
    ? [
        boardMessages[0],
        `${joined.toLocaleString("en-IN")} BUILDERS ABOARD`,
        ...boardMessages.slice(1),
      ]
    : boardMessages;
  let sectionNo = 0;
  const no = () => String(++sectionNo).padStart(2, "0");

  const register = (size: "sm" | "md" | "lg" = "lg", className?: string) => (
    <RegisterButton target={target} slug={program.slug} size={size} className={className} />
  );
  const primary =
    "rounded-none border-2 border-[#0e0e0e] bg-[#ffd400] font-bold text-[#0e0e0e] shadow-[5px_5px_0_#ff2e93] hover:bg-[#ffe14d] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[7px_7px_0_#ff2e93]";

  const board = [
    { k: "When", v: when },
    { k: "Where", v: [place, ...locality].join(", ") },
    { k: "Entry", v: "Free" },
    teamSize ? { k: "Team", v: `${teamSize} builders` } : null,
    joined ? { k: "Aboard", v: joined.toLocaleString("en-IN") } : null,
  ].filter((r): r is { k: string; v: string } => r !== null);

  const sections = bombaySections.filter((s) =>
    s.id === "tracks"
      ? program.themes?.length || status !== "ended"
      : s.id === "schedule"
        ? program.schedule?.length
        : s.id === "faqs"
          ? program.faqs?.length || eligibility.length || program.rules?.length
          : true,
  );
  // The 3D auto tour stops at a landmark for each section that's on the page.
  const tour = tourStops
    .map((t) => ({ ...t, sectionLabel: sections.find((s) => s.id === t.section)?.label ?? "" }))
    .filter((t) => t.sectionLabel);

  return (
    <div
      className={cn(
        anton.variable,
        spaceMono.variable,
        kalam.variable,
        dmSans.variable,
        "bombay dark bg-ink text-paper relative isolate -mb-px overflow-clip rounded-b-[40px]",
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
      <section className="relative isolate overflow-hidden pt-24 sm:pt-28">
        <div
          aria-hidden="true"
          className="bh-halftone absolute inset-0 -z-10 [mask-image:radial-gradient(70%_70%_at_70%_40%,#000,transparent_80%)]"
        />
        <div aria-hidden="true" className="bh-checker absolute inset-x-0 top-0" />

        <Container>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <nav
              aria-label="Breadcrumb"
              className="bh-mono animate-fade-up flex items-center gap-1 text-[11px] text-[#fff8e1]/55"
            >
              <Link href="/hackathons" className="transition-colors hover:text-[#ffd400]">
                Events
              </Link>
              <ChevronRight className="size-3.5" />
              <span className="text-[#ffd400]">{program.title}</span>
            </nav>
            <div className="animate-fade-up flex items-center gap-3 [animation-delay:60ms]">
              <span className="bh-mono text-[10.5px] text-[#ffd400]">Organised by</span>
              <span className="flex items-center gap-2 border-2 border-[#ffd400] px-2.5 py-1">
                <LogoMark className="h-4" />
                <span className="text-[13px] font-bold">Geek Room</span>
              </span>
              <span className="bh-mono text-[#ffd400]">×</span>
              <Image
                src={asset("/images/programs/bombay-hacks/icit.png")}
                alt="ICIT India"
                width={1303}
                height={753}
                className="h-9 w-auto"
              />
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            <div>
              <p className="bh-mono animate-fade-up text-[12px] text-[#ffd400] [animation-delay:80ms]">
                <MapPin className="mr-1.5 inline size-3.5 -translate-y-px" />
                {area} · Maharashtra
              </p>
              <h1 className="bh-display animate-fade-up mt-4 [animation-delay:120ms]">
                <span className="block text-[clamp(5rem,15vw,11rem)] text-[#ffd400]">{first}</span>
                {last ? (
                  <span className="bh-outline block text-[clamp(5rem,15vw,11rem)]">{last}</span>
                ) : null}
              </h1>

              <div className="mt-6 flex flex-wrap items-center gap-5">
                <span className="bh-sticker bh-deva inline-block bg-[#ff2e93] px-5 py-2 text-[clamp(1.8rem,4vw,2.6rem)] leading-tight text-[#0e0e0e]">
                  बम्बई हैक्स
                </span>
                <span className="bh-mono animate-fade-up text-[13px] text-[#ff2e93] [animation-delay:500ms]">
                  Code kar, bhidu.
                </span>
              </div>

              <dl className="animate-fade-up mt-9 grid grid-cols-1 gap-6 [animation-delay:300ms] sm:grid-cols-[auto_1fr] sm:gap-10">
                <div>
                  <dt className="bh-mono text-[10.5px] text-[#ff2e93]">When</dt>
                  <dd className="bh-display mt-1.5 text-[2.1rem] text-[#ffd400]">{when}</dd>
                </div>
                <div>
                  <dt className="bh-mono text-[10.5px] text-[#ff2e93]">Where</dt>
                  <dd className="bh-display mt-1.5 text-[2.1rem] leading-[0.95] text-[#ffd400]">
                    {where}
                    <br />
                    <span className="text-[#fff8e1]">{locale}</span>
                  </dd>
                </div>
              </dl>

              <div className="animate-fade-up mt-9 flex flex-wrap items-center gap-4 [animation-delay:380ms]">
                {register("lg", primary)}
                {joined ? (
                  <p className="bh-sticker inline-flex items-baseline gap-2 border-2 border-[#0e0e0e] bg-[#fff8e1] px-4 py-2 text-[#0e0e0e]">
                    <span className="bh-display text-[1.9rem] leading-none tabular-nums">
                      {joined.toLocaleString("en-IN")}
                    </span>
                    <span className="bh-mono text-[11px] leading-tight">
                      {joined === 1 ? "bhidu" : "bhidus"} already aboard
                      {open ? (
                        <>
                          <br />
                          <span className="text-[#ff2e93]">Chal, tu bhi aa.</span>
                        </>
                      ) : null}
                    </span>
                  </p>
                ) : null}
                <a
                  href="#mumbai"
                  className="bh-mono inline-flex min-h-12 items-center gap-2 border-2 border-[#fff8e1]/30 px-5 text-[12px] text-[#fff8e1]/85 transition-colors hover:border-[#ffd400] hover:text-[#ffd400]"
                >
                  Aamchi Mumbai <ArrowDown className="size-4" />
                </a>
              </div>
            </div>

            <div className="animate-fade-up relative [animation-delay:150ms]">
              <GatewayScene />
            </div>
          </div>
        </Container>

        {/* Tilted station ticker, as on the poster. */}
        <div className="relative mt-10 -rotate-2 border-y-4 border-[#0e0e0e] bg-[#ffd400] py-3 sm:mt-14">
          <Marquee
            duration={38}
            gap="2rem"
            listClassName="bh-display text-[clamp(1.6rem,3.4vw,2.6rem)] text-[#0e0e0e]"
          >
            {stations.map((s) => (
              <li key={s} className="flex items-center gap-8 whitespace-nowrap">
                <span>{s}</span>
                <span className="text-[#ff2e93]">✦</span>
              </li>
            ))}
          </Marquee>
        </div>

        {/* Departure board. */}
        <Container className="relative mt-12 pb-6">
          <div className="border-2 border-[#ffd400] bg-[#121212] shadow-[8px_8px_0_#ff2e93]">
            <LedBoard messages={messages} className="m-3 rounded-none sm:m-4" />
            <div className="grid grid-cols-1 gap-px bg-[#ffd400]/20 lg:grid-cols-[auto_1fr]">
              <div className="bg-[#121212] p-5 sm:p-7">
                {countdown && !preview ? (
                  <FlapCountdown
                    to={countdown.to}
                    label={countdown.label}
                    doneLabel={countdown.done}
                  />
                ) : (
                  <p className="bh-display text-4xl text-[#ffd400]">{when}</p>
                )}
              </div>
              <dl className="grid grid-cols-2 gap-px bg-[#ffd400]/20 [&>*:last-child:nth-child(odd)]:col-span-2">
                {board.map((r) => (
                  <div key={r.k} className="bg-[#121212] p-5 sm:p-6">
                    <dt className="bh-mono text-[10.5px] text-[#ff2e93]">{r.k}</dt>
                    <dd className="bh-display mt-2 text-[1.3rem] leading-[1] text-[#fff8e1] sm:text-[1.7rem]">
                      {r.v}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Container>
        <div aria-hidden="true" className="bh-checker mt-10" />
      </section>

      <AutoTour stops={tour} />

      <div className="sticky top-[76px] z-30 mt-8 px-3 sm:top-[84px]">
        <StationNav sections={sections.map((s) => ({ ...s }))} />
      </div>

      {winners.length ? (
        <section className="pt-20">
          <Container>
            <Heading index="00" label="Results" title="Ekdum" accent="winners." />
            <ol className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {winners.map((w, i) => (
                <li
                  key={`${w.prize}-${w.project}`}
                  className={cn(
                    "reveal bh-card p-7",
                    i === 0 && "bg-[#ffd400] text-[#0e0e0e] sm:col-span-2",
                  )}
                >
                  <p className="bh-mono flex items-center gap-2 text-[11px]">
                    <Trophy className="size-4" /> {w.prize} · {w.value}
                  </p>
                  <p className="bh-display mt-3 text-4xl">{w.project}</p>
                  <p className="mt-1 opacity-75">by {w.team}</p>
                </li>
              ))}
            </ol>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- Aamchi Mumbai */}
      <section id="mumbai" className="pt-24 sm:pt-32">
        <Container>
          <Heading
            index={no()}
            label="Aamchi Mumbai"
            title="The city that"
            accent="never stops."
            description="Bombay builds at a scale and speed no other city matches, and it runs on traditions every hacker can learn from. Here's the city you're coding in."
          />
          <ul className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {traditions.map((t, i) => (
              <li
                key={t.key}
                className="bh-card reveal flex flex-col p-6"
                style={{ animationDelay: `${(i % 3) * 80}ms` }}
              >
                <div className="flex items-start justify-between gap-4">
                  <MumbaiIcon name={t.key} className="size-16" />
                  <span className="bh-mono bg-[#ff2e93] px-2 py-1 text-[10px] text-white">
                    {t.tag}
                  </span>
                </div>
                <p className="bh-display mt-6 text-[1.9rem] text-[#ffd400]">{t.name}</p>
                <p className="text-muted mt-3 flex-1 text-[15px] leading-relaxed">{t.body}</p>
                <p className="mt-5 border-t-2 border-dashed border-[#ffd400]/30 pt-4 text-[14px] font-semibold text-[#fff8e1]">
                  <span className="bh-mono mr-2 text-[10px] text-[#ff2e93]">Hack lesson</span>
                  {t.lesson}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- Why join */}
      <section id="why" className="pt-24 sm:pt-32">
        <Container>
          <Heading
            index={no()}
            label="Why join"
            title="Students meet"
            accent="professionals."
            description="One day, one room, two kinds of builders. Students get to build with people who ship for a living; professionals get a day to build what they actually want to."
          />
          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {audiences.map((a, i) => (
              <div
                key={a.who}
                className={cn(
                  "reveal relative overflow-hidden border-2 p-7 sm:p-9",
                  i === 0
                    ? "border-[#ffd400] bg-[#ffd400] text-[#0e0e0e] shadow-[8px_8px_0_#ff2e93]"
                    : "border-[#ffd400] bg-[#141414] shadow-[8px_8px_0_#ffd400]",
                )}
              >
                <p
                  className={cn(
                    "bh-mono text-[11px]",
                    i === 0 ? "text-[#0e0e0e]/70" : "text-[#ff2e93]",
                  )}
                >
                  For
                </p>
                <p
                  className={cn(
                    "bh-display mt-2 text-[3.2rem]",
                    i === 0 ? "text-[#0e0e0e]" : "text-[#ffd400]",
                  )}
                >
                  {a.who}
                </p>
                <p
                  className={cn(
                    "mt-3 text-lg font-semibold",
                    i === 0 ? "text-[#0e0e0e]" : "text-[#fff8e1]",
                  )}
                >
                  {a.line}
                </p>
                <ul className="mt-6 space-y-3">
                  {a.points.map((p) => (
                    <li
                      key={p}
                      className={cn(
                        "flex gap-3 text-[15px] leading-relaxed",
                        i === 0 ? "text-[#0e0e0e]/85" : "text-muted",
                      )}
                    >
                      <span className={i === 0 ? "text-[#ff2e93]" : "text-[#ffd400]"}>✦</span>
                      {p}
                    </li>
                  ))}
                </ul>
                <TrainFront
                  aria-hidden="true"
                  className={cn(
                    "absolute -right-4 -bottom-4 size-32 rotate-[-8deg]",
                    i === 0 ? "text-[#0e0e0e]/10" : "text-[#ffd400]/10",
                  )}
                />
              </div>
            ))}
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {perks.map((p) => (
              <li
                key={p.label}
                className="reveal border-2 border-dashed border-[#ffd400]/40 p-4 text-center"
              >
                <p className="bh-display text-[1.25rem] text-[#ffd400]">{p.label}</p>
                <p className="text-subtle mt-1 text-[12.5px]">{p.note}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- Tracks */}
      {program.themes?.length || status !== "ended" ? (
        <section id="tracks" className="pt-24 sm:pt-32">
          <Container>
            <Heading
              index={no()}
              label="Tracks"
              title="Pick your"
              accent="ticket."
              description={
                program.themes?.length
                  ? "Problems straight from the streets of Bombay. Choose one, or bring your own."
                  : "Problems straight from the streets of Bombay, announced soon."
              }
            />
            {program.themes?.length ? (
              <ul className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
                {program.themes.map((t, i) => (
                  <li key={t.title} className="bh-ticket reveal flex">
                    <div className="flex w-20 shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-[#0e0e0e]/30 bg-[#ffd400] px-2 py-6">
                      <span className="bh-mono text-[9px] text-[#0e0e0e]/70">Track</span>
                      <span className="bh-display text-5xl text-[#0e0e0e]">{i + 1}</span>
                    </div>
                    <div className="min-w-0 flex-1 p-6 pr-8">
                      <p className="bh-mono text-[9.5px] text-[#ff2e93]">
                        Second class · {stations[(i * 3) % stations.length]} ⇄ Goregaon
                      </p>
                      <p className="bh-display mt-2 text-[1.9rem] text-[#0e0e0e]">{t.title}</p>
                      <p className="mt-2 text-[14.5px] leading-relaxed text-[#0e0e0e]/75">
                        {t.description}
                      </p>
                      <TrackLinks links={t.links} className="mt-4" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="bh-card reveal mt-12 p-7">
                <p className="bh-display text-3xl text-[#ffd400]">To be announced soon</p>
                <p className="text-muted mt-2">
                  Problem statements will be announced soon. Stay tuned.
                </p>
              </div>
            )}
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- Prizes (when set) */}
      {program.prizes?.length ? (
        <section id="prizes" className="pt-24 sm:pt-32">
          <Container>
            <Heading index={no()} label="Prizes" title="Jeeto" accent="Bombay." />
            <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
              {program.prizePool ? (
                <div className="reveal border-2 border-[#0e0e0e] bg-[#ffd400] p-8 text-[#0e0e0e] shadow-[8px_8px_0_#ff2e93] sm:p-10">
                  <p className="bh-mono text-[11px]">Total prize pool</p>
                  <p className="bh-display mt-3 text-[clamp(3.6rem,8vw,6rem)]">
                    {program.prizePool}
                  </p>
                </div>
              ) : null}
              <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {program.prizes.map((p, i) => {
                  const Icon = PRIZE_ICONS[p.icon];
                  return (
                    <li key={`${i}-${p.title}`} className="bh-card reveal p-6">
                      <Icon className="size-5 text-[#ff2e93]" />
                      <p className="bh-display mt-5 text-[2rem] text-[#ffd400]">{p.value}</p>
                      <p className="mt-1 font-semibold">{p.title}</p>
                      {p.description ? (
                        <p className="text-muted mt-1 text-sm">{p.description}</p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- Route */}
      {program.schedule?.length ? (
        <section id="schedule" className="pt-24 sm:pt-32">
          <Container>
            <Heading index={no()} label="The route" title="All stations" accent="to demo." />
            <div className="reveal mt-12 border-2 border-[#ffd400]/40 bg-[#121212] p-6 sm:p-10">
              <RouteMap stages={program.schedule} />
            </div>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- About + organisers */}
      <section className="pt-24 sm:pt-32">
        <Container>
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
            <div>
              <Heading index={no()} label="The event" title="About" accent={program.title} />
              <div className="prose-gr reveal mt-8 text-[16px]">
                <AboutText paragraphs={program.overview} />
              </div>
            </div>
            <div className="reveal space-y-6">
              <div className="bh-card p-7 sm:p-8">
                <div className="flex items-center gap-3">
                  <LogoMark className="h-6" />
                  <p className="bh-display text-[1.8rem] text-[#ffd400]">Geek Room</p>
                </div>
                <p className="text-muted mt-3 text-[15px] leading-relaxed">
                  India&apos;s builder community: hackathons, meetups and hiring challenges that put
                  students and professionals in the same room. Bombay Hacks brings it to Mumbai.
                </p>
                <dl className="mt-7 grid grid-cols-2 gap-x-4 gap-y-6">
                  {impactStats.map((s) => (
                    <div key={s.label} className="flex flex-col">
                      <dt className="text-subtle order-2 mt-1.5 text-[13px] leading-snug">
                        {s.label}
                      </dt>
                      <dd className="bh-display text-[2.4rem] text-[#ffd400]">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="border-2 border-dashed border-[#ffd400]/40 p-6 sm:p-7">
                <div className="flex items-center gap-5">
                  <Image
                    src={asset("/images/programs/bombay-hacks/icit.png")}
                    alt="ICIT India"
                    width={1303}
                    height={753}
                    className="h-16 w-auto shrink-0"
                  />
                  <p className="text-muted text-[15px] leading-relaxed">
                    Co-organising Bombay Hacks with Geek Room.
                  </p>
                </div>
                <dl className="mt-7 grid grid-cols-3 gap-x-4">
                  {icitStats.map((s) => (
                    <div key={s.label} className="flex flex-col">
                      <dt className="text-subtle order-2 mt-1.5 text-[13px] leading-snug">
                        {s.label}
                      </dt>
                      <dd className="bh-display text-[2.4rem] text-[#ffd400]">{s.value}</dd>
                    </div>
                  ))}
                </dl>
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

      {program.sponsors?.length ? (
        <section className="pt-24 sm:pt-32">
          <Container>
            <Heading index={no()} label="Backed by" title="Partners" accent="& sponsors." />
            <div className="reveal mt-10">
              <Sponsors sponsors={program.sponsors} />
            </div>
          </Container>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- Venue */}
      <section id="venue" className="pt-24 sm:pt-32">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
            <Heading
              index={no()}
              label="Venue"
              title="See you in"
              accent="Goregaon."
              description="Take the Western line local to Goregaon and head east. We'll take it from there."
            />
            <div className="reveal border-2 border-[#0e0e0e] bg-[#ffd400] p-7 text-[#0e0e0e] shadow-[8px_8px_0_#ff2e93] sm:p-9">
              <p className="bh-mono text-[11px] text-[#0e0e0e]/70">Venue</p>
              <p className="bh-display mt-2 text-[2.6rem]">{where}</p>
              <p className="mt-1 text-lg font-semibold">{locale}</p>
              <div className="mt-6 flex items-center gap-3 border-t-2 border-dashed border-[#0e0e0e]/30 pt-5">
                <TrainFront className="size-6" />
                <p className="text-[15px] font-medium">Nearest local: {venue.nearest}</p>
              </div>
              <a
                href={venue.maps}
                target="_blank"
                rel="noopener noreferrer"
                className="bh-mono mt-6 inline-flex items-center gap-2 bg-[#0e0e0e] px-4 py-2.5 text-[11.5px] text-[#ffd400] transition-transform hover:-translate-y-0.5"
              >
                Open in Maps <ArrowUpRight className="size-4" />
              </a>
            </div>
          </div>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- FAQ */}
      {program.faqs?.length || eligibility.length || program.rules?.length ? (
        <section id="faqs" className="pt-24 sm:pt-32">
          <Container>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <div>
                <Heading index={no()} label="Questions" title="Kya" accent="scene hai?" />
                {eligibility.length ? (
                  <ul className="reveal mt-8 space-y-2">
                    {eligibility.map((e, i) => (
                      <li key={i} className="text-muted flex gap-3 text-[15px] leading-relaxed">
                        <span className="text-[#ffd400]">✦</span>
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
                            <span className="bh-mono w-8 shrink-0 text-[11px] text-[#ff2e93]">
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
          <div className="reveal relative overflow-hidden border-4 border-[#0e0e0e] bg-[#ffd400] text-center text-[#0e0e0e] shadow-[10px_10px_0_#ff2e93]">
            <div aria-hidden="true" className="bh-checker" />
            <div className="px-6 py-14 sm:px-12 sm:py-20">
              <p className="bh-deva text-[clamp(1.6rem,3.4vw,2.4rem)] text-[#ff2e93]">
                चलो, बम्बई!
              </p>
              <p className="bh-display mt-3 text-[clamp(3.4rem,9vw,7.5rem)]">Chalo, Bombay.</p>
              <p className="mx-auto mt-4 max-w-md text-lg font-medium">
                {signupsOver ? (
                  "This one's wrapped. Catch the next local."
                ) : target.kind === "platform" ? (
                  <>
                    Registrations close <LocalTime iso={target.closesAt} />. Free entry, solo or in
                    a team.
                  </>
                ) : (
                  when
                )}
              </p>
              <div className="mt-9 flex justify-center">
                {signupsOver ? (
                  <Link
                    href={`/contact-us?topic=notify&program=${program.slug}`}
                    className="bh-mono inline-flex min-h-12 items-center gap-2 bg-[#0e0e0e] px-6 text-[12px] text-[#ffd400]"
                  >
                    Notify me <ArrowRight className="size-4" />
                  </Link>
                ) : (
                  register(
                    "lg",
                    "rounded-none border-2 border-[#0e0e0e] bg-[#0e0e0e] px-9 font-bold text-[#ffd400] shadow-[5px_5px_0_#ff2e93] hover:bg-[#1f1f1f]",
                  )
                )}
              </div>
            </div>
            <div aria-hidden="true" className="bh-checker" />
          </div>
        </Container>
      </section>

      {more.length ? (
        <section className="pb-20">
          <Container>
            <div className="flex items-end justify-between gap-4">
              <p className="bh-mono text-[11px] text-[#ff2e93]">More on Spaces</p>
              <Link
                href="/hackathons"
                className="bh-mono inline-flex items-center gap-1 text-[11px] text-[#fff8e1]/70 hover:text-[#ffd400]"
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

      {/* The auto-rickshaw guide and Bombay FM. The radio stays off in the console preview, whose
          page policy doesn't allow the YouTube frame. */}
      <BombayRoad stops={sections.map(({ id, label }) => ({ id, label }))} radio={!preview} />

      {preview || signupsOver ? null : (
        <>
          {/* Phones: the action stays in reach on a long page. */}
          <div className="fixed inset-x-3 bottom-3 z-40 flex items-center gap-3 border-2 border-[#ffd400] bg-[#0e0e0e]/95 py-2.5 pr-2.5 pl-3 shadow-[4px_4px_0_#ff2e93] backdrop-blur-md lg:hidden">
            <TrainFront className="size-6 shrink-0 text-[#ffd400]" />
            <div className="min-w-0 flex-1">
              <p className="bh-display truncate text-lg text-[#ffd400]">{program.title}</p>
              <p className="truncate text-[12px] text-[#fff8e1]/60">
                {target.kind === "platform" ? (
                  <>
                    Closes <LocalTime iso={target.closesAt} />
                  </>
                ) : (
                  when
                )}
              </p>
            </div>
            {register(
              "sm",
              "w-auto shrink-0 rounded-none bg-[#ffd400] font-bold text-[#0e0e0e] hover:bg-[#ffe14d]",
            )}
          </div>
          <div aria-hidden="true" className="h-20 lg:hidden" />
        </>
      )}
    </div>
  );
}
