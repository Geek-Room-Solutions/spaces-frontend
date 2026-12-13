import { ArrowUpRight, ChevronRight, Eye, EyeOff, FileText, Inbox, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { MoveButtons } from "@/components/console/move-buttons";
import { RoundFormFields } from "@/components/console/round-form-fields";
import { AddPanel, ConsoleHeader, EmptyState, Panel } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { getRoundsPage, type RoundsPage } from "@/lib/api/console/rounds";
import { formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";
import { formatNumber } from "@/lib/utils";
import { createRoundFormAction, publishRoundResultsAction } from "@/server/console/actions/rounds";

export const metadata: Metadata = { title: "Rounds & forms" };

type Round = RoundsPage["rounds"][number];

function roundState(r: { startsAt: Date; endsAt: Date }, now: Date) {
  if (now < r.startsAt) return { tone: "teal", label: "Upcoming" } as const;
  if (now > r.endsAt) return { tone: "neutral", label: "Ended" } as const;
  return { tone: "success", label: "Live" } as const;
}

const plural = (n: number, one: string, many: string) =>
  `${formatNumber(n)} ${n === 1 ? one : many}`;

/**
 * Publishing: participants see this round's decisions only once its results are published.
 * Organizers without both responsibilities see the state, not the buttons.
 */
function Results({
  round,
  hackathonId,
  canPublish,
}: {
  round: Round;
  hackathonId: string;
  canPublish: boolean;
}) {
  const { shortlisted, waitlisted, rejected } = round.counts;
  const decided = shortlisted + waitlisted + rejected;
  const summary = [
    plural(shortlisted, "selected", "selected"),
    plural(waitlisted, "waitlisted", "waitlisted"),
    plural(rejected, "not selected", "not selected"),
  ].join(" · ");
  const published = round.resultsPublishedAt;

  return (
    <div
      className={`mt-5 rounded-2xl border px-4 py-3.5 ${
        published ? "border-success/30 bg-emerald-500/5" : "border-line bg-ink-3/40"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-paper flex items-center gap-2 text-sm font-medium">
            {published ? (
              <>
                <Eye className="text-success size-4" /> Results published{" "}
                <span className="text-subtle font-normal">
                  · {formatStamp(published.toISOString())} IST
                </span>
              </>
            ) : (
              <>
                <EyeOff className="text-subtle size-4" /> Results not published
              </>
            )}
          </p>
          <p className="text-subtle mt-0.5 text-[13px]">
            {decided ? summary : "No decisions yet."}{" "}
            {published
              ? "Participants see their result on their dashboard; decisions you change now show right away."
              : "Participants don't see any decision in this round until you publish."}
          </p>
        </div>
        {canPublish ? (
          <ActionForm
            action={publishRoundResultsAction}
            hidden={{ hackathonId, phaseId: round.id, publish: published ? "0" : "1" }}
            confirm={
              published
                ? `Hide the results of ${round.title}? Participants stop seeing them until you publish again.`
                : `Publish the results of ${round.title}? ${decided ? summary : "No team is decided yet"}; each team sees its result on its dashboard and the next round opens for selected teams.`
            }
          >
            <SubmitButton variant={published ? "ghost" : "accent"} size="sm">
              {published ? "Unpublish" : "Publish results"}
            </SubmitButton>
          </ActionForm>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Rounds and their forms: each round (a phase marked as a round) has the forms teams fill,
 * who is eligible and selected, and whether its results are published.
 */
export default async function RoundsPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const { hackathon: h, viewer, rounds } = await getRoundsPage(org, id);
  const can = (p: "program" | "participants" | "submissions") =>
    viewer.isAdmin || viewer.permissions.includes(p);
  const canBuild = can("program");
  const canPublish = can("participants") && can("submissions");
  // View-only collaborators read responses too; editing them needs the responsibility.
  const canSeeResponses = can("participants") || !!viewer.viewOnly;
  const now = new Date();

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Rounds & forms"
        description="Each round has the forms teams fill. A team that answers every required form is eligible; you select who moves on from the round's team list, then publish the results so participants see them."
      />

      {rounds.length ? (
        <ol className="space-y-6">
          {rounds.map((r, index) => {
            const state = roundState(r, now);
            const required = r.forms.filter((f) => f.required).length;
            return (
              <li key={r.id}>
                <Panel
                  title={`${index + 1}. ${r.title}`}
                  description={`${formatStamp(r.startsAt.toISOString())} → ${formatStamp(r.endsAt.toISOString())} IST`}
                  actions={
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={state.tone}>{state.label}</Badge>
                      {r.elimination ? <Badge>Elimination</Badge> : null}
                      <Link
                        href={`${consolePath(org, id, "participants")}?round=${r.id}`}
                        className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-8 items-center gap-1.5 rounded-xl border px-3 text-[13px] font-medium transition-colors"
                      >
                        <Users className="size-3.5" /> Teams &amp; selection
                        <ArrowUpRight className="size-3" />
                      </Link>
                    </div>
                  }
                >
                  <p className="text-subtle mb-4 text-[13px]">
                    {required
                      ? `Eligible = answered ${required === 1 ? "the required form" : `all ${required} required forms`}.`
                      : "No required form: every team in the round is eligible."}{" "}
                    {plural(r.counts.entries, "team is", "teams are")} eligible or decided.
                  </p>

                  {r.forms.length ? (
                    <ul className="space-y-2">
                      {r.forms.map((f, i) => (
                        <li
                          key={f.id}
                          className="border-line bg-ink-2 flex flex-wrap items-center gap-3 rounded-xl border px-3.5 py-3"
                        >
                          <FileText className="text-subtle size-4 shrink-0" />
                          <Link
                            href={consolePath(org, id, `rounds/forms/${f.id}`)}
                            className="min-w-0 flex-1"
                          >
                            <span className="text-paper hover:text-orange block truncate text-sm font-medium">
                              {f.title}
                            </span>
                            <span className="text-subtle block text-xs">
                              {plural(f.questions, "question", "questions")} · open{" "}
                              {formatStamp(f.windowStart)} → {formatStamp(f.windowEnd)}
                            </span>
                          </Link>
                          <Badge tone={f.required ? "orange" : "neutral"}>
                            {f.required ? "Required" : "Optional"}
                          </Badge>
                          {f.questions === 0 ? (
                            <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-500">
                              No questions
                            </span>
                          ) : null}
                          {canSeeResponses ? (
                            <Link
                              href={consolePath(org, id, `rounds/forms/${f.id}/responses`)}
                              className="text-muted hover:text-paper inline-flex items-center gap-1 text-[13px]"
                            >
                              <Inbox className="size-3.5" /> {formatNumber(f.responses)}
                            </Link>
                          ) : null}
                          {canBuild ? (
                            <MoveButtons
                              hackathonId={h.id}
                              kind="roundForm"
                              itemId={f.id}
                              index={i}
                              count={r.forms.length}
                            />
                          ) : null}
                          <Link
                            href={consolePath(org, id, `rounds/forms/${f.id}`)}
                            aria-label={`Open ${f.title}`}
                            className="text-subtle hover:text-paper"
                          >
                            <ChevronRight className="size-4" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-subtle text-sm">
                      No forms yet. Teams have nothing to fill in this round.
                    </p>
                  )}

                  {canBuild ? (
                    <div className="mt-4">
                      <AddPanel label="Add a form" open={false}>
                        <ActionForm
                          action={createRoundFormAction}
                          hidden={{ hackathonId: h.id, orgId: org, phaseId: r.id }}
                          className="space-y-4"
                        >
                          <RoundFormFields idPrefix={`new-${r.id}`} round={r} />
                          <SubmitButton variant="accent">Add form</SubmitButton>
                        </ActionForm>
                      </AddPanel>
                    </div>
                  ) : null}

                  <Results round={r} hackathonId={h.id} canPublish={canPublish} />
                </Panel>
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState title="No rounds yet">
          <p>
            Mark a phase as a round in{" "}
            <Link href={consolePath(org, id, "phases")} className="text-orange hover:underline">
              Phases &amp; timeline
            </Link>{" "}
            to give it forms and select teams there.
          </p>
        </EmptyState>
      )}
    </div>
  );
}
