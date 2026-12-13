import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Container } from "@/components/ui/container";
import type { PrivateRoundResults, PrivateTeamResult } from "@/server/round-results";

import { RoundResultCard } from "./round-result-card";

/**
 * The program dashboard for someone who submitted a project without registering on Spaces
 * (a form-based event): just their team's published round results and certificate.
 */
export function ResultsOnlyDashboard({
  slug,
  title,
  round,
  mine,
}: {
  slug: string;
  title?: string;
  round: PrivateRoundResults;
  mine: PrivateTeamResult[];
}) {
  return (
    <section className="relative isolate pt-28 pb-24 sm:pt-32">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(60%_80%_at_30%_0%,var(--gr-orange-soft),transparent)]"
      />
      <Container className="max-w-3xl">
        <Link
          href={`/hackathons/${encodeURIComponent(slug)}`}
          className="text-muted hover:text-paper inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft className="size-4" /> {title ?? "Event page"}
        </Link>
        <h1 className="text-paper mt-3 text-3xl font-semibold tracking-tight">Your results</h1>
        <p className="text-muted mt-1 text-sm">
          From your team&apos;s project submission. Only you and your teammates can see this.
        </p>
        <div className="mt-6">
          <RoundResultCard slug={slug} round={round} mine={mine} />
        </div>
      </Container>
    </section>
  );
}
