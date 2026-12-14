import { ArrowUpRight, Lock, Pause, Play } from "lucide-react";
import Link from "next/link";

import { ItemRow } from "@/components/console/item-row";
import { MoveButtons } from "@/components/console/move-buttons";
import {
  describeCondition,
  QuestionBuilder,
  type ConditionSource,
} from "@/components/console/question-builder";
import { RemoveButton } from "@/components/console/remove-button";
import { Checkbox, ConsoleHeader, Field, Input, Panel } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { getContentPage } from "@/lib/api/console/content";
import { formatStamp } from "@/lib/dates";
import { ROLE_LABELS } from "@/lib/eligibility";
import { isChoice, parentQuestion, ROLE_FIELD } from "@/lib/registration-logic";
import { formatNumber, toLocalInput } from "@/lib/utils";
import {
  addRegistrationQuestionAction,
  removeRegistrationQuestionAction,
  saveRegistrationSettingsAction,
  setRegistrationsPausedAction,
  updateRegistrationQuestionAction,
} from "@/server/console/actions/content";
import { DateCheck } from "@/components/console/date-check";

const TYPE_LABEL = {
  text: "Short text",
  textarea: "Long text",
  url: "Link",
  select: "Dropdown",
  radio: "Single choice",
  multiselect: "Multiple choice",
  number: "Number",
} as const;

/** The built-in questions builders must answer, for this event's settings. */
function standardQuestions(h: { participation: "team" | "individual" }) {
  return [
    { label: "Full name and email", detail: "From their account" },
    { label: "Who they are", detail: "Student, working professional, founder or other" },
    { label: "College or company", detail: "Short text" },
    { label: "Country they're based in", detail: "From a list" },
    { label: "Gender", detail: '"Prefer not to say" counts as an answer' },
    { label: "Phone", detail: "For event-day updates" },
    {
      label: "Year they graduate",
      detail: "Students only. Checked against your graduation-year limits, if you set any.",
      badge: "Students",
    },
    {
      label: "Designation and years of experience",
      detail: "Working professionals only. Filled in from their profile when they have it.",
      badge: "Professionals",
    },
    ...(h.participation === "team"
      ? [{ label: "Team", detail: "Create a team, join with a code, or go solo, with a team name" }]
      : []),
    { label: "What they want to build", detail: "A sentence or two" },
    { label: "Accept the rules and code of conduct", detail: "Checkbox" },
  ];
}

const ROLE_SOURCE: ConditionSource = {
  field: ROLE_FIELD,
  label: "Who they are",
  multiple: false,
  options: (Object.keys(ROLE_LABELS) as (keyof typeof ROLE_LABELS)[]).map((r) => ({
    value: r,
    label: ROLE_LABELS[r],
  })),
};

