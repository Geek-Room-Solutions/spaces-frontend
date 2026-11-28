"use client";

import { ArrowUpRight, CalendarDays, MapPin, Trophy, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { formatShortRange, yearOf } from "@/lib/dates";
import { placeLabel } from "@/lib/location";
import { getProgramStatus } from "@/lib/programs";
import { cn } from "@/lib/utils";
import type { Spotlight } from "@/lib/homepage";

/** How long each slide stays up before the next one, in milliseconds. */
const ROTATE_MS = 6000;

function FactChip({
  className,
  icon,
  tone,
  value,
  label,
}: {
  className: string;
  icon: React.ReactNode;
  tone: string;
  value: string;
  label: string;
}) {
  return (
    <div
      className={cn(
        "glass-strong absolute hidden items-center gap-3 rounded-[20px] py-3 pr-5 pl-3 md:flex",
        className,
      )}
    >
      <span
        className={cn(
          "grid size-10 place-items-center rounded-[14px] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]",
          tone,
        )}
      >
        {icon}
      </span>
      <span className="text-left">
        <span className="text-paper block text-lg leading-none font-semibold tracking-tight">
          {value}
        </span>
        <span className="text-subtle text-xs">{label}</span>
      </span>
    </div>
  );
}

function Slide({ spotlight, priority }: { spotlight: Spotlight; priority: boolean }) {
  const { program } = spotlight;
  const status = getProgramStatus(program);

  return (
    <Link
      href={`/hackathons/${program.slug}`}
      className="group relative block overflow-hidden rounded-[28px] bg-[#0b0b0c]"
    >
      {/* The whole banner over a blurred wash of itself, so square covers aren't cropped. */}
      <div className="relative aspect-video overflow-hidden sm:aspect-[16/8]">
        <Image
          src={program.banner}
          alt=""
          aria-hidden="true"
          fill
          sizes="(min-width: 1080px) 1060px, 100vw"
          className="scale-110 object-cover opacity-60 blur-2xl"
        />
        <Image
          src={program.banner}
          alt={program.title}
          fill
          priority={priority}
          sizes="(min-width: 1080px) 1060px, 100vw"
          className="object-contain transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 hidden bg-gradient-to-t from-black/70 via-black/10 to-transparent sm:block" />
      </div>

      {/* Program details on frosted glass */}
      <div className="relative flex flex-col gap-4 p-5 text-left text-white sm:absolute sm:bottom-5 sm:left-5 sm:w-[400px] sm:rounded-[24px] sm:border sm:border-white/20 sm:bg-[linear-gradient(140deg,rgb(255_255_255/0.16),rgb(255_255_255/0.04))] sm:p-6 sm:shadow-[inset_0_1px_0_rgb(255_255_255/0.28),0_24px_48px_-24px_rgb(0_0_0/0.7)] sm:backdrop-blur-2xl sm:backdrop-saturate-150">
        <div>
          {status === "ended" ? (
            <span className="inline-flex rounded-full bg-white/15 px-2.5 py-1 text-[12px] font-semibold">
              Recap
            </span>
          ) : (
            <span className="bg-orange inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold">
              <span className="relative flex size-1.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-white opacity-75" />
                <span className="relative size-1.5 rounded-full bg-white" />
              </span>
              {status === "live" ? "Live now" : "Up next"}
            </span>
          )}
          <p className="mt-3 text-xl leading-tight font-semibold tracking-[-0.02em] sm:text-2xl">
            {program.title}
          </p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-white/75">
            <li className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5" />
              {program.dateLabel ??
                `${formatShortRange(program.startDate, program.endDate)}, ${yearOf(program.startDate)}`}
            </li>
            <li className="flex items-center gap-1.5">
              <MapPin className="size-3.5" />
              {placeLabel(program)}
            </li>
          </ul>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-black transition-transform group-hover:scale-[1.03]">
          {status === "ended" ? "View recap" : "Register now"}
          <ArrowUpRight className="size-3.5" />
        </span>
      </div>
    </Link>
  );
}

/** The hero's spotlight banner; with several events it rotates and shows each one's facts. */
export function HeroSpotlight({ spotlights }: { spotlights: Spotlight[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = spotlights.length;

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActive((i) => (i + 1) % count), ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  if (!count) return null;
  const current = spotlights[Math.min(active, count - 1)]!;

  return (
    <div
      className="relative mx-auto max-w-[1080px]"
      role={count > 1 ? "region" : undefined}
      aria-roledescription={count > 1 ? "carousel" : undefined}
      aria-label={count > 1 ? "Featured events" : undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Stage: every slide stacked in one frame; only the active one is visible. */}
      <div className="glass rounded-[36px] p-2 sm:p-3">
        <div className="grid">
          {spotlights.map((s, i) => (
            <div
              key={s.program.slug}
              aria-roledescription={count > 1 ? "slide" : undefined}
              aria-label={count > 1 ? `${i + 1} of ${count}: ${s.program.title}` : undefined}
              aria-hidden={i !== active}
              inert={i !== active}
              className={cn(
                "col-start-1 row-start-1 transition-opacity duration-700 ease-[var(--ease-out-expo)]",
                i === active ? "opacity-100" : "pointer-events-none opacity-0",
              )}
            >
              <Slide spotlight={s} priority={i === 0} />
            </div>
          ))}
        </div>
      </div>

      {/* Floating facts about the event on screen */}
      {current.teamsChip ? (
        <FactChip
          key={`teams-${current.program.slug}`}
          className="animate-fade-up -top-6 -left-3 xl:-left-10"
          icon={<Users className="size-4" />}
          tone="bg-orange"
          value={current.teamsChip.value}
          label={current.teamsChip.label}
        />
      ) : null}
      {current.prizeChip ? (
        <FactChip
          key={`prize-${current.program.slug}`}
          className="animate-fade-up top-1/3 -right-3 xl:-right-10"
          icon={<Trophy className="size-4" />}
          tone="bg-teal"
          value={current.prizeChip.value}
          label={current.prizeChip.label}
        />
      ) : null}

      {count > 1 ? (
        <div className="mt-5 flex justify-center gap-2">
          {spotlights.map((s, i) => (
            <button
              key={s.program.slug}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show ${s.program.title}`}
              aria-current={i === active}
              className={cn(
                "h-2 rounded-full transition-all duration-500",
                i === active ? "bg-orange w-8" : "bg-line-strong hover:bg-subtle w-2",
              )}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
