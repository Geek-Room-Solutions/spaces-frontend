"use client";

import {
  AlignLeft,
  CircleDot,
  GitBranch,
  Hash,
  Link2,
  ListChecks,
  ListTodo,
  Plus,
  SquareCheck,
  Type,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ActionForm, SubmitButton, type FormState } from "@/components/forms/action-form";
import { isChoice, type QuestionCondition, type QuestionType } from "@/lib/registration-logic";
import { cn } from "@/lib/utils";

import { Checkbox, Field, Input, Select } from "./ui";

export type { QuestionType };

const TYPES: { value: QuestionType; label: string; hint: string; Icon: LucideIcon }[] = [
  { value: "text", label: "Short text", hint: "One line", Icon: Type },
  { value: "textarea", label: "Long text", hint: "A paragraph", Icon: AlignLeft },
  { value: "url", label: "Link", hint: "GitHub, portfolio…", Icon: Link2 },
  { value: "number", label: "Number", hint: "Digits only", Icon: Hash },
  { value: "select", label: "Dropdown", hint: "Pick one from a list", Icon: ListChecks },
  { value: "radio", label: "Single choice", hint: "Pick one, all shown", Icon: CircleDot },
  { value: "multiselect", label: "Multiple choice", hint: "Pick any number", Icon: ListTodo },
];

const NOTES: Record<QuestionType, string> = {
  text: "Builders answer in one line, up to a few words or a sentence.",
  textarea: "Builders get a larger box for a few sentences.",
  url: "Builders must enter a full link starting with https://.",
  number: "Builders can only enter a number.",
  select: "Builders pick one option from a dropdown.",
  radio: "Builders see every option and pick one.",
  multiselect: "Builders tick as many options as apply.",
};

const MAX_OPTIONS = 50;

type Defaults = {
  label?: string;
  type?: QuestionType;
  helpText?: string | null;
  options?: string[] | null;
  required?: boolean;
  showIf?: QuestionCondition | null;
};

/** A question another can depend on: "Who they are", or an existing choice question. */
export type ConditionSource = {
  field: string;
  label: string;
  /** Builders can pick several answers, so "all of" makes sense. */
  multiple: boolean;
  options: { value: string; label: string }[];
};

/** "AI or Web" / "AI and Web". */
export function describeCondition(source: ConditionSource, c: QuestionCondition) {
  const labels = c.values.map((v) => source.options.find((o) => o.value === v)?.label ?? v);
  const joined =
    labels.length > 1
      ? `${labels.slice(0, -1).join(", ")} ${c.match === "all" ? "and" : "or"} ${labels.at(-1)}`
      : (labels[0] ?? "");
  return `Shown when “${source.label}” ${source.multiple ? "includes" : "is"} ${joined}`;
}

/**
 * Adds or edits a custom registration question. The answer type decides what comes next
 * (choice questions get an option list), "Dependent question" asks it only after chosen
 * answers to an earlier question, and a live preview shows what builders will see.
 */
