import { Layers } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** The three outcomes an organizer cares about in a submission round. */
export const ROUND_RESULTS = [
  { value: "awaiting", label: "Under review" },
  { value: "shortlisted", label: "Selected" },
  { value: "rejected", label: "Rejected" },
] as const;

export type RoundResult = (typeof ROUND_RESULTS)[number]["value"];

export const ROUND_RESULT_LABEL: Record<string, string> = {
  submitted: "Under review",
  under_review: "Under review",
  awaiting: "Under review",
  shortlisted: "Selected",
  rejected: "Rejected",
  waitlisted: "Waitlisted",
};

export const ROUND_RESULT_TONE: Record<string, "teal" | "success" | "neutral"> = {
  submitted: "teal",
  under_review: "teal",
  shortlisted: "success",
  rejected: "neutral",
  waitlisted: "teal",
};

export function parseRoundResult(value: string | undefined): RoundResult | undefined {
  return ROUND_RESULTS.find((r) => r.value === value)?.value;
}

const pill = (active: boolean) =>
  cn(
    "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors",
    active
      ? "border-orange bg-orange/10 text-paper"
      : "border-line-strong text-muted hover:text-paper hover:border-paper/40",
  );

/**
 * Round → Under review / Selected / Rejected, as plain links so the filter
 * lives in the URL (`progressPhase` + `progressState`).
 */
export function RoundFilter({
  rounds,
  round,
  result,
  counts,
  href,
}: {
  rounds: { id: string; title: string }[];
  /** The round being looked at (defaults to the first). */
  round: string;
  result?: RoundResult;
  /** How many rows are in each outcome of `round`. */
  counts: Record<RoundResult, number>;
  href: (patch: { progressPhase?: string; progressState?: string }) => string;
}) {
  if (!rounds.length) return null;
  return (
    <div className="border-line bg-ink-2 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border px-4 py-3">
      <span className="text-subtle flex items-center gap-1.5 text-xs font-medium">
        <Layers className="size-3.5" /> Round
      </span>
      {rounds.length > 1 ? (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Round">
          {rounds.map((r) => (
            <Link
              key={r.id}
              href={href({ progressPhase: r.id, progressState: result })}
              aria-current={r.id === round ? "true" : undefined}
              className={pill(r.id === round)}
            >
              {r.title}
            </Link>
          ))}
        </div>
      ) : (
        <span className="text-paper text-sm">{rounds[0]!.title}</span>
      )}
      <span className="bg-line hidden h-5 w-px sm:block" aria-hidden="true" />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Result in this round">
        <Link
          href={href({ progressPhase: round, progressState: undefined })}
          aria-current={!result ? "true" : undefined}
          className={pill(!result)}
        >
          Everyone
        </Link>
        {ROUND_RESULTS.map((s) => (
          <Link
            key={s.value}
            href={href({ progressPhase: round, progressState: s.value })}
            aria-current={result === s.value ? "true" : undefined}
            className={pill(result === s.value)}
          >
            {s.label}
            <span className="text-subtle font-mono text-[11px]">{counts[s.value]}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
