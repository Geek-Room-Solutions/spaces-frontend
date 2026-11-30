import { ArrowUpRight, ChevronRight, Plus, Trash2 } from "lucide-react";
import Link from "next/link";

import { ItemRow } from "@/components/console/item-row";
import { MoveButtons } from "@/components/console/move-buttons";
import { PhaseFields } from "@/components/console/phase-form";
import { RichText } from "@/components/shared/rich-text";
import { RemoveButton } from "@/components/console/remove-button";
import {
  AddPanel,
  Checkbox,
  ConsoleHeader,
  EmptyState,
  Field,
  Input,
  Panel,
  Select,
  Textarea,
} from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { getContentPage } from "@/lib/api/console/content";
import type { SubmissionQuestionRow } from "@/lib/api/console/types";
import { formatStamp } from "@/lib/dates";
import { consolePath } from "@/lib/routes";
import {
  addQuestionAction,
  createPhaseAction,
  deletePhaseAction,
  deleteQuestionAction,
  updatePhaseAction,
  updateQuestionAction,
} from "@/server/console/actions/phases";

const TYPE_LABEL = {
  text: "Short text",
  textarea: "Long text",
  url: "Link",
  select: "Dropdown",
  number: "Number",
};

type Question = SubmissionQuestionRow;

function QuestionFields({ idPrefix, q }: { idPrefix: string; q?: Question }) {
  const id = (n: string) => `${idPrefix}-${n}`;
  return (
    <div className="space-y-3">
      <Field label="Question" htmlFor={id("label")} required>
        <Input
          id={id("label")}
          name="label"
          defaultValue={q?.label}
          maxLength={200}
          placeholder="e.g. GitHub repository"
        />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Hint" htmlFor={id("helpText")}>
          <Input id={id("helpText")} name="helpText" defaultValue={q?.helpText ?? ""} />
        </Field>
        <Field label="Answer type" htmlFor={id("type")}>
          <Select id={id("type")} name="type" defaultValue={q?.type ?? "text"}>
            {Object.entries(TYPE_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Dropdown options" htmlFor={id("options")} hint="One per line">
        <Textarea
          id={id("options")}
          name="options"
          rows={2}
          defaultValue={q?.options?.join("\n") ?? ""}
        />
      </Field>
      <Checkbox name="required" label="Required" defaultChecked={q?.required ?? true} />
    </div>
  );
}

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
        description="The public schedule, plus submission rounds and the questions teams answer. Phases show in the Order you set, then by start time."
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
                      {p.acceptsSubmissions ? <Badge tone="orange">Submissions</Badge> : null}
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
                    <Link
                      href={`${consolePath(org, h.id, "submissions")}?phase=${p.id}`}
                      className="text-orange mb-4 inline-flex items-center gap-1 text-xs"
                    >
                      {subs} {subs === 1 ? "submission" : "submissions"}{" "}
                      <ArrowUpRight className="size-3" />
                    </Link>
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

                  {p.acceptsSubmissions ? (
                    <div className="border-line mt-6 border-t pt-6">
                      <div>
                        <h3 className="text-paper text-sm font-semibold">Submission questions</h3>
                        <p className="text-subtle text-xs">
                          Project title is always asked. Add what your judges need to see.
                        </p>
                        <ul className="mt-3 space-y-2">
                          {p.questions.map((q, i) => (
                            <ItemRow
                              key={q.id}
                              className="rounded-xl [&>div:first-child]:p-3"
                              edit={
                                <ActionForm
                                  action={updateQuestionAction}
                                  hidden={{ ...hid, phaseId: p.id, questionId: q.id }}
                                  className="space-y-3"
                                >
                                  <QuestionFields idPrefix={q.id} q={q} />
                                  <SubmitButton variant="ghost" size="sm">
                                    Save question
                                  </SubmitButton>
                                </ActionForm>
                              }
                              controls={
                                <>
                                  <MoveButtons
                                    hackathonId={h.id}
                                    kind="submissionQuestion"
                                    itemId={q.id}
                                    index={i}
                                    count={p.questions.length}
                                  />
                                  <RemoveButton
                                    action={deleteQuestionAction}
                                    hidden={{ ...hid, phaseId: p.id, questionId: q.id }}
                                  />
                                </>
                              }
                            >
                              <span className="text-paper block truncate text-sm">
                                {q.label}
                                {q.required ? <span className="text-orange"> *</span> : null}
                              </span>
                              <span className="text-subtle text-[11px]">{TYPE_LABEL[q.type]}</span>
                            </ItemRow>
                          ))}
                        </ul>
                        <details className="mt-3">
                          <summary className="border-line-strong text-paper hover:bg-ink-3 inline-flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-xl border border-dashed px-3 text-[13px] font-medium transition-colors [&::-webkit-details-marker]:hidden">
                            <Plus className="size-3.5" /> Add question
                          </summary>
                          <ActionForm
                            action={addQuestionAction}
                            hidden={{ ...hid, phaseId: p.id, position: String(p.questions.length) }}
                            resetOnSuccess
                            className="mt-3 space-y-3"
                          >
                            <QuestionFields idPrefix={`new-${p.id}`} />
                            <SubmitButton variant="ghost" size="sm">
                              Add question
                            </SubmitButton>
                          </ActionForm>
                        </details>
                      </div>
                    </div>
                  ) : null}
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
