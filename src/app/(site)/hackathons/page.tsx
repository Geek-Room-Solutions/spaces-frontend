import { ArrowRight, ArrowUpRight, Compass, History } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { JsonLd } from "@/components/shared/json-ld";
import { ExploreToolbar } from "@/components/explore/explore-toolbar";
import { HackathonCard } from "@/components/explore/hackathon-card";
import { SegmentCount, segmentItem, segmentTrack } from "@/components/explore/segmented";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { siteConfig } from "@/config/site";
import { getSession } from "@/lib/auth";
import {
  activeExploreFilters,
  applyExploreFilters,
  currentPrograms,
  EXPLORE_STATUSES,
  exploreHref,
  matchesStatus,
  parseExploreFilters,
} from "@/lib/explore";
import { getProgramStatus } from "@/lib/programs";
import { cn } from "@/lib/utils";
import { getProgramListing } from "@/lib/api/programs";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Live and upcoming events",
  description:
    "Discover Geek Room hackathons, meetups, workshops, sessions and hiring challenges. Find an event and register individually or with your team.",
  path: "/hackathons",
  eyebrow: "Events",
});

export default async function HackathonsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseExploreFilters(await searchParams);
  const now = new Date();
  const [{ programs: all, reviews }, session] = await Promise.all([
    getProgramListing(),
    getSession(),
  ]);
  const current = currentPrograms(all, now);
  const results = applyExploreFilters(current, filters, now);
  const active = activeExploreFilters(filters);
  const counts = Object.fromEntries(
    EXPLORE_STATUSES.map((s) => [
      s.value,
      current.filter((p) => matchesStatus(p, s.value, now)).length,
    ]),
  );
  const cleared = exploreHref({
    ...filters,
    status: "all",
    mode: undefined,
    type: undefined,
    entry: undefined,
    q: "",
  });

  // The events on this page, so search and answer engines see what's on Spaces.
  const listJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Live and upcoming events on Spaces",
    itemListElement: all
      .filter((p) => getProgramStatus(p, now) !== "ended")
      .map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/hackathons/${p.slug}`),
        name: p.title,
      })),
  };
  return (
    <section className="pt-36 pb-16 sm:pt-44">
      <JsonLd data={listJsonLd} />
      <Container>
        <SectionHeading
          as="h1"
          align="center"
          eyebrow="Events"
          title="Pick your next"
          highlight="event."
          description="Every Geek Room event that's live or coming up. Explore the details and agenda, then register individually or with your team."
        />
        {session ? (
          <div className="mt-8 flex justify-center">
            <ButtonLink href="/dashboard" variant="ghost">
              My Programs <ArrowRight className="size-4" />
            </ButtonLink>
          </div>
        ) : null}

        {/* Filters float under the navbar while you scroll the results. */}
        <div className="glass-strong relative z-30 mt-12 flex flex-col gap-2 rounded-[28px] p-2 sm:sticky sm:top-20">
          <nav aria-label="Status" className={cn(segmentTrack, "sm:w-fit")}>
            {EXPLORE_STATUSES.map((s) => {
              const on = filters.status === s.value;
              return (
                <Link
                  key={s.value}
                  href={exploreHref(filters, { status: s.value })}
                  prefetch={false}
                  scroll={false}
                  aria-current={on ? "page" : undefined}
                  className={segmentItem(on)}
                >
                  {s.label}
                  <SegmentCount value={counts[s.value] ?? 0} active={on} />
                </Link>
              );
            })}
          </nav>
          <ExploreToolbar key={exploreHref(filters)} filters={filters} />
        </div>

        <div className="text-subtle mt-6 flex flex-wrap items-center gap-3 px-2 text-[13px]">
          <span>
            {results.length} {results.length === 1 ? "program" : "programs"}
          </span>
          {active ? (
            <Link
              href={cleared}
              scroll={false}
              className="text-orange hover:text-orange-deep font-medium"
            >
              Clear filters
            </Link>
          ) : null}
        </div>

        {results.length ? (
          <ul className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((p, i) => (
              <li key={p.slug} className="reveal">
                <HackathonCard program={p} review={reviews.get(p.id!)} priority={i < 3} now={now} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="surface mt-5 rounded-[32px] px-6 py-20 text-center">
            <span className="bg-orange-soft text-orange mx-auto grid size-14 place-items-center rounded-2xl">
              <Compass className="size-7" strokeWidth={1.6} />
            </span>
            <p className="text-paper mt-6 text-2xl font-semibold tracking-[-0.03em]">
              {current.length ? "Nothing matches those filters" : "Nothing open right now"}
            </p>
            <p className="text-muted mx-auto mt-2 max-w-md text-[15px] leading-relaxed">
              {current.length
                ? "Try another mode or type, or clear the filters to see everything that's coming up."
                : "New programs land here first. Browse past editions in the meantime, or follow the community to hear when registrations open."}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {current.length ? (
                <ButtonLink href="/hackathons" variant="subtle">
                  Clear filters
                </ButtonLink>
              ) : (
                <ButtonLink href="/contact-us?topic=notify" variant="accent">
                  Notify me
                </ButtonLink>
              )}
            </div>
          </div>
        )}

        <Link
          href={siteConfig.pastEventsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group surface reveal relative isolate mt-20 flex flex-col gap-6 overflow-hidden rounded-[32px] p-8 transition-transform duration-500 ease-[var(--ease-spring)] hover:-translate-y-1 sm:flex-row sm:items-center sm:justify-between sm:p-10"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(50%_80%_at_100%_50%,var(--glow-a),transparent_70%)]"
          />
          <span className="flex items-start gap-5">
            <span className="bg-ink-3 text-paper grid size-12 shrink-0 place-items-center rounded-2xl">
              <History className="size-5" />
            </span>
            <span>
              <span className="text-paper block text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
                Past editions
              </span>
              <span className="text-muted mt-1.5 block text-[15px]">
                Every Geek Room program since 2024: recaps, winners and numbers.
              </span>
            </span>
          </span>
          <span className="bg-paper text-ink inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-medium">
            Open the archive
            <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
          </span>
        </Link>
      </Container>
    </section>
  );
}
