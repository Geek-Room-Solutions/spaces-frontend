import { ArrowUpRight, ChevronRight, FileText, Trash2 } from "lucide-react";
import Link from "next/link";

import { PhaseFields } from "@/components/console/phase-form";
import { RichText } from "@/components/shared/rich-text";
import { AddPanel, ConsoleHeader, EmptyState, Panel } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { getContentPage } from "@/lib/api/console/content";
import { formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";
import {
  createPhaseAction,
  deletePhaseAction,
  updatePhaseAction,
} from "@/server/console/actions/phases";

function phaseState(p: { startsAt: Date; endsAt: Date }, now: Date) {
  if (now < p.startsAt) return { tone: "teal", label: "Upcoming" } as const;
  if (now > p.endsAt) return { tone: "neutral", label: "Closed" } as const;
  return { tone: "success", label: "Live" } as const;
}

export default async function PhasesPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  const page = await getContentPage(org, id, "/phases");
  const { hackathon: h, phases } = page;
  const within = { start: h.startDate.toISOString(), end: h.endDate.toISOString() };
  const submissionsIn = new Map(Object.entries(page.submissionsIn));
  const now = new Date();
  const hid = { hackathonId: h.id };

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Phases & Timeline"
        description="The public schedule. Mark a phase as a round to give it forms and select teams there. Phases show in the Order you set, then by start time."
      />

      <AddPanel label="Add a phase" open={!phases.length}>
        <ActionForm action={createPhaseAction} hidden={hid} resetOnSuccess className="space-y-4">
          <PhaseFields idPrefix="new" p={{ position: phases.length }} within={within} />
          <SubmitButton variant="accent">Add phase</SubmitButton>
        </ActionForm>
      </AddPanel>

      {phases.length ? (
        <ol className="border-line relative space-y-6 border-l pl-6">
          {phases.map((p) => {
            const state = phaseState(p, now);
            const subs = submissionsIn.get(p.id) ?? 0;
            return (
              <li key={p.id} className="relative">
                <span
                  className={`border-ink absolute top-5 -left-[31px] size-3 rounded-full border-2 ${
                    state.label === "Live"
                      ? "bg-success"
                      : state.label === "Closed"
                        ? "bg-subtle"
                        : "bg-teal"
                  }`}
                />
                <Panel
                  title={p.title}
                  description={`${formatStamp(p.startsAt.toISOString())} → ${formatStamp(p.endsAt.toISOString())} · ${p.mode}`}
                  actions={
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={state.tone}>{state.label}</Badge>
                      {p.acceptsSubmissions ? <Badge tone="orange">Round</Badge> : null}
                      {p.elimination ? <Badge>Elimination</Badge> : null}
                      {!p.showInTimeline ? <Badge>Hidden</Badge> : null}
                      {/* Phases with submissions can't be deleted (the server refuses too). */}
                      {subs ? null : (
                        <ActionForm
                          action={deletePhaseAction}
                          hidden={{ ...hid, phaseId: p.id }}
                          confirm={`Delete "${p.title}"?`}
                        >
                          <SubmitButton
                            variant="link"
                            aria-label="Delete phase"
                            title="Delete phase"
                            className="border-line text-subtle grid size-9 place-items-center rounded-xl border transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                          >
                            <Trash2 className="size-4" />
                          </SubmitButton>
                        </ActionForm>
                      )}
                    </div>
                  }
                >
                  {p.description ? (
                    <p className="text-muted mb-4 text-sm whitespace-pre-line">
                      <RichText text={p.description} />
                    </p>
                  ) : null}
                  {p.acceptsSubmissions ? (
                    <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-xs">
                      <Link
                        href={consolePath(org, h.id, "rounds")}
                        className="text-orange inline-flex items-center gap-1"
                      >
                        <FileText className="size-3" /> {p.forms} {p.forms === 1 ? "form" : "forms"}{" "}
                        · manage forms
                        <ArrowUpRight className="size-3" />
                      </Link>
                      <Link
                        href={`${consolePath(org, h.id, "submissions")}?phase=${p.id}`}
                        className="text-orange inline-flex items-center gap-1"
                      >
                        {subs} {subs === 1 ? "entry" : "entries"} to review{" "}
                        <ArrowUpRight className="size-3" />
                      </Link>
                    </div>
                  ) : null}
                  <details className="group/edit">
                    <summary className="border-line text-muted hover:border-line-strong hover:bg-ink-3 hover:text-paper group-open/edit:border-orange/40 group-open/edit:bg-orange-soft group-open/edit:text-paper inline-flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-xl border px-3 text-[13px] font-medium transition-colors [&::-webkit-details-marker]:hidden">
                      <ChevronRight className="size-3.5 transition-transform group-open/edit:rotate-90" />
                      Edit phase
                    </summary>
                    <ActionForm
                      action={updatePhaseAction}
                      hidden={{ ...hid, phaseId: p.id }}
                      className="mt-4 space-y-4"
                    >
                      <PhaseFields idPrefix={p.id} p={p} within={within} />
                      <SubmitButton variant="ghost">Save phase</SubmitButton>
                    </ActionForm>
                  </details>
                </Panel>
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState title="No phases yet">Add registration, rounds and the finale.</EmptyState>
      )}
    </div>
  );
}
