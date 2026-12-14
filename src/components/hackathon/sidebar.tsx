import type { ReactNode } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Globe2,
  CalendarClock,
  FileCheck2,
  Mail,
  MapPin,
  ShieldCheck,
  Trophy,
  Users,
  UserCheck,
  AtSign,
  Ticket,
  type LucideIcon,
} from "lucide-react";

import { LocalTime } from "@/components/ui/local-time";
import { siteConfig } from "@/config/site";
import { mapsUrl } from "@/lib/calendar";
import { fullAddress, placeLabel } from "@/lib/location";
import { formatLongRange, toDate, toEndDate } from "@/lib/dates";
import {
  getProgramStatus,
  getRegistrationTarget,
  registrationClosesAt,
  seatsLeft,
  programCounts,
  upcomingLabel,
} from "@/lib/programs";
import { cn, formatNumber } from "@/lib/utils";
import type { Program } from "@/types/program";

import { AddToCalendar } from "./add-to-calendar";
import { EligibilityStatus } from "./eligibility-status";
import { LiveCountdown } from "./live-countdown";
import { RegisterButton } from "./register-button";

type Fact = { label: string; value: ReactNode; Icon: LucideIcon };

/** Where the event happens, phrased for a participant. */
export function happeningLabel(program: Program) {
  if (program.mode === "online") {
    return program.onlinePlatform ? `Online · ${program.onlinePlatform}` : "Online";
  }
  const place = placeLabel(program);
  const at = program.venue && program.venue !== "Online" ? `${program.venue}, ${place}` : place;
  return program.mode === "hybrid" ? `Hybrid · ${at}` : at;
}

/** What the countdown counts to: the registration deadline, the start, or the end. */
export function countdownFor(program: Program) {
  const status = getProgramStatus(program);
  if (status === "ended") return null;
  const open = getRegistrationTarget(program).kind !== "closed";
  if (open) {
    return {
      to: registrationClosesAt(program).toISOString(),
      label: "Applications close in",
      done: "Applications closed",
    };
  }
  if (status === "upcoming") {
    return { to: toDate(program.startDate).toISOString(), label: "Starts in", done: "Live now" };
  }
  return { to: toEndDate(program.endDate).toISOString(), label: "Ends in", done: "Wrapped" };
}

/**
 * The key-facts card: status, a live countdown, when / where / who, and the register action.
 * Sits beside the title on desktop and right under it on phones.
 */
