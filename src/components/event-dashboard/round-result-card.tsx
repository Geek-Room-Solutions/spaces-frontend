import { ArrowRight, Download, Trophy } from "lucide-react";
import Link from "next/link";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import type { PrivateRoundResults, PrivateTeamResult } from "@/server/round-results";

/**
 * A team's own result in a published round, private to its dashboard: rank, scores per
 * criterion, whether it advances, and its certificate. `compact` is the overview's summary.
 */
export function RoundResultCard({
  slug,
  round,
  mine,
  compact,
}: {
  slug: string;
  round: PrivateRoundResults;
  mine: PrivateTeamResult[];
  compact?: boolean;
}) {
  const scored = mine.filter((t) => t.rank && t.scores);
  const absent = mine.length > 0 && scored.length === 0;

  return (
    <section className="surface rounded-[24px] p-5 sm:p-6">
      <p className="text-orange text-[12px] font-semibold tracking-[0.12em] uppercase">
        Results · {round.date}
      </p>
      <h2 className="text-paper mt-1 text-xl font-semibold tracking-tight">{round.title}</h2>

      {!mine.length ? (
        <p className="text-muted mt-2 text-sm">
          We couldn&apos;t match a result to your team. If you presented in this round, write to{" "}
          <a
            href={`mailto:${siteConfig.email}`}
            className="text-orange underline underline-offset-4"
          >
            {siteConfig.email}
          </a>{" "}
          from your team&apos;s email.
        </p>
      ) : null}

      {absent ? (
        <p className="text-muted mt-2 text-sm">
          Your team wasn&apos;t evaluated in this round (no presentation was recorded), so
          there&apos;s no rank or certificate for it.
        </p>
      ) : null}

      {scored.map((t) => {
        const advancing = t.rank! <= round.advancing;
        return (
          <div key={t.id} className="mt-4">
            <div className="flex flex-wrap items-center gap-3">
              <div
                className={cn(
                  "rounded-2xl px-4 py-3",
                  advancing
                    ? "bg-[linear-gradient(140deg,var(--gr-orange),#ff9d5c)] text-white"
                    : "bg-ink-3",
                )}
              >
                <p
                  className={cn(
                    "text-[11px] font-medium",
                    advancing ? "text-white/80" : "text-subtle",
                  )}
                >
                  Rank
                </p>
                <p className="font-mono text-2xl leading-none font-semibold">
                  #{t.rank}
                  <span
                    className={cn(
                      "ml-1 text-xs font-normal",
                      advancing ? "text-white/75" : "text-subtle",
                    )}
                  >
                    of {round.evaluated}
                  </span>
                </p>
              </div>
              <div className="bg-ink-3 rounded-2xl px-4 py-3">
                <p className="text-subtle text-[11px] font-medium">Score</p>
                <p className="text-paper font-mono text-2xl leading-none font-semibold">
                  {t.scores!.total}
                  <span className="text-subtle ml-1 text-xs font-normal">/ {round.maxScore}</span>
                </p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-paper truncate font-semibold">{t.team}</p>
                <p className="text-muted truncate text-[13px]">{t.project}</p>
              </div>
            </div>

            <p
              className={cn(
                "mt-3 flex items-center gap-2 text-sm",
                advancing ? "text-paper" : "text-muted",
              )}
            >
              {advancing ? <Trophy className="text-orange size-4 shrink-0" /> : null}
              {advancing
                ? `You're through to the ${round.next.title.toLowerCase()} on ${round.next.date}.`
                : `Not advancing to the ${round.next.title.toLowerCase()} this time. Thank you for presenting.`}
            </p>

            {!compact ? (
              <dl className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {round.criteria.map((c) => {
                  const v = t.scores![c.key];
                  return (
                    <div key={c.key}>
                      <div className="flex justify-between text-[12.5px]">
                        <dt className="text-muted">{c.label}</dt>
                        <dd className="text-paper font-medium tabular-nums">
                          {v}/{c.max}
                        </dd>
                      </div>
                      <div className="bg-ink-3 mt-1 h-1.5 overflow-hidden rounded-full">
                        <div
                          className="bg-orange h-full rounded-full"
                          style={{ width: `${(v / c.max) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </dl>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={`/dashboard/${encodeURIComponent(slug)}/certificate?team=${encodeURIComponent(t.id)}`}
                className="bg-orange inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-white hover:opacity-90"
              >
                <Download className="size-4" /> Download certificate
              </a>
              {compact ? (
                <Link
                  href={`/dashboard/${encodeURIComponent(slug)}?tab=submissions`}
                  className="border-line-strong text-paper hover:border-paper/40 inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium"
                >
                  Score breakdown <ArrowRight className="size-4" />
                </Link>
              ) : null}
            </div>
          </div>
        );
      })}
    </section>
  );
}
