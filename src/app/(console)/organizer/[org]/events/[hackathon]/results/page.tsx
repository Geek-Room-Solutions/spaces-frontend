import { ArrowUpRight, Trophy } from "lucide-react";
import Link from "next/link";

import { RemoveButton } from "@/components/console/remove-button";
import { Checkbox, ConsoleHeader, EmptyState, Input, Select } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";
import type { ResultsPage as ResultsData } from "@/lib/api/console/judging";
import { consoleGet, eventPagePath } from "@/lib/api/console/read";
import {
  addAwardAction,
  publishResultsAction,
  removeAwardAction,
} from "@/server/console/actions/results";

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const {
    hackathon: h,
    viewer,
    prizes,
    candidates,
  } = await consoleGet<ResultsData>(eventPagePath(org, id, "/results"), {
    signIn: consolePath(org, id, "results"),
  });
  const winners = prizes.reduce((n, p) => n + p.awards.length, 0);
  const published = !!h.resultsPublishedAt;
  const multipleRounds = new Set(candidates.map((c) => c.phaseId)).size > 1;
  const hid = { hackathonId: h.id };

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Winners"
        description="Record the winners your judges chose for every prize, then publish. Winners appear at the top of the event page and on participant dashboards."
        actions={
          <Link
            href={published ? `/hackathons/${h.slug}#winners` : `/preview/${h.id}#winners`}
            target="_blank"
            className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors"
          >
            {published ? "View on page" : "Preview"} <ArrowUpRight className="size-3" />
          </Link>
        }
      />

      <div className="border-line bg-ink-2 flex flex-wrap items-center gap-6 rounded-xl border p-5">
        <div className="flex items-center gap-3">
          <Trophy className={published ? "text-success size-6" : "text-subtle size-6"} />
          <div>
            <Badge tone={published ? "success" : "neutral"}>
              {published ? "Published" : "Not published"}
            </Badge>
            <p className="text-muted mt-1 text-xs">
              {published
                ? `Public since ${formatStamp(h.resultsPublishedAt!.toISOString())}`
                : `${winners} ${winners === 1 ? "winner" : "winners"} picked across ${prizes.length} ${prizes.length === 1 ? "prize" : "prizes"}`}
            </p>
          </div>
        </div>
        {viewer.isAdmin ? (
          published ? (
            <ActionForm
              action={publishResultsAction}
              hidden={{ ...hid, publish: "0" }}
              confirm="Hide the results from the public page?"
              inlineStatus
              className="ml-auto"
            >
              <SubmitButton variant="ghost" size="sm">
                Unpublish
              </SubmitButton>
            </ActionForm>
          ) : (
            <ActionForm
              action={publishResultsAction}
              hidden={{ ...hid, publish: "1" }}
              confirm="Publish the results? Everyone will see the winners."
              className="ml-auto flex flex-wrap items-center gap-4"
              inlineStatus
            >
              <Checkbox name="notify" label="Email the winners" defaultChecked />
              <Checkbox name="announce" label="Pin an announcement" defaultChecked />
              <SubmitButton variant="accent" size="sm" disabled={!winners}>
                Publish results
              </SubmitButton>
            </ActionForm>
          )
        ) : (
          <p className="text-subtle ml-auto text-xs">Owners and admins publish results.</p>
        )}
      </div>

      {!prizes.length ? (
        <EmptyState title="Add prizes first">
          <Link href={consolePath(org, h.id, "content/prizes")} className="text-orange">
            Set up prizes
          </Link>{" "}
          and come back to declare who won each one.
        </EmptyState>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {prizes.map((p, i) => (
              <li key={p.id} className="border-line bg-ink-2 rounded-xl border">
                <div className="border-line flex items-start justify-between gap-3 border-b p-5">
                  <div>
                    <p className="text-subtle font-mono text-[11px]">
                      {String(i + 1).padStart(2, "0")} · {p.title}
                    </p>
                    <p className="text-paper text-2xl font-semibold tracking-[-0.02em] tabular-nums">
                      {p.value}
                    </p>
                  </div>
                  {p.awards.length ? (
                    <Badge tone="success">
                      {p.awards.length} {p.awards.length === 1 ? "winner" : "winners"}
                    </Badge>
                  ) : (
                    <Badge tone="orange">No winner yet</Badge>
                  )}
                </div>
                <div className="space-y-3 p-5">
                  {p.awards.map((a) => (
                    <div
                      key={a.id}
                      className="border-line flex items-start gap-3 rounded-xl border px-4 py-3"
                    >
                      <Trophy className="text-orange mt-0.5 size-4 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={consolePath(org, h.id, `submissions/${a.submissionId}`)}
                          className="text-paper hover:text-orange text-sm font-semibold"
                        >
                          {a.project}
                        </Link>
                        <p className="text-subtle text-xs">{a.team}</p>
                        {a.note ? <p className="text-muted mt-1 text-xs">{a.note}</p> : null}
                      </div>
                      <RemoveButton
                        action={removeAwardAction}
                        hidden={{ ...hid, awardId: a.id }}
                        label="Remove winner"
                      />
                    </div>
                  ))}
                  <ActionForm
                    action={addAwardAction}
                    hidden={{ ...hid, prizeId: p.id }}
                    resetOnSuccess
                    className="space-y-2"
                  >
                    <Select name="submissionId" defaultValue="" aria-label="Winning submission">
                      <option value="">
                        {p.awards.length ? "Add another winner…" : "Pick the winner…"}
                      </option>
                      {candidates.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.status === "shortlisted" ? "★ " : ""}
                          {c.title} — {c.team}
                          {multipleRounds ? ` (${c.phase})` : ""}
                        </option>
                      ))}
                    </Select>
                    <div className="flex gap-2">
                      <Input
                        name="note"
                        maxLength={140}
                        placeholder="Citation (optional), e.g. Best use of AI"
                        aria-label="Citation"
                      />
                      <SubmitButton variant="ghost" size="sm">
                        Add
                      </SubmitButton>
                    </div>
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
          {!candidates.length ? (
            <p className="text-subtle text-sm">
              Winners are picked from submissions; none have come in yet.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