export function KeyFacts({
  program,
  registrations,
  hasWinners = false,
}: {
  program: Program;
  registrations?: number;
  hasWinners?: boolean;
}) {
  const target = getRegistrationTarget(program);
  const status = getProgramStatus(program);
  const countdown = countdownFor(program);
  // Events that registered people elsewhere: that count, with entries here as projects.
  const counts = programCounts(program);
  const registeredCount = counts.submitted > 0 ? counts.registered : registrations;
  const seats = seatsLeft(program);

  const facts = (
    [
      {
        label: "Runs from",
        value: program.dateLabel ?? formatLongRange(program.startDate, program.endDate),
        Icon: CalendarDays,
      },
      { label: "Happening", value: happeningLabel(program), Icon: MapPin },
      program.mode === "hybrid" && program.onlinePlatform
        ? { label: "Online rounds on", value: program.onlinePlatform, Icon: Globe2 }
        : null,
      program.registrationOpensAt && new Date(program.registrationOpensAt) > new Date()
        ? {
            label: "Registrations open",
            value: <LocalTime iso={program.registrationOpensAt} />,
            Icon: CalendarClock,
          }
        : null,
      target.kind !== "closed" && status !== "ended"
        ? {
            label: "Apply by",
            value: <LocalTime iso={registrationClosesAt(program).toISOString()} />,
            Icon: CalendarClock,
          }
        : null,
      {
        label: "Entry",
        value: program.teamSize
          ? program.teamSize.min === program.teamSize.max
            ? `Teams of ${program.teamSize.max}`
            : `Teams of ${program.teamSize.min}–${program.teamSize.max}`
          : "Individual",
        Icon: Users,
      },
      program.prizePool ? { label: "Prize pool", value: program.prizePool, Icon: Trophy } : null,
      registeredCount !== undefined && registeredCount > 0
        ? { label: "Registered", value: formatNumber(registeredCount), Icon: UserCheck }
        : program.participants
          ? {
              label: "Builders",
              value: `${formatNumber(program.participants)}+`,
              Icon: UserCheck,
            }
          : null,
      counts.submitted > 0
        ? { label: "Projects submitted", value: formatNumber(counts.submitted), Icon: FileCheck2 }
        : null,
      seats !== undefined && target.kind === "platform"
        ? { label: "Seats left", value: formatNumber(seats), Icon: Ticket }
        : null,
    ] as (Fact | null)[]
  ).filter((f): f is Fact => f !== null);

  const notes = [
    program.requireApproval && status !== "ended"
      ? { text: "Organizers review every application", Icon: ShieldCheck }
      : null,
    program.allowedDomains?.length && status !== "ended"
      ? {
          text: `Open to ${program.allowedDomains.map((d) => `@${d}`).join(", ")} emails`,
          Icon: AtSign,
        }
      : null,
  ].filter((n): n is { text: string; Icon: LucideIcon } => n !== null);

  return (
    <div className="surface relative overflow-hidden rounded-[32px] p-5 sm:p-6">
      <div
        aria-hidden="true"
        className="absolute -top-20 -right-16 size-48 rounded-full bg-[radial-gradient(closest-side,var(--glow-a),transparent)]"
      />
      <p className="relative flex items-center gap-2 text-[13px] font-medium">
        <span
          className={cn(
            "size-2 rounded-full",
            status === "live"
              ? "bg-orange animate-pulse"
              : status === "upcoming"
                ? "bg-teal"
                : "bg-subtle",
          )}
        />
        <span className="text-muted">
          {status === "live"
            ? "Live now"
            : status === "upcoming"
              ? upcomingLabel(program)
              : "Ended"}
          {" · "}
          {placeLabel(program)}
        </span>
      </p>

      <div className="relative mt-4">
        {countdown ? (
          <LiveCountdown to={countdown.to} label={countdown.label} doneLabel={countdown.done} />
        ) : (
          <>
            <p className="text-paper text-3xl font-semibold tracking-[-0.045em]">Wrapped</p>
            <p className="text-subtle mt-1 text-sm">
              This edition is over.{" "}
              {hasWinners ? (
                <a href="#winners" className="text-orange hover:text-orange-deep font-medium">
                  See the winners
                </a>
              ) : null}
            </p>
          </>
        )}
      </div>

      <dl className="border-line relative mt-5 space-y-3.5 border-t pt-5">
        {facts.map(({ label, value, Icon }) => (
          <div key={label} className="flex items-start gap-3">
            <span className="bg-ink-3 text-paper grid size-8 shrink-0 place-items-center rounded-xl">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0">
              <dt className="text-subtle text-[12px]">{label}</dt>
              <dd className="text-paper text-sm leading-snug font-medium break-words">{value}</dd>
            </div>
          </div>
        ))}
      </dl>

      {notes.length ? (
        <ul className="relative mt-5 space-y-2">
          {notes.map(({ text, Icon }) => (
            <li
              key={text}
              className="bg-ink-3/50 text-muted flex items-start gap-2 rounded-2xl px-3 py-2.5 text-[13px] leading-snug"
            >
              <Icon className="text-orange mt-0.5 size-3.5 shrink-0" /> {text}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="relative mt-5">
        <RegisterButton target={target} slug={program.slug} className="w-full sm:w-full" />
      </div>
    </div>
  );
}

/** Live eligibility for the signed-in builder; only meaningful for on-platform registration. */
export function KeyFactsStatus({ program }: { program: Program }) {
  return getRegistrationTarget(program).kind === "platform" ? (
    <EligibilityStatus slug={program.slug} />
  ) : null;
}

/**
 * Calendar, venue and help cards that follow the key facts. Rendered twice (sidebar on
 * desktop, end of the page on phones), so only one copy carries the #support anchor.
 */
export function SidebarExtras({
  program,
  anchor = false,
  className,
}: {
  program: Program;
  anchor?: boolean;
  className?: string;
}) {
  const status = getProgramStatus(program);
  const venue = fullAddress(program);
  const email = program.contactEmail ?? siteConfig.email;

  return (
    <div className={cn("space-y-3", className)}>
      {status !== "ended" ? <AddToCalendar program={program} /> : null}

      {venue ? (
        <a
          href={mapsUrl(venue)}
          target="_blank"
          rel="noopener noreferrer"
          className="group surface flex items-start gap-3.5 rounded-[24px] p-5 transition-transform duration-300 hover:-translate-y-0.5"
        >
          <span className="bg-orange-soft text-orange grid size-9 shrink-0 place-items-center rounded-xl">
            <MapPin className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="text-paper block text-sm font-semibold">Venue</span>
            <span className="text-muted mt-0.5 block text-sm leading-snug">{venue}</span>
            <span className="text-orange mt-2 inline-flex items-center gap-1 text-[13px] font-medium">
              Open in Maps <ArrowUpRight className="size-3.5" />
            </span>
          </span>
        </a>
      ) : null}

      <div id={anchor ? "support" : undefined} className="surface rounded-[28px] p-6">
        <div className="flex items-center gap-3.5">
          <span className="bg-orange-soft text-orange grid size-12 shrink-0 place-items-center rounded-2xl">
            <Mail className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-paper text-lg font-semibold tracking-tight">Need help?</p>
            <p className="text-subtle text-[13px]">The organising team usually replies fast.</p>
          </div>
        </div>
        <p className="text-muted mt-4 text-[15px] leading-relaxed">
          Questions about rules, teams or submissions go straight to the organisers.
        </p>
        <a
          href={`mailto:${email}`}
          className="border-line-strong text-paper hover:border-orange/50 hover:bg-orange-soft mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium transition-colors"
        >
          <span className="min-w-0 truncate">{email}</span>
          <ArrowUpRight className="text-orange size-4 shrink-0" />
        </a>
        {program.faqs?.length ? (
          <a
            href="#faqs"
            className="text-muted hover:text-paper mt-3 inline-flex items-center gap-1 text-[13px] font-medium"
          >
            Read the FAQs first <ArrowUpRight className="size-3.5" />
          </a>
        ) : null}
      </div>
    </div>
  );
}
