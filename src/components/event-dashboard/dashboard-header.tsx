import { ArrowUpRight, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge, type BadgeTone } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import type { DashboardHackathon } from "@/lib/api/registrations";
import { cn } from "@/lib/utils";

/** Where the program is in its run, from its dates. */
export function runStatus(h: DashboardHackathon, now: Date) {
  if (now < h.startDate) return "upcoming";
  return now > h.endDate ? "ended" : "live";
}

/**
 * Breadcrumb plus the program's poster and title, in the program page's style: a soft card
 * with the 16:9 poster beside the title on wider screens, stacked on phones.
 */
export function DashboardHeader({
  hackathon: h,
  review,
  now,
}: {
  hackathon: DashboardHackathon;
  review: { tone: BadgeTone; label: string };
  now: Date;
}) {
  const status = runStatus(h, now);

  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="text-subtle animate-fade-up flex items-center gap-1 text-[13px] font-medium"
      >
        <Link href="/dashboard" className="hover:text-paper transition-colors">
          My programs
        </Link>
        <ChevronRight className="size-3.5 shrink-0" />
        <span className="text-paper max-w-[60vw] truncate">{h.title}</span>
      </nav>

      <header className="surface animate-fade-up mt-4 overflow-hidden rounded-[28px] p-1.5 [animation-delay:60ms] sm:p-2">
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,240px)_1fr] sm:items-center md:grid-cols-[minmax(0,300px)_1fr]">
          <div className="relative aspect-video overflow-hidden rounded-[22px] bg-[#0b0b0c]">
            <Image
              src={h.banner}
              alt={h.title}
              fill
              priority
              sizes="(min-width: 768px) 300px, (min-width: 640px) 240px, 100vw"
              className={cn("object-cover", status === "ended" && "grayscale-[25%]")}
            />
          </div>

          <div className="min-w-0 p-4 sm:px-6 sm:py-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={review.tone}>{review.label}</Badge>
              {status === "live" ? (
                <Badge tone="orange">
                  <span className="bg-orange size-1.5 animate-pulse rounded-full" /> Live now
                </Badge>
              ) : status === "ended" ? (
                <Badge>Wrapped</Badge>
              ) : (
                <Badge tone="teal">Upcoming</Badge>
              )}
            </div>
            <h1 className="text-paper mt-3 text-[clamp(1.5rem,3vw,2.25rem)] leading-[1.08] font-semibold tracking-[-0.04em] text-balance">
              {h.title}
            </h1>
            <p className="text-muted mt-1.5 text-sm">
              by {h.organizerLabel ?? h.organization.name}
            </p>
            <ButtonLink href={`/hackathons/${h.slug}`} variant="ghost" size="sm" className="mt-4">
              Program page <ArrowUpRight className="size-3.5" />
            </ButtonLink>
          </div>
        </div>
      </header>
    </>
  );
}
