import { ArrowRight, Lock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { formatShortRange } from "@/lib/dates";
import { formsToDo, lockText, type RoundProgress } from "@/lib/rounds";

import { RoundChecklist, RoundResultBanner } from "./rounds-panel";

/**
 * The overview's "where am I" card: the round the team is in, what it still has to submit,
 * whether it's eligible and its result once published. Links to the full rounds list.
 */
export function CurrentRoundCard({ slug, progress }: { slug: string; progress: RoundProgress }) {
  if (!progress.rounds.length) return null;
  const roundsHref = `/dashboard/${slug}?tab=submissions`;
  const current = progress.rounds.find((r) => r.current);
  // Not in any round yet (awaiting approval): say why, from the first round.
  if (!current) {
    const first = progress.rounds[0]!;
    return (
      <section className="surface rounded-[28px] p-5 sm:p-6">
        <p className="eyebrow">Rounds</p>
        <p className="text-paper mt-1 text-lg font-semibold">{first.title}</p>
        {first.lock ? (
          <p className="text-muted mt-2 flex items-start gap-2 text-sm">
            <Lock className="mt-0.5 size-4 shrink-0" /> {lockText(first.lock)}
          </p>
        ) : null}
        <ButtonLink href={roundsHref} variant="ghost" size="sm" className="mt-4">
          See all rounds <ArrowRight className="size-3.5" />
        </ButtonLink>
      </section>
    );
  }
  const todo = formsToDo(current);
  const index = progress.rounds.indexOf(current);
  const next = progress.rounds[index + 1];

  return (
    <section className="surface ring-orange/30 rounded-[28px] p-5 ring-1 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">
            Current round · {index + 1} of {progress.rounds.length}
          </p>
          <h2 className="text-paper mt-1 text-xl font-semibold tracking-[-0.025em]">
            {current.title}
          </h2>
          <p className="text-subtle mt-0.5 text-[13px]">
            {formatShortRange(current.startsAt, current.endsAt)}
          </p>
        </div>
        <Badge
          tone={
            current.state === "active"
              ? "success"
              : current.state === "upcoming"
                ? "teal"
                : "neutral"
          }
        >
          {current.state === "active"
            ? "Live"
            : current.state === "upcoming"
              ? "Upcoming"
              : "Ended"}
        </Badge>
      </div>

      <div className="mt-4 space-y-3">
        <RoundResultBanner round={current} />
        <RoundChecklist round={current} slug={slug} />
        {!current.forms.length ? (
          <p className="text-muted text-sm">
            Nothing to submit in this round. Follow the announcements for what&apos;s next.
          </p>
        ) : !todo.length && current.eligible && !current.result ? (
          <p className="text-muted text-sm">
            You&apos;ve submitted everything this round needs.{" "}
            {current.elimination
              ? "The organizers will announce who moves on."
              : next
                ? `Next up: ${next.title}.`
                : ""}
          </p>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {todo[0] ? (
          <ButtonLink href={`/dashboard/${slug}/forms/${todo[0].id}`} variant="accent" size="sm">
            Fill {todo[0].title} <ArrowRight className="size-3.5" />
          </ButtonLink>
        ) : null}
        <ButtonLink href={roundsHref} variant="ghost" size="sm">
          All rounds
        </ButtonLink>
      </div>
    </section>
  );
}
