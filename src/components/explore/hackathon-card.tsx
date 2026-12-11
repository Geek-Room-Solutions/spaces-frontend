import { ArrowUpRight, CalendarDays, Check, MapPin, Trophy, Users } from "lucide-react";
import Image from "next/image";
import { BannerImage } from "@/components/ui/banner-image";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { closesIn, formatShortRange } from "@/lib/dates";
import {
  CATEGORY_LABELS,
  CLOSED_LABEL,
  getProgramStatus,
  getRegistrationTarget,
  programCounts,
  seatsLeft,
} from "@/lib/programs";
import { placeLabel } from "@/lib/location";
import { cn, formatNumber } from "@/lib/utils";
import type { Program } from "@/types/program";

type Review = "pending" | "approved" | "rejected" | "waitlisted";

const MODE_LABEL = { online: "Online", offline: "In person", hybrid: "Hybrid" } as const;

/** A live or upcoming program on /hackathons, with the builder's own status when known. */
export function HackathonCard({
  program: p,
  review,
  priority,
  now = new Date(),
}: {
  program: Program;
  /** The signed-in builder's registration on this program, if any. */
  review?: Review;
  priority?: boolean;
  now?: Date;
}) {
  const status = getProgramStatus(p, now);
  const target = getRegistrationTarget(p, now);
  const seats = seatsLeft(p);
  const { registered, submitted } = programCounts(p);
  const href = `/hackathons/${p.slug}`;
  const urgent =
    target.kind === "platform" && new Date(target.closesAt).getTime() - now.getTime() < 72 * 3.6e6;

  const meta = [
    {
      Icon: CalendarDays,
      text: p.dateLabel ?? formatShortRange(p.startDate, p.endDate),
    },
    {
      Icon: MapPin,
      text: p.mode === "online" ? "Online" : `${MODE_LABEL[p.mode]} · ${placeLabel(p)}`,
    },
    {
      Icon: Users,
      text: p.teamSize ? `Teams of ${p.teamSize.min}–${p.teamSize.max}` : "Individual",
    },
    p.prizePool ? { Icon: Trophy, text: `${p.prizePool} in prizes` } : null,
  ].filter((m) => m !== null);

  return (
    <article className="group surface relative flex h-full flex-col overflow-hidden rounded-[28px] transition-[transform,box-shadow] duration-500 ease-[var(--ease-spring)] hover:-translate-y-1 hover:shadow-[var(--glass-shadow)]">
      <div className="bg-ink-3 relative aspect-video overflow-hidden">
        <BannerImage
          src={p.banner}
          priority={priority}
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
          className="transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span className="truncate rounded-full bg-black/45 px-2.5 py-1 text-[11.5px] font-medium text-white backdrop-blur-md">
            {p.categories.map((c) => CATEGORY_LABELS[c]).join(" · ")}
          </span>
          {status === "live" ? (
            <span className="bg-orange inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-white">
              <span className="size-1.5 animate-pulse rounded-full bg-white" /> Live
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-white/85 px-2.5 py-1 text-[11.5px] font-semibold text-black backdrop-blur-md">
              Upcoming
            </span>
          )}
        </div>
        {p.logo ? (
          <span className="absolute bottom-3 left-3 size-11 overflow-hidden rounded-2xl border border-white/20 bg-black/50 backdrop-blur-md">
            <Image src={p.logo} alt="" fill sizes="44px" className="object-contain p-1.5" />
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-subtle text-[13px] font-medium">by {p.organizer}</p>
        <h3 className="text-paper mt-1 text-[20px] leading-snug font-semibold tracking-[-0.025em]">
          <Link href={href} className="after:absolute after:inset-0">
            {p.title}
          </Link>
        </h3>
        <p className="text-muted mt-1.5 line-clamp-2 text-sm leading-relaxed">{p.tagline}</p>

        <ul className="text-muted mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-[13px]">
          {meta.map(({ Icon, text }) => (
            <li key={text} className="flex min-w-0 items-center gap-1.5">
              <Icon className="text-subtle size-3.5 shrink-0" />
              <span className="truncate">{text}</span>
            </li>
          ))}
        </ul>

        {seats !== undefined && target.kind === "platform" ? (
          <div className="mt-4">
            <div className="bg-ink-3 h-1.5 overflow-hidden rounded-full">
              <div
                className="bg-orange h-full rounded-full"
                style={{ width: `${Math.min(100, ((p.seatsTaken ?? 0) / p.capacity!) * 100)}%` }}
              />
            </div>
            <p className="text-subtle mt-1.5 text-[12px]">
              {formatNumber(seats)} of {formatNumber(p.capacity!)} seats left
            </p>
          </div>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <div className="min-w-0">
            <p
              className={cn(
                "text-[13px] font-medium",
                target.kind === "closed" ? "text-subtle" : urgent ? "text-orange" : "text-paper",
              )}
            >
              {target.kind === "platform"
                ? closesIn(target.closesAt, now)
                : target.kind === "external"
                  ? "Registers on partner site"
                  : CLOSED_LABEL[target.reason]}
            </p>
            {registered > 0 || submitted > 0 ? (
              <p className="text-subtle mt-0.5 text-[12px]">
                {[
                  registered > 0 ? `${formatNumber(registered)} registered` : null,
                  submitted > 0
                    ? `${formatNumber(submitted)} ${submitted === 1 ? "project" : "projects"} submitted`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
          </div>

          {review ? (
            <Link
              href={`/dashboard/${p.slug}`}
              className={cn(
                buttonStyles({ variant: "subtle", size: "sm" }),
                "bg-success-soft text-success hover:bg-success-soft relative z-10 shrink-0",
              )}
            >
              <Check className="size-3.5" />
              {review === "pending"
                ? "Under review"
                : review === "approved"
                  ? "Registered"
                  : review === "waitlisted"
                    ? "Waitlisted"
                    : "Status"}
            </Link>
          ) : target.kind === "closed" ? (
            <span className="bg-ink-3 text-paper group-hover:bg-orange grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-300 group-hover:text-white">
              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
            </span>
          ) : (
            <Link
              href={target.href}
              {...(target.kind === "external"
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              className={cn(
                buttonStyles({ variant: "accent", size: "sm" }),
                "relative z-10 shrink-0",
              )}
            >
              Register
              {target.kind === "external" ? <ArrowUpRight className="size-3.5" /> : null}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