export function QuestionBuilder({
  action,
  hidden,
  defaults = {},
  submitLabel,
  resetOnSuccess,
  sources = [],
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  hidden: Record<string, string>;
  defaults?: Defaults;
  submitLabel: string;
  resetOnSuccess?: boolean;
  /** Questions this one can depend on. */
  sources?: ConditionSource[];
}) {
  const start = {
    label: defaults.label ?? "",
    type: defaults.type ?? "text",
    helpText: defaults.helpText ?? "",
    options: defaults.options?.length ? defaults.options : ["", ""],
    required: defaults.required ?? false,
    dependent: Boolean(defaults.showIf),
    field: defaults.showIf?.field ?? "",
    values: defaults.showIf?.values ?? [],
    match: defaults.showIf?.match ?? "any",
  };
  const [label, setLabel] = useState(start.label);
  const [type, setType] = useState<QuestionType>(start.type);
  const [helpText, setHelpText] = useState(start.helpText);
  const [options, setOptions] = useState<string[]>(start.options);
  const [required, setRequired] = useState(start.required);
  const [dependent, setDependent] = useState(start.dependent);
  const [field, setField] = useState(start.field);
  const [values, setValues] = useState<string[]>(start.values);
  const [match, setMatch] = useState<"any" | "all">(start.match);
  const anchor = useRef<HTMLInputElement>(null);
  const optionList = useRef<HTMLOListElement>(null);
  const uid = hidden.questionId ?? "new";

  // After a successful add the form resets; bring the builder back to a blank question.
  useEffect(() => {
    const form = anchor.current?.form;
    if (!form) return;
    const onReset = () => {
      setLabel(start.label);
      setType(start.type);
      setHelpText(start.helpText);
      setOptions(start.options);
      setRequired(start.required);
      setDependent(start.dependent);
      setField(start.field);
      setValues(start.values);
      setMatch(start.match);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
    // The defaults are fixed for the life of this builder.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choice = isChoice(type);
  const filled = [...new Set(options.map((o) => o.trim()).filter(Boolean))];
  const addOption = (focus = true) => {
    if (options.length >= MAX_OPTIONS) return;
    setOptions((o) => [...o, ""]);
    if (focus)
      requestAnimationFrame(() =>
        optionList.current?.querySelector<HTMLInputElement>("li:last-child input")?.focus(),
      );
  };

  // The condition sent: only answers the source still offers, and "all" only when it can hold.
  const source = dependent ? sources.find((s) => s.field === field) : undefined;
  const picked = source ? values.filter((v) => source.options.some((o) => o.value === v)) : [];
  const effectiveMatch = source?.multiple && picked.length > 1 ? match : "any";
  const condition: QuestionCondition | null =
    source && picked.length ? { field, values: picked, match: effectiveMatch } : null;

  return (
    <ActionForm
      action={action}
      hidden={hidden}
      resetOnSuccess={resetOnSuccess}
      className="space-y-5"
    >
      <input ref={anchor} type="hidden" name="type" value={type} />
      <input type="hidden" name="options" value={choice ? filled.join("\n") : ""} />
      {/* Turned on but incomplete is sent as is, so the API says what's missing. */}
      <input type="hidden" name="showIfField" value={dependent ? field : ""} />
      {source ? (
        <>
          {picked.map((v) => (
            <input key={v} type="hidden" name="showIfValues" value={v} />
          ))}
          <input type="hidden" name="showIfMatch" value={effectiveMatch} />
        </>
      ) : null}

      <fieldset>
        <legend className="text-paper text-sm font-medium">Answer type</legend>
        <div
          role="radiogroup"
          aria-label="Answer type"
          className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {TYPES.map(({ value, label: name, hint, Icon }) => {
            const on = type === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setType(value)}
                className={cn(
                  "rounded-xl border p-3 text-left transition-colors",
                  on ? "border-orange bg-orange-soft" : "border-line-strong hover:border-paper/40",
                )}
              >
                <Icon className={cn("size-4", on ? "text-orange" : "text-subtle")} />
                <span className="text-paper mt-2 block text-[13px] font-semibold">{name}</span>
                <span className="text-subtle block text-[11px]">{hint}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <Field label="Question" htmlFor={`${uid}-label`} required>
        <Input
          id={`${uid}-label`}
          name="label"
          maxLength={200}
          required
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={
            type === "url"
              ? "GitHub profile"
              : type === "multiselect"
                ? "Which tracks interest you?"
                : choice
                  ? "T-shirt size"
                  : "Which year are you in?"
          }
        />
      </Field>
      <Field label="Hint" htmlFor={`${uid}-hint`} hint="Optional. Shown under the question.">
        <Input
          id={`${uid}-hint`}
          name="helpText"
          maxLength={300}
          value={helpText}
          onChange={(e) => setHelpText(e.target.value)}
        />
      </Field>

      {choice ? (
        <div>
          <p className="text-paper text-sm font-medium">
            Options <span className="text-orange">*</span>
          </p>
          <p className="text-subtle mt-0.5 text-xs">{NOTES[type]}</p>
          <ol ref={optionList} className="mt-2 space-y-2">
            {options.map((o, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="text-subtle w-5 text-right text-xs tabular-nums">{i + 1}.</span>
                <Input
                  aria-label={`Option ${i + 1}`}
                  value={o}
                  maxLength={100}
                  placeholder={["Small", "Medium", "Large"][i] ?? "Another option"}
                  onChange={(e) =>
                    setOptions((all) => all.map((v, j) => (j === i ? e.target.value : v)))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (i === options.length - 1) addOption();
                      else
                        optionList.current
                          ?.querySelectorAll<HTMLInputElement>("li input")
                          [i + 1]?.focus();
                    }
                  }}
                />
                <button
                  type="button"
                  aria-label={`Remove option ${i + 1}`}
                  disabled={options.length <= 2}
                  onClick={() => setOptions((all) => all.filter((_, j) => j !== i))}
                  className="text-subtle grid size-8 shrink-0 place-items-center rounded-full hover:text-red-400 disabled:opacity-25"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            disabled={options.length >= MAX_OPTIONS}
            onClick={() => addOption()}
            className="border-line-strong hover:border-paper/40 text-paper mt-2 ml-7 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40"
          >
            <Plus className="size-3.5" /> Add option
          </button>
        </div>
      ) : (
        <p className="text-subtle bg-ink-3/40 rounded-xl px-3 py-2 text-xs">{NOTES[type]}</p>
      )}

      <Checkbox
        name="required"
        label="Required"
        hint={
          dependent
            ? "Builders it's shown to can't register without answering."
            : "Builders can't register without answering."
        }
        checked={required}
        onChange={(e) => setRequired(e.currentTarget.checked)}
      />

      <div className="border-line rounded-xl border">
        <label className="flex cursor-pointer items-start gap-3 px-4 py-3">
          <input
            type="checkbox"
            className="accent-orange mt-0.5 size-[18px] shrink-0 cursor-pointer"
            checked={dependent}
            disabled={!sources.length}
            onChange={(e) => setDependent(e.currentTarget.checked)}
          />
          <span>
            <span className="text-paper flex items-center gap-1.5 text-sm font-medium">
              <GitBranch className="text-subtle size-3.5" /> Dependent question
            </span>
            <span className="text-subtle mt-0.5 block text-xs">
              {sources.length
                ? "Ask it only when builders pick certain answers to another question."
                : "Add a dropdown, single choice or multiple choice question first."}
            </span>
          </span>
        </label>

        {dependent && sources.length ? (
          <div className="border-line space-y-4 border-t px-4 py-4">
            <Field label="Depends on" htmlFor={`${uid}-parent`}>
              <Select
                id={`${uid}-parent`}
                required
                value={source ? field : ""}
                onChange={(e) => {
                  setField(e.target.value);
                  setValues([]);
                  setMatch("any");
                }}
              >
                <option value="" disabled>
                  Choose a question
                </option>
                {sources.map((s) => (
                  <option key={s.field} value={s.field}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </Field>

            {source ? (
              <div>
                <p className="text-paper text-sm font-medium">Show it when they pick</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {source.options.map((o) => {
                    const on = picked.includes(o.value);
                    return (
                      <button
                        key={o.value}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          setValues((all) =>
                            on ? all.filter((v) => v !== o.value) : [...all, o.value],
                          )
                        }
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                          on
                            ? "border-orange bg-orange-soft text-paper"
                            : "border-line-strong text-muted hover:border-paper/40",
                        )}
                      >
                        {o.label}
                      </button>
                    );
                  })}
                </div>

                {source.multiple && picked.length > 1 ? (
                  <div
                    role="radiogroup"
                    aria-label="How the answers combine"
                    className="border-line-strong mt-3 inline-flex rounded-lg border p-0.5"
                  >
                    {(
                      [
                        ["any", "Any of these"],
                        ["all", "All of these"],
                      ] as const
                    ).map(([value, text]) => (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={match === value}
                        onClick={() => setMatch(value)}
                        className={cn(
                          "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                          match === value ? "bg-paper text-ink" : "text-muted hover:text-paper",
                        )}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                ) : null}

                <p className={cn("mt-3 text-xs", condition ? "text-teal" : "text-subtle")}>
                  {condition
                    ? `${describeCondition(source, condition)}.`
                    : "Pick at least one answer. Builders who answer anything else never see it."}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="border-line rounded-xl border border-dashed p-4">
        <p className="text-subtle mb-3 text-xs font-medium">Preview</p>
        <p className="text-paper text-sm font-medium">
          {label.trim() || "Your question"}
          {required ? <span className="text-orange"> *</span> : null}
        </p>
        {helpText.trim() ? <p className="text-subtle mt-0.5 text-xs">{helpText}</p> : null}
        <div className="pointer-events-none mt-2" aria-hidden="true" inert>
          {type === "textarea" ? (
            <div className="border-line-strong bg-ink-2 text-subtle h-20 rounded-xl border px-4 py-2.5 text-sm">
              Their answer…
            </div>
          ) : type === "select" ? (
            <Select defaultValue="" key={filled.join("|")}>
              <option value="" disabled>
                Choose one
              </option>
              {filled.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </Select>
          ) : type === "radio" || type === "multiselect" ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(filled.length ? filled : ["Option 1", "Option 2"]).map((o) => (
                <div
                  key={o}
                  className="border-line-strong bg-ink-2 text-paper flex items-center gap-2.5 rounded-xl border px-3 py-2 text-sm"
                >
                  {type === "radio" ? (
                    <span className="border-subtle size-3.5 shrink-0 rounded-full border" />
                  ) : (
                    <SquareCheck className="text-subtle size-4 shrink-0" />
                  )}
                  {o}
                </div>
              ))}
            </div>
          ) : (
            <div className="border-line-strong bg-ink-2 text-subtle rounded-xl border px-4 py-2.5 text-sm">
              {type === "url" ? "https://" : type === "number" ? "0" : "Their answer"}
            </div>
          )}
        </div>
      </div>

      <SubmitButton variant="accent">{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