export default async function RegistrationPage({
  params,
}: {
  params: Promise<{ org: string; hackathon: string }>;
}) {
  const { org, hackathon: id } = await params;
  // `seats`: registered and not rejected.
  const { hackathon: h, questions, seats } = await getContentPage(org, id, "/registration");
  const closesAt = h.registrationDeadline ?? h.endDate;
  const now = new Date();
  const state = h.externalUrl
    ? { tone: "neutral", label: "External", text: "Builders register on your external link." }
    : h.status !== "published"
      ? { tone: "neutral", label: "Not live", text: "Registrations open once you publish." }
      : h.registrationsPaused
        ? { tone: "orange", label: "Paused", text: "Nobody new can register until you resume." }
        : closesAt < now
          ? { tone: "neutral", label: "Closed", text: "The registration deadline has passed." }
          : h.capacity && seats >= h.capacity
            ? { tone: "orange", label: "Full", text: "Every seat is taken." }
            : {
                tone: "success",
                label: "Open",
                text: `Closes ${formatStamp(closesAt.toISOString())} IST.`,
              };
  const pct = h.capacity ? Math.min(100, Math.round((seats / h.capacity) * 100)) : 0;
  const hid = { hackathonId: h.id };
  const standard = standardQuestions(h);
  // A question can depend on who the builder is or on any choice question, but never on
  // itself or a question below it in its own chain (the API refuses loops too).
  const choiceSources: ConditionSource[] = questions
    .filter((q) => isChoice(q.type) && q.options?.length)
    .map((q) => ({
      field: `q_${q.id}`,
      label: q.label,
      multiple: q.type === "multiselect",
      options: (q.options ?? []).map((o) => ({ value: o, label: o })),
    }));
  const parentOf = new Map(questions.map((q) => [q.id, parentQuestion(q.showIf)]));
  const dependsOn = (id: string, ancestor: string) => {
    const seen = new Set<string>();
    for (let p = parentOf.get(id); p && !seen.has(p); p = parentOf.get(p)) {
      if (p === ancestor) return true;
      seen.add(p);
    }
    return false;
  };
  const sourcesFor = (id?: string) => [
    ROLE_SOURCE,
    ...choiceSources.filter(
      (s) => !id || (s.field !== `q_${id}` && !dependsOn(s.field.slice(2), id)),
    ),
  ];
  const conditionText = (c: (typeof questions)[number]["showIf"]) => {
    if (!c) return null;
    const src =
      c.field === ROLE_FIELD ? ROLE_SOURCE : choiceSources.find((d) => d.field === c.field);
    return src ? describeCondition(src, c) : null;
  };
  const dependents = (id: string) =>
    questions.filter((q) => parentQuestion(q.showIf) === id).map((q) => `“${q.label}”`);

  return (
    <div className="space-y-6">
      <ConsoleHeader
        title="Custom form"
        description="Who can register, until when, and what you ask them."
        actions={
          h.status === "published" ? (
            <Link
              href={`/hackathons/${h.slug}/register`}
              target="_blank"
              className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors"
            >
              Open the form <ArrowUpRight className="size-3" />
            </Link>
          ) : null
        }
      />

      <div className="border-line bg-ink-2 grid grid-cols-1 gap-6 rounded-xl border p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-center">
        <div>
          <p className="text-subtle text-xs font-medium">Status</p>
          <div className="mt-1 flex items-center gap-2">
            <Badge tone={state.tone as "neutral" | "orange" | "success"}>{state.label}</Badge>
          </div>
          <p className="text-muted mt-2 text-xs">{state.text}</p>
        </div>
        <div>
          <p className="text-subtle text-xs font-medium">Seats taken</p>
          <p className="text-paper mt-1 text-2xl font-semibold tracking-[-0.02em] tabular-nums">
            {formatNumber(seats)}
            <span className="text-subtle font-mono text-xs font-normal">
              {h.capacity ? ` / ${formatNumber(h.capacity)}` : " · no limit"}
            </span>
          </p>
          {h.capacity ? (
            <div className="bg-ink-3 mt-2 h-1.5 overflow-hidden rounded-full">
              <div
                className={pct >= 90 ? "bg-orange h-full" : "bg-success h-full"}
                style={{ width: `${pct}%` }}
              />
            </div>
          ) : null}
        </div>
        {!h.externalUrl ? (
          <ActionForm
            action={setRegistrationsPausedAction}
            hidden={{ ...hid, paused: h.registrationsPaused ? "0" : "1" }}
            confirm={
              h.registrationsPaused
                ? undefined
                : "Pause registrations? The Register button closes until you resume."
            }
            inlineStatus
          >
            <SubmitButton variant={h.registrationsPaused ? "accent" : "ghost"} size="sm">
              {h.registrationsPaused ? (
                <>
                  <Play className="size-3.5" /> Resume
                </>
              ) : (
                <>
                  <Pause className="size-3.5" /> Pause
                </>
              )}
            </SubmitButton>
          </ActionForm>
        ) : null}
      </div>

      <Panel
        title="Registration form"
        description="Everything builders answer, in order. Add your own questions on the right; every one is required."
      >
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <div>
            <h3 className="text-paper text-sm font-semibold">
              Questions builders answer{" "}
              <span className="text-subtle font-normal">
                · {standard.length + questions.length}
              </span>
            </h3>
            <ol className="mt-3 space-y-2">
              {standard.map((f) => (
                <li
                  key={f.label}
                  className="border-line flex items-start gap-3 rounded-xl border px-4 py-3"
                >
                  <Lock className="text-subtle mt-0.5 size-3.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-paper text-sm font-medium">
                      {f.label} <span className="text-orange">*</span>
                    </p>
                    <p className="text-subtle mt-0.5 text-xs">{f.detail}</p>
                  </div>
                  <Badge>{"badge" in f ? f.badge : "Always"}</Badge>
                </li>
              ))}
            </ol>
            {questions.length ? (
              <ul className="mt-2 space-y-2">
                {questions.map((q, i) => (
                  <ItemRow
                    key={q.id}
                    edit={
                      <QuestionBuilder
                        action={updateRegistrationQuestionAction}
                        hidden={{ ...hid, questionId: q.id }}
                        defaults={q}
                        sources={sourcesFor(q.id)}
                        submitLabel="Save question"
                      />
                    }
                    controls={
                      <>
                        <MoveButtons
                          hackathonId={h.id}
                          kind="registrationQuestion"
                          itemId={q.id}
                          index={i}
                          count={questions.length}
                        />
                        <RemoveButton
                          action={removeRegistrationQuestionAction}
                          hidden={{ ...hid, questionId: q.id }}
                          confirm={
                            dependents(q.id).length
                              ? `Remove this question? ${dependents(q.id).join(", ")} ${dependents(q.id).length === 1 ? "depends" : "depend"} on it and will be asked of everyone. Answers already given stay in the export.`
                              : "Remove this question? Answers already given stay in the export."
                          }
                        />
                      </>
                    }
                  >
                    <p className="text-paper text-sm font-medium">
                      {q.label}
                      {q.required ? <span className="text-orange"> *</span> : null}
                    </p>
                    <p className="text-subtle mt-0.5 text-xs">
                      {TYPE_LABEL[q.type]} · {q.required ? "Required" : "Optional"}
                      {isChoice(q.type) && q.options?.length ? ` · ${q.options.join(", ")}` : ""}
                    </p>
                    {q.helpText ? <p className="text-muted mt-1 text-xs">{q.helpText}</p> : null}
                    {conditionText(q.showIf) ? (
                      <p className="text-teal mt-1 text-xs font-medium">
                        {conditionText(q.showIf)}
                      </p>
                    ) : null}
                  </ItemRow>
                ))}
              </ul>
            ) : (
              <p className="text-subtle mt-3 text-xs">
                No questions of your own yet. Ask for GitHub, year of study, T-shirt size or
                anything your judges need. Turn on &ldquo;Dependent question&rdquo; to ask one only
                after certain answers to another, like &ldquo;Which OS?&rdquo; only after a
                &ldquo;Yes&rdquo; to &ldquo;Bringing a laptop?&rdquo;.
              </p>
            )}
          </div>
          <div className="border-line bg-ink-3/30 rounded-xl border p-5">
            <h3 className="text-paper mb-4 text-sm font-semibold">Add a question</h3>
            <QuestionBuilder
              action={addRegistrationQuestionAction}
              hidden={{ ...hid, position: String(questions.length) }}
              sources={sourcesFor()}
              submitLabel="Add question"
              resetOnSuccess
            />
          </div>
        </div>
      </Panel>
      <Panel title="Rules">
        <ActionForm action={saveRegistrationSettingsAction} hidden={hid} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field
              label="Registrations open (IST)"
              htmlFor="registrationOpensAt"
              hint="Optional. Shown on the event page; registration itself isn't blocked before it."
            >
              <Input
                id="registrationOpensAt"
                name="registrationOpensAt"
                type="datetime-local"
                max={toLocalInput(h.endDate)}
                defaultValue={h.registrationOpensAt ? toLocalInput(h.registrationOpensAt) : ""}
              />
            </Field>
            <Field
              label="Registrations close (IST)"
              htmlFor="registrationDeadline"
              hint="Can be before the event starts, e.g. sign-ups close a week before an in-person day."
              required
            >
              <Input
                id="registrationDeadline"
                name="registrationDeadline"
                type="datetime-local"
                max={toLocalInput(h.endDate)}
                defaultValue={toLocalInput(closesAt)}
              />
            </Field>
            <DateCheck
              deadline="registrationDeadline"
              within={{ start: h.startDate.toISOString(), end: h.endDate.toISOString() }}
              className="sm:col-span-2"
            />
            <Field label="Seat limit" htmlFor="capacity" hint="Empty = unlimited">
              <Input
                id="capacity"
                name="capacity"
                type="number"
                min={1}
                defaultValue={h.capacity ?? ""}
              />
            </Field>
            <Field
              label="Only allow these email domains"
              htmlFor="allowedDomains"
              hint="For college or company-only events, e.g. iitd.ac.in, dtu.ac.in. Empty = anyone."
              className="sm:col-span-2"
            >
              <Input
                id="allowedDomains"
                name="allowedDomains"
                defaultValue={h.allowedDomains.join(", ")}
                placeholder="iitd.ac.in, dtu.ac.in"
              />
            </Field>
          </div>
          <fieldset className="border-line rounded-xl border p-4">
            <legend className="text-paper px-1 text-sm font-medium">Who can register</legend>
            <p className="text-subtle text-xs">
              Leave every box ticked to keep it open to everyone. Builders outside these rules
              can&apos;t register, and the program page lists them.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
              {(Object.keys(ROLE_LABELS) as (keyof typeof ROLE_LABELS)[]).map((role) => (
                <Checkbox
                  key={role}
                  name="eligibleRoles"
                  value={role}
                  label={ROLE_LABELS[role]}
                  defaultChecked={!h.eligibleRoles.length || h.eligibleRoles.includes(role)}
                />
              ))}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field
                label="Students graduating from"
                htmlFor="graduationYearMin"
                hint="Earliest year, e.g. 2026. Empty = no limit."
              >
                <Input
                  id="graduationYearMin"
                  name="graduationYearMin"
                  type="number"
                  min={1980}
                  max={2100}
                  defaultValue={h.graduationYearMin ?? ""}
                />
              </Field>
              <Field
                label="…up to"
                htmlFor="graduationYearMax"
                hint="Latest year, e.g. 2029. Empty = no limit."
              >
                <Input
                  id="graduationYearMax"
                  name="graduationYearMax"
                  type="number"
                  min={1980}
                  max={2100}
                  defaultValue={h.graduationYearMax ?? ""}
                />
              </Field>
            </div>
          </fieldset>
          <Checkbox
            name="requireApproval"
            label="Review registrations before accepting"
            hint="New builders wait as pending until you approve them in Participants. Only approved builders can submit."
            defaultChecked={h.requireApproval}
          />
          <SubmitButton variant="accent">Save rules</SubmitButton>
        </ActionForm>
      </Panel>
    </div>
  );
}
