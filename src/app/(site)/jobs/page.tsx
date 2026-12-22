import { Briefcase, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { SegmentCount, segmentItem, segmentTrack } from "@/components/explore/segmented";
import { JobCard } from "@/components/jobs/job-card";
import { JobsTeaser } from "@/components/jobs/jobs-teaser";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import {
  getJobs,
  getJobSummary,
  JOB_CATEGORIES,
  JOB_LEVELS,
  type JobFilters,
} from "@/lib/api/jobs";
import { getSession } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  title: "Jobs at top tech companies",
  description:
    "Hand-picked engineering, AI, product, design, devrel and growth roles in India and remote, from the job boards of top startups and tech companies. Updated every 6 hours.",
  path: "/jobs",
  eyebrow: "Jobs",
});

const WHERE = [
  { value: "", label: "India + Remote" },
  { value: "india", label: "India" },
  { value: "remote", label: "Remote" },
];

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function href(f: JobFilters, change: Partial<JobFilters>) {
  const next = { ...f, ...change };
  const qs = new URLSearchParams(
    Object.entries(next).filter(([, v]) => v) as [string, string][],
  ).toString();
  return qs ? `/jobs?${qs}` : "/jobs";
}

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const f: JobFilters = {
    category: one(sp.category),
    level: one(sp.level),
    where: one(sp.where),
    q: one(sp.q).slice(0, 60),
  };
  const session = await getSession();
  const heading = (
    <SectionHeading
      as="h1"
      align="center"
      eyebrow="Jobs"
      title="Roles worth"
      highlight="applying to."
      description="Hand-picked roles in India and remote from top startups and tech companies, straight from their own job boards. Refreshed every 6 hours; closed roles disappear on their own."
    />
  );
  // The board is for Spaces builders: signed-out visitors get a teaser, and everyone signed in
  // finishes the one-time onboarding first, like other signed-in pages.
  if (!session) {
    return (
      <section className="pt-36 pb-16 sm:pt-44">
        <Container>
          {heading}
          <JobsTeaser summary={await getJobSummary()} />
        </Container>
      </section>
    );
  }
  if (!session.user.onboardedAt) redirect("/welcome?next=%2Fjobs");
  const board = await getJobs(f);
  const jobs = board?.jobs ?? [];
  const counts = board?.counts ?? { category: {}, level: {}, where: {} };
  const now = Date.now();
  const filtered = Boolean(f.category || f.level || f.where || f.q);

  return (
    <section className="pt-36 pb-16 sm:pt-44">
      <Container>
        {heading}

        <div className="glass-strong relative z-30 mt-12 flex flex-col gap-2 rounded-[28px] p-2 sm:sticky sm:top-20">
          <nav aria-label="Role" className={segmentTrack}>
            <Link
              href={href(f, { category: "" })}
              scroll={false}
              className={segmentItem(!f.category)}
            >
              All roles
              <SegmentCount value={board?.total ?? 0} active={!f.category} />
            </Link>
            {JOB_CATEGORIES.map((c) => {
              const on = f.category === c.value;
              return (
                <Link
                  key={c.value}
                  href={href(f, { category: c.value })}
                  scroll={false}
                  aria-current={on ? "page" : undefined}
                  className={segmentItem(on)}
                >
                  {c.label}
                  <SegmentCount value={counts.category[c.value] ?? 0} active={on} />
                </Link>
              );
            })}
          </nav>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <nav aria-label="Experience" className={cn(segmentTrack, "lg:w-auto")}>
              <Link href={href(f, { level: "" })} scroll={false} className={segmentItem(!f.level)}>
                Any experience
              </Link>
              {JOB_LEVELS.map((l) => (
                <Link
                  key={l.value}
                  href={href(f, { level: l.value })}
                  scroll={false}
                  aria-current={f.level === l.value ? "page" : undefined}
                  className={segmentItem(f.level === l.value)}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
            <nav aria-label="Location" className={cn(segmentTrack, "lg:w-auto")}>
              {WHERE.map((w) => (
                <Link
                  key={w.label}
                  href={href(f, { where: w.value })}
                  scroll={false}
                  aria-current={f.where === w.value ? "page" : undefined}
                  className={segmentItem(f.where === w.value)}
                >
                  {w.label}
                </Link>
              ))}
            </nav>
            <form action="/jobs" className="relative min-w-0 flex-1">
              {f.category ? <input type="hidden" name="category" value={f.category} /> : null}
              {f.level ? <input type="hidden" name="level" value={f.level} /> : null}
              {f.where ? <input type="hidden" name="where" value={f.where} /> : null}
              <Search
                className="text-subtle pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                name="q"
                defaultValue={f.q}
                maxLength={60}
                placeholder="Search roles or companies"
                aria-label="Search roles or companies"
                className="bg-ink-3/80 text-paper placeholder:text-subtle h-10 w-full rounded-full pr-4 pl-10 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--gr-orange)]"
              />
            </form>
          </div>
        </div>

        <div className="text-subtle mt-6 flex flex-wrap items-center gap-3 px-2 text-[13px]">
          <span>
            {jobs.length} {jobs.length === 1 ? "role" : "roles"}
          </span>
          {filtered ? (
            <Link
              href="/jobs"
              scroll={false}
              className="text-orange hover:text-orange-deep font-medium"
            >
              Clear filters
            </Link>
          ) : null}
        </div>

        {jobs.length ? (
          <ul className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((j) => (
              <li key={j.id}>
                <JobCard job={j} now={now} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="surface mt-5 rounded-[32px] px-6 py-20 text-center">
            <span className="bg-orange-soft text-orange mx-auto grid size-14 place-items-center rounded-2xl">
              <Briefcase className="size-7" strokeWidth={1.6} />
            </span>
            <p className="text-paper mt-6 text-2xl font-semibold tracking-[-0.03em]">
              {filtered ? "No roles match those filters" : "New roles are on their way"}
            </p>
            <p className="text-muted mx-auto mt-2 max-w-md text-[15px] leading-relaxed">
              {filtered
                ? "Try another role or experience level, or clear the filters."
                : "The board refreshes every few hours. Check back soon."}
            </p>
          </div>
        )}

        <p className="text-subtle mx-auto mt-12 max-w-2xl text-center text-xs leading-relaxed">
          Roles come from each company&apos;s public job board (Greenhouse, Lever or Ashby) and link
          to the company&apos;s own posting. Spaces doesn&apos;t take applications or charge anyone;
          pay ranges are shown only where the company publishes them.
        </p>
      </Container>
    </section>
  );
}
