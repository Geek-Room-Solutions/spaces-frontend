import { ArrowUpRight } from "lucide-react";
import { BannerImage } from "@/components/ui/banner-image";
import Link from "next/link";

import { formatShortRange, yearOf } from "@/lib/dates";
import { placeLabel } from "@/lib/location";
import {
  CATEGORY_LABELS,
  CLOSED_LABEL,
  getProgramStatus,
  getRegistrationTarget,
} from "@/lib/programs";
import { cn } from "@/lib/utils";
import type { Program } from "@/types/program";

/** Program tile: banner with status, then dates, title and venue. The whole card is the link. */
export function ProgramCard({
  program,
  priority,
}: {
  program: Program;
  /** @deprecated Kept for callers; the new card doesn't number programs. */
  number?: number;
  priority?: boolean;
}) {
  const status = getProgramStatus(program);
  const ended = status === "ended";
  const target = getRegistrationTarget(program);
  // Still running, but nobody new can join: say so instead of "Live" and "Register now".
  const closed = !ended && target.kind === "closed";
  const when =
    program.dateLabel ??
    `${formatShortRange(program.startDate, program.endDate)}, ${yearOf(program.startDate)}`;

  return (
    <article className="group surface relative flex h-full flex-col overflow-hidden rounded-[28px] transition-[transform,box-shadow] duration-500 ease-[var(--ease-spring)] hover:-translate-y-1 hover:shadow-[var(--glass-shadow)]">
      <div className="bg-ink-3 relative aspect-video overflow-hidden">
        <BannerImage
          src={program.banner}
          priority={priority}
          sizes="(min-width: 1280px) 380px, (min-width: 640px) 50vw, 100vw"
          className={cn(
            "transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]",
            ended && "grayscale-[35%]",
          )}
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span className="rounded-full bg-black/45 px-2.5 py-1 text-[11.5px] font-medium text-white backdrop-blur-md">
            {program.categories.map((c) => CATEGORY_LABELS[c]).join(" · ")}
          </span>
          {closed && target.kind === "closed" ? (
            <span className="rounded-full bg-black/55 px-2.5 py-1 text-[11.5px] font-semibold text-white backdrop-blur-md">
              {CLOSED_LABEL[target.reason]}
            </span>
          ) : status === "live" ? (
            <span className="bg-orange inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-white">
              <span className="size-1.5 animate-pulse rounded-full bg-white" /> Live
            </span>
          ) : status === "upcoming" ? (
            <span className="rounded-full bg-white/85 px-2.5 py-1 text-[11.5px] font-semibold text-black backdrop-blur-md">
              Upcoming
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-subtle text-[13px] font-medium">
          {when} · {placeLabel(program)}
        </p>
        <h3 className="text-paper mt-1.5 line-clamp-2 text-[19px] leading-snug font-semibold tracking-[-0.02em]">
          <Link href={`/hackathons/${program.slug}`} className="after:absolute after:inset-0">
            {program.title}
          </Link>
        </h3>
        <p className="text-muted mt-1 line-clamp-1 text-sm">{program.venue}</p>

        <div className="mt-auto flex items-center justify-between pt-5">
          <span
            className={cn("text-sm font-medium", ended || closed ? "text-subtle" : "text-orange")}
          >
            {ended ? "View recap" : closed ? "View event" : "Register now"}
          </span>
          <span className="bg-ink-3 text-paper group-hover:bg-orange grid size-9 place-items-center rounded-full transition-colors duration-300 group-hover:text-white">
            <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
          </span>
        </div>
      </div>
    </article>
  );
}
