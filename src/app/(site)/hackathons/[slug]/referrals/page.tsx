import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Container } from "@/components/ui/container";
import { getReferralLeaderboard } from "@/lib/api/programs";
import { formatNumber } from "@/lib/utils";

// Counts refresh every minute.
export const revalidate = 60;

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = await getReferralLeaderboard((await params).slug);
  return {
    title: data ? `${data.program.title} referral leaderboard` : "Referral leaderboard",
    // A live scoreboard for the people sharing links, not a page to find in search.
    robots: { index: false, follow: false },
  };
}

const MEDAL = ["🥇", "🥈", "🥉"];

/**
 * An event's public referral leaderboard: each referral link's label with the registrations
 * and clicks it brought, ranked. Shown only when the organizers publish it; no registrant
 * details, only counts.
 */
export default async function ReferralLeaderboardPage({ params }: Params) {
  const data = await getReferralLeaderboard((await params).slug);
  if (!data) notFound();
  const { program, leaderboard } = data;
  const total = leaderboard.reduce((n, r) => n + r.registrations, 0);

  return (
    <section className="pt-28 pb-24 sm:pt-36">
      <Container className="max-w-3xl">
        <p className="text-orange text-sm font-medium">Referral leaderboard</p>
        <h1 className="text-paper mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          {program.title}
        </h1>
        <p className="text-muted mt-3 max-w-xl">
          Registrations each referral link has brought in so far. Withdrawn registrations don&apos;t
          count. Updated every minute.
        </p>

        {leaderboard.length ? (
          <div className="surface mt-8 overflow-hidden rounded-[28px]">
            <div className="border-line text-subtle grid grid-cols-[3rem_1fr_6.5rem_5rem] gap-3 border-b px-5 py-3 text-xs font-medium tracking-wide uppercase sm:px-7">
              <span>#</span>
              <span>Link</span>
              <span className="text-right">Registrations</span>
              <span className="text-right">Clicks</span>
            </div>
            <ol>
              {leaderboard.map((r, i) => (
                <li
                  key={`${r.label}-${i}`}
                  className="border-line grid grid-cols-[3rem_1fr_6.5rem_5rem] items-center gap-3 border-b px-5 py-4 last:border-b-0 sm:px-7"
                >
                  <span className="text-subtle font-mono text-sm">
                    {i < 3 && r.registrations > 0 ? (
                      <span className="text-xl" aria-label={`Rank ${i + 1}`}>
                        {MEDAL[i]}
                      </span>
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span className="text-paper truncate font-medium" title={r.label}>
                    {r.label}
                  </span>
                  <span className="text-paper text-right text-lg font-semibold tabular-nums">
                    {formatNumber(r.registrations)}
                  </span>
                  <span className="text-muted text-right text-sm tabular-nums">
                    {formatNumber(r.clicks)}
                  </span>
                </li>
              ))}
            </ol>
            <div className="border-line text-muted flex justify-between border-t px-5 py-3 text-sm sm:px-7">
              <span>
                {formatNumber(leaderboard.length)}{" "}
                {leaderboard.length === 1 ? "referral link" : "referral links"}
              </span>
              <span>
                <span className="text-paper font-semibold">{formatNumber(total)}</span>{" "}
                registrations via referrals
              </span>
            </div>
          </div>
        ) : (
          <p className="surface text-muted mt-8 rounded-[28px] p-7">
            No referral links yet. Check back soon.
          </p>
        )}

        <Link
          href={`/hackathons/${program.slug}`}
          className="text-orange mt-8 inline-block text-sm font-medium hover:underline"
        >
          ← Back to {program.title}
        </Link>
      </Container>
    </section>
  );
}
