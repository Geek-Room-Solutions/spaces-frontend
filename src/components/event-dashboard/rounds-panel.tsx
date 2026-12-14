import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  Clock,
  FileText,
  Lock,
  PartyPopper,
  XCircle,
} from "lucide-react";
import Link from "next/link";

import { LocalTime } from "@/components/ui/local-time";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { formatShortRange } from "@/lib/dates";
import {
  FORM_STATUS_LABEL,
  RESULT_LABEL,
  formsToDo,
  lockText,
  type RoundFormView,
  type RoundProgress,
  type RoundView,
} from "@/lib/rounds";
import { cn } from "@/lib/utils";

import { PanelNotice } from "./panel-notice";

const STATE = {
  active: { tone: "success", label: "Live" },
  upcoming: { tone: "teal", label: "Upcoming" },
  ended: { tone: "neutral", label: "Ended" },
} as const;

const FORM_TONE = {
  submitted: "success",
  todo: "orange",
  upcoming: "teal",
  missed: "neutral",
  locked: "neutral",
} as const;

/** A round's published result, or where its results stand for the team. */
export function RoundResultBanner({ round }: { round: RoundView }) {
  if (round.result === "selected") {
    return (
      <p className="bg-success-soft text-paper flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm">
        <PartyPopper className="text-success mt-0.5 size-4 shrink-0" />
        <span>
          <span className="font-semibold">Selected.</span> You&apos;re through {round.title}.
        </span>
      </p>
    );
  }
  if (round.result === "waitlisted") {
    return (
      <p className="bg-teal-soft text-paper flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm">
        <Clock className="text-teal mt-0.5 size-4 shrink-0" />
        <span>
          <span className="font-semibold">Waitlisted.</span> The organizers may still move you
          forward from {round.title}.
        </span>
      </p>
    );
  }
  if (round.result === "not_selected") {
    return (
      <p className="bg-ink-3/60 text-muted flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm">
        <XCircle className="mt-0.5 size-4 shrink-0" />
        <span>
          <span className="text-paper font-semibold">Not selected</span> in {round.title}. Thanks
          for taking part.
        </span>
      </p>
    );
  }
  if (round.reached && round.eligible && !round.resultsPublished && round.state === "ended") {
    return (
      <p className="bg-ink-3/60 text-muted flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm">
        <CircleDashed className="mt-0.5 size-4 shrink-0" />
        <span>Results for {round.title} aren&apos;t out yet. You&apos;ll see them here.</span>
      </p>
    );
  }
  return null;
}

/** Required forms done in a round, with what's missing. */
export function RoundChecklist({ round, slug }: { round: RoundView; slug: string }) {
  if (!round.reached || round.requiredTotal === 0) return null;
  const todo = formsToDo(round);
  const missed = round.forms.filter((f) => f.required && f.status === "missed");
  const pct = Math.round((round.requiredDone / round.requiredTotal) * 100);
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span className="text-paper font-medium">
          {round.requiredDone} of {round.requiredTotal} required{" "}
          {round.requiredTotal === 1 ? "form" : "forms"} submitted
        </span>
        {round.eligible ? (
          <span className="text-success inline-flex items-center gap-1 font-medium">
            <CheckCircle2 className="size-3.5" /> Eligible
          </span>
        ) : null}
      </div>
      <div
        className="bg-ink-3 h-1.5 overflow-hidden rounded-full"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={round.requiredTotal}
        aria-valuenow={round.requiredDone}
        aria-label="Required forms submitted"
      >
        <div
          className={cn("h-full rounded-full", round.eligible ? "bg-success" : "bg-orange")}
          style={{ width: `${pct}%` }}
        />
      </div>
      {todo.length ? (
        <p className="border-orange/30 bg-orange-soft text-paper flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm">
          <AlertTriangle className="text-orange mt-0.5 size-4 shrink-0" />
          <span>
            <span className="font-semibold">Incomplete.</span> Submit{" "}
            {todo.map((f, i) => (
              <span key={f.id}>
                {i > 0 ? (i === todo.length - 1 ? " and " : ", ") : null}
                <Link
                  href={`/dashboard/${slug}/forms/${f.id}`}
                  className="text-orange font-medium hover:underline"
                >
                  {f.title}
                </Link>
              </span>
            ))}{" "}
            to be eligible in {round.title}.
          </span>
        </p>
      ) : !round.eligible && missed.length ? (
        <p className="bg-ink-3/60 text-muted flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm">
          <XCircle className="mt-0.5 size-4 shrink-0" />
          <span>
            {missed.map((f) => f.title).join(", ")} closed without a response, so your{" "}
            {round.requiredTotal === 1 ? "entry isn't" : "team isn't"} eligible in {round.title}.
          </span>
        </p>
      ) : null}
    </div>
  );
}

