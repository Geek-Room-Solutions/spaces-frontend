"use client";

import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  AtSign,
  CalendarDays,
  CheckSquare,
  CircleDot,
  Copy,
  Eye,
  Hash,
  Link2,
  ListChecks,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Type,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { FormFieldInput } from "@/components/event-form/form-field-input";
import { ActionForm, FormStatus, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import {
  FIELD_TYPE_HINT,
  FIELD_TYPE_LABEL,
  FIELD_TYPES,
  FORM_LIMITS,
  hasOptions,
  type FieldType,
  type FormField,
} from "@/lib/forms";
import { cn } from "@/lib/utils";
import { saveRoundFieldsAction } from "@/server/console/actions/rounds";

import { Checkbox, Field, Input } from "./ui";

const TYPE_ICON: Record<FieldType, LucideIcon> = {
  short_text: Type,
  long_text: AlignLeft,
  email: AtSign,
  phone: Phone,
  url: Link2,
  number: Hash,
  date: CalendarDays,
  single_choice: CircleDot,
  multi_choice: ListChecks,
  checkbox: CheckSquare,
};

const PLACEHOLDER: Record<FieldType, string> = {
  short_text: "Project name",
  long_text: "Describe your solution",
  email: "Team lead's email",
  phone: "WhatsApp number",
  url: "GitHub repository",
  number: "Team size",
  date: "Date of birth",
  single_choice: "Which track are you in?",
  multi_choice: "Which technologies did you use?",
  checkbox: "I confirm this is our original work",
};

/** A question while it is being edited; `key` is local, `id` the saved question's. */
type Draft = {
  key: string;
  id?: string;
  label: string;
  helpText: string;
  type: FieldType;
  required: boolean;
  options: string[];
};

let seq = 0;
const newKey = () => `q${Date.now().toString(36)}${(seq++).toString(36)}`;

const toDraft = (f: FormField): Draft => ({
  key: f.id,
  id: f.id,
  label: f.label,
  helpText: f.helpText ?? "",
  type: f.type,
  required: f.required,
  options: f.options.length ? f.options : ["", ""],
});

const blank = (type: FieldType): Draft => ({
  key: newKey(),
  label: "",
  helpText: "",
  type,
  required: type === "checkbox",
  options: ["", ""],
});

const cleanOptions = (options: string[]) => [
  ...new Set(options.map((o) => o.trim().replace(/\s+/g, " ")).filter(Boolean)),
];

/** What the API receives: the questions in order, options only for choice questions. */
function payload(drafts: Draft[]) {
  return JSON.stringify(
    drafts.map((d) => ({
      ...(d.id ? { id: d.id } : {}),
      label: d.label.trim(),
      helpText: d.helpText.trim(),
      type: d.type,
      required: d.required,
      options: hasOptions(d.type) ? cleanOptions(d.options) : [],
    })),
  );
}

/** The first problem with a question, phrased like the API's message, or null. */
function problemOf(d: Draft): string | null {
  if (!d.label.trim()) return "Write the question.";
  if (hasOptions(d.type) && cleanOptions(d.options).length < 2) return "Add at least 2 options.";
  return null;
}

/**
 * A round form's question builder: add questions, choose what each one takes, mark the
 * required ones, reorder and preview the whole form exactly as teams will see it. Nothing is
 * stored until "Save questions"; leaving with unsaved changes asks first.
 */
export function FormBuilder({
  hackathonId,
  formId,
  fields,
  responses,
}: {
  hackathonId: string;
  formId: string;
  fields: FormField[];
  responses: number;
}) {
  const [drafts, setDrafts] = useState<Draft[]>(() => fields.map(toDraft));
  const [open, setOpen] = useState<string | null>(null);
  const [picker, setPicker] = useState(fields.length === 0);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const saved = useRef(payload(fields.map(toDraft)));
  const json = useMemo(() => payload(drafts), [drafts]);
  const dirty = json !== saved.current;
  const problems = drafts.map(problemOf);
  const firstProblem = problems.findIndex(Boolean);

  // A save that succeeds becomes the new baseline (the page re-renders with saved ids).
  useEffect(() => {
    saved.current = payload(fields.map(toDraft));
    setDrafts((current) => {
      // Keep local keys stable for questions that were just saved, so editors stay open.
      const byIndex = fields.map(toDraft);
      return byIndex.length === current.length
        ? byIndex.map((d, i) => ({ ...d, key: current[i]!.key }))
        : byIndex;
    });
  }, [fields]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = (key: string, patch: Partial<Draft>) =>
    setDrafts((all) => all.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  const move = (index: number, by: -1 | 1) =>
    setDrafts((all) => {
      const next = [...all];
      const [item] = next.splice(index, 1);
      next.splice(index + by, 0, item!);
      return next;
    });
  const add = (type: FieldType) => {
    const d = blank(type);
    setDrafts((all) => [...all, d]);
    setOpen(d.key);
    setPicker(false);
    requestAnimationFrame(() => document.getElementById(`${d.key}-label`)?.focus());
  };
  const duplicate = (index: number) => {
    const source = drafts[index]!;
    const copy = { ...source, key: newKey(), id: undefined, label: `${source.label} (copy)` };
    setDrafts((all) => [...all.slice(0, index + 1), copy, ...all.slice(index + 1)]);
    setOpen(copy.key);
  };
  const remove = (key: string) => {
    setDrafts((all) => all.filter((d) => d.key !== key));
    if (open === key) setOpen(null);
  };

  const full = drafts.length >= FORM_LIMITS.fields;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className={cn("min-w-0", tab === "preview" && "hidden xl:block")}>
        {responses > 0 ? (
          <p className="border-orange/30 bg-orange-soft text-paper mb-4 rounded-xl border px-4 py-3 text-[13px] leading-relaxed">
            {responses === 1 ? "1 team has" : `${responses} teams have`} already answered. Their
            answers keep the questions exactly as they were asked; a team that edits its response
            later answers the questions as they are then.
          </p>
        ) : null}

        {drafts.length ? (
          <ol className="space-y-2">
            {drafts.map((d, i) => {
              const Icon = TYPE_ICON[d.type];
              const isOpen = open === d.key;
              const problem = problems[i];
              return (
                <li
                  key={d.key}
                  className={cn(
                    "border-line bg-ink-2 rounded-xl border transition-colors",
                    isOpen && "border-orange/50",
                    problem && !isOpen && "border-red-500/50",
                  )}
                >
                  <div className="flex items-center gap-3 px-3 py-2.5 sm:px-4">
                    <span className="text-subtle w-5 shrink-0 text-right font-mono text-xs tabular-nums">
                      {i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : d.key)}
                      aria-expanded={isOpen}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span className="bg-ink-3 text-paper grid size-8 shrink-0 place-items-center rounded-lg">
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span
                          className={cn(
                            "block truncate text-sm font-medium",
                            d.label.trim() ? "text-paper" : "text-subtle italic",
                          )}
                        >
                          {d.label.trim() || "Untitled question"}
                          {d.required ? <span className="text-orange"> *</span> : null}
                        </span>
                        <span className="text-subtle block text-xs">
                          {FIELD_TYPE_LABEL[d.type]}
                          {hasOptions(d.type) ? ` · ${cleanOptions(d.options).length} options` : ""}
                          {problem && !isOpen ? (
                            <span className="text-red-500"> · {problem}</span>
                          ) : null}
                        </span>
                      </span>
                    </button>
                    <span className="flex shrink-0 items-center gap-0.5">
                      <IconButton
                        label="Move up"
                        Icon={ArrowUp}
                        disabled={i === 0}
                        onClick={() => move(i, -1)}
                      />
                      <IconButton
                        label="Move down"
                        Icon={ArrowDown}
                        disabled={i === drafts.length - 1}
                        onClick={() => move(i, 1)}
                      />
                      <IconButton
                        label={isOpen ? "Close" : "Edit"}
                        Icon={isOpen ? X : Pencil}
                        onClick={() => setOpen(isOpen ? null : d.key)}
                      />
                    </span>
                  </div>

                  {isOpen ? (
                    <QuestionEditor
                      draft={d}
                      onChange={(patch) => update(d.key, patch)}
                      onDuplicate={full ? undefined : () => duplicate(i)}
                      onRemove={() => remove(d.key)}
                      problem={problem}
                    />
                  ) : null}
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="border-line rounded-xl border border-dashed px-6 py-10 text-center">
            <p className="text-paper text-sm font-semibold">No questions yet</p>
            <p className="text-subtle mt-1 text-xs">
              Pick what your first question takes. Teams answer them in this order.
            </p>
          </div>
        )}

        <div className="mt-3">
          {picker ? (
            <div className="border-line rounded-xl border p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-paper text-sm font-medium">Add a question</p>
                {drafts.length ? (
                  <IconButton label="Cancel" Icon={X} onClick={() => setPicker(false)} />
                ) : null}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {FIELD_TYPES.map((type) => {
                  const Icon = TYPE_ICON[type];
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => add(type)}
                      className="border-line-strong hover:border-orange/60 hover:bg-orange-soft rounded-xl border p-3 text-left transition-colors"
                    >
                      <Icon className="text-orange size-4" />
                      <span className="text-paper mt-2 block text-[13px] font-semibold">
                        {FIELD_TYPE_LABEL[type]}
                      </span>
                      <span className="text-subtle block text-[11px]">{FIELD_TYPE_HINT[type]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={full}
              onClick={() => setPicker(true)}
              className="border-line-strong text-paper hover:border-orange/60 hover:bg-orange-soft flex w-full items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-3 text-sm font-medium transition-colors disabled:opacity-40"
            >
              <Plus className="size-4" />
              {full ? `Forms hold up to ${FORM_LIMITS.fields} questions` : "Add a question"}
            </button>
          )}
        </div>

        <ActionForm
          action={saveRoundFieldsAction}
          hidden={{ hackathonId, formId, fields: json }}
          manualStatus
          className="border-line bg-ink-2 sticky bottom-0 z-10 mt-5 flex flex-wrap items-center gap-3 border-t py-4"
        >
          <SubmitButton variant="accent" disabled={firstProblem !== -1}>
            Save questions
          </SubmitButton>
          <FormStatus
            fallback={
              firstProblem !== -1 ? (
                <p className="text-[13px] text-red-500">
                  Question {firstProblem + 1}: {problems[firstProblem]}
                </p>
              ) : dirty ? (
                <p className="text-subtle text-[13px]">Unsaved changes</p>
              ) : null
            }
          />
        </ActionForm>
      </div>

      <div className={cn("min-w-0", tab === "edit" && "hidden xl:block")}>
        <div className="xl:sticky xl:top-6">
          <div className="border-line bg-ink-2 rounded-xl border">
            <div className="border-line flex items-center gap-2 border-b px-4 py-3">
              <Eye className="text-subtle size-4" />
              <p className="text-paper text-sm font-medium">Live preview</p>
              <span className="text-subtle ml-auto text-xs">What teams see</span>
            </div>
            <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5" inert>
              {drafts.length ? (
                drafts.map((d) => (
                  <FormFieldInput
                    key={d.key}
                    preview
                    field={{
                      id: d.key,
                      label: d.label.trim() || "Untitled question",
                      helpText: d.helpText.trim() || null,
                      type: d.type,
                      required: d.required,
                      options: hasOptions(d.type)
                        ? cleanOptions(d.options).length
                          ? cleanOptions(d.options)
                          : ["Option 1", "Option 2"]
                        : [],
                    }}
                  />
                ))
              ) : (
                <p className="text-subtle py-8 text-center text-sm">
                  Questions appear here as you add them.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-line bg-ink-2 fixed inset-x-4 bottom-4 z-20 flex rounded-full border p-1 shadow-lg xl:hidden">
        {(["edit", "preview"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            aria-pressed={tab === t}
            className={cn(
              "flex-1 rounded-full px-4 py-2 text-sm font-medium capitalize transition-colors",
              tab === t ? "bg-orange text-white" : "text-subtle",
            )}
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}

function IconButton({
  label,
  Icon,
  onClick,
  disabled,
  danger,
}: {
  label: string;
  Icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "text-subtle hover:bg-ink-3 hover:text-paper grid size-8 place-items-center rounded-lg transition-colors disabled:opacity-25 disabled:hover:bg-transparent",
        danger && "hover:text-red-500",
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}

function QuestionEditor({
  draft: d,
  onChange,
  onDuplicate,
  onRemove,
  problem,
}: {
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
  onDuplicate?: () => void;
  onRemove: () => void;
  problem: string | null;
}) {
  const list = useRef<HTMLOListElement>(null);
  const focusOption = (i: number) =>
    requestAnimationFrame(() =>
      list.current?.querySelectorAll<HTMLInputElement>("li input")[i]?.focus(),
    );

  return (
    <div className="border-line space-y-4 border-t px-4 pt-4 pb-4 sm:pl-12">
      <Field label="Answer type">
        <div role="radiogroup" aria-label="Answer type" className="flex flex-wrap gap-1.5">
          {FIELD_TYPES.map((type) => {
            const Icon = TYPE_ICON[type];
            const on = d.type === type;
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange({ type })}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
                  on
                    ? "border-orange bg-orange-soft text-paper"
                    : "border-line-strong text-subtle hover:text-paper",
                )}
              >
                <Icon className="size-3.5" /> {FIELD_TYPE_LABEL[type]}
              </button>
            );
          })}
        </div>
      </Field>

      <Field
        label={d.type === "checkbox" ? "Statement to tick" : "Question"}
        htmlFor={`${d.key}-label`}
        required
      >
        <Input
          id={`${d.key}-label`}
          value={d.label}
          maxLength={FORM_LIMITS.label}
          placeholder={PLACEHOLDER[d.type]}
          aria-invalid={problem === "Write the question." ? true : undefined}
          onChange={(e) => onChange({ label: e.target.value })}
        />
      </Field>
      <Field label="Hint" htmlFor={`${d.key}-hint`} hint="Optional. Shown under the question.">
        <Input
          id={`${d.key}-hint`}
          value={d.helpText}
          maxLength={FORM_LIMITS.helpText}
          placeholder="e.g. A public repository link"
          onChange={(e) => onChange({ helpText: e.target.value })}
        />
      </Field>

      {hasOptions(d.type) ? (
        <div>
          <p className="text-paper text-sm font-medium">
            Options <span className="text-orange">*</span>
          </p>
          <p className="text-subtle mt-0.5 text-xs">
            {d.type === "single_choice" ? "Teams pick one." : "Teams pick any number."} Press Enter
            to add another.
          </p>
          <ol ref={list} className="mt-2 space-y-2">
            {d.options.map((o, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="text-subtle w-5 text-right text-xs tabular-nums">{i + 1}.</span>
                <Input
                  aria-label={`Option ${i + 1}`}
                  value={o}
                  maxLength={FORM_LIMITS.option}
                  placeholder={`Option ${i + 1}`}
                  onChange={(e) =>
                    onChange({ options: d.options.map((v, j) => (j === i ? e.target.value : v)) })
                  }
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    if (i === d.options.length - 1) {
                      if (d.options.length >= FORM_LIMITS.options) return;
                      onChange({ options: [...d.options, ""] });
                      focusOption(i + 1);
                    } else focusOption(i + 1);
                  }}
                />
                <button
                  type="button"
                  aria-label={`Remove option ${i + 1}`}
                  disabled={d.options.length <= 2}
                  onClick={() => onChange({ options: d.options.filter((_, j) => j !== i) })}
                  className="text-subtle grid size-8 shrink-0 place-items-center rounded-full hover:text-red-500 disabled:opacity-25"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            disabled={d.options.length >= FORM_LIMITS.options}
            onClick={() => {
              onChange({ options: [...d.options, ""] });
              focusOption(d.options.length);
            }}
            className="border-line-strong hover:border-paper/40 text-paper mt-2 ml-7 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40"
          >
            <Plus className="size-3.5" /> Add option
          </button>
        </div>
      ) : null}

      <Checkbox
        label="Required"
        hint={
          d.type === "checkbox"
            ? "Teams must tick it to submit."
            : "Teams can't submit without answering."
        }
        checked={d.required}
        onChange={(e) => onChange({ required: e.currentTarget.checked })}
      />

      {problem ? <p className="text-[13px] text-red-500">{problem}</p> : null}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {onDuplicate ? (
          <button
            type="button"
            onClick={onDuplicate}
            className="border-line-strong text-paper hover:bg-ink-3 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs"
          >
            <Copy className="size-3.5" /> Duplicate
          </button>
        ) : null}
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-500 hover:bg-red-500/10"
        >
          <Trash2 className="size-3.5" /> Remove question
        </button>
        <Badge className="ml-auto">{FIELD_TYPE_LABEL[d.type]}</Badge>
      </div>
    </div>
  );
}