function FormRow({ form, slug }: { form: RoundFormView; slug: string }) {
  const href = `/dashboard/${slug}/forms/${form.id}`;
  const action =
    form.status === "todo" ? (
      <ButtonLink href={href} variant="accent" size="sm">
        Fill form <ArrowRight className="size-3.5" />
      </ButtonLink>
    ) : form.status === "submitted" ? (
      <ButtonLink href={href} variant="ghost" size="sm">
        {form.state === "open" ? "View or edit" : "View"}
      </ButtonLink>
    ) : null;
  const when =
    form.status === "upcoming" ? (
      <>
        Opens <LocalTime iso={form.windowStart} />
      </>
    ) : form.state === "open" ? (
      <>
        Closes <LocalTime iso={form.windowEnd} />
      </>
    ) : form.submittedAt ? (
      <>
        Submitted <LocalTime iso={form.submittedAt} />
      </>
    ) : (
      <>
        Closed <LocalTime iso={form.windowEnd} />
      </>
    );
  return (
    <li className="border-line bg-ink-2/60 flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3">
      <FileText className="text-subtle size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-paper truncate text-sm font-medium">
          {form.title}
          {form.required ? null : <span className="text-subtle font-normal"> · optional</span>}
        </p>
        <p className="text-subtle text-xs">{when}</p>
      </div>
      <Badge tone={FORM_TONE[form.status]}>{FORM_STATUS_LABEL[form.status]}</Badge>
      {action}
    </li>
  );
}

/**
 * Every round of the program for the team, in order: which one is current, what each asks
 * for and what's done, why a round is locked, and each result once it's published.
 */
export function RoundsPanel({ slug, progress }: { slug: string; progress: RoundProgress }) {
  if (!progress.rounds.length) {
    return (
      <PanelNotice Icon={FileText} title="Nothing to submit yet">
        The organizers haven&apos;t set up any rounds with forms. When they do, you&apos;ll fill
        them in here.
      </PanelNotice>
    );
  }
  return (
    <ol className="space-y-4">
      {progress.rounds.map((round, i) => {
        const state = STATE[round.state];
        return (
          <li
            key={round.id}
            id={`round-${round.id}`}
            className={cn(
              "surface scroll-mt-40 rounded-[28px] p-5 sm:p-6",
              round.current && "ring-orange/50 ring-2",
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-subtle text-xs font-medium">
                  Round {i + 1} of {progress.rounds.length}
                  {round.elimination ? " · Only selected teams move on" : ""}
                </p>
                <h3 className="text-paper mt-1 text-lg font-semibold tracking-[-0.02em]">
                  {round.title}
                </h3>
                <p className="text-subtle mt-0.5 text-[13px]">
                  {formatShortRange(round.startsAt, round.endsAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {round.current ? <Badge tone="orange">You&apos;re here</Badge> : null}
                <Badge tone={state.tone}>{state.label}</Badge>
                {round.result ? (
                  <Badge tone={round.result === "selected" ? "success" : "neutral"}>
                    {RESULT_LABEL[round.result]}
                  </Badge>
                ) : null}
              </div>
            </div>

            {round.description ? (
              <p className="text-muted mt-3 text-sm leading-relaxed whitespace-pre-line">
                {round.description}
              </p>
            ) : null}

            <div className="mt-4 space-y-3">
              {round.lock ? (
                <p className="bg-ink-3/60 text-muted flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm">
                  <Lock className="mt-0.5 size-4 shrink-0" />
                  <span>{lockText(round.lock)}</span>
                </p>
              ) : null}
              <RoundResultBanner round={round} />
              <RoundChecklist round={round} slug={slug} />
              {round.forms.length ? (
                <ul className="space-y-2">
                  {round.forms.map((f) => (
                    <FormRow key={f.id} form={f} slug={slug} />
                  ))}
                </ul>
              ) : (
                <p className="text-subtle text-sm">
                  Nothing to submit in this round.
                  {round.reached && !round.lock ? " Follow the announcements for what's next." : ""}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
