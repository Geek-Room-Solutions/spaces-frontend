"use client";

import { AlignLeft, Hash, Link2, ListChecks, Plus, Type, X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ActionForm, SubmitButton, type FormState } from "@/components/forms/action-form";
import type { QuestionCondition } from "@/lib/registration-logic";
import { cn } from "@/lib/utils";

import { Checkbox, Field, Input, Select } from "./ui";

export type QuestionType = "text" | "textarea" | "url" | "number" | "select";

const TYPES: { value: QuestionType; label: string; hint: string; Icon: LucideIcon }[] = [
  { value: "text", label: "Short text", hint: "One line", Icon: Type },
  { value: "textarea", label: "Long text", hint: "A paragraph", Icon: AlignLeft },
  { value: "url", label: "Link", hint: "GitHub, portfolio…", Icon: Link2 },
  { value: "number", label: "Number", hint: "Digits only", Icon: Hash },
  { value: "select", label: "Dropdown", hint: "Pick one option", Icon: ListChecks },
];

const NOTES: Record<Exclude<QuestionType, "select">, string> = {
  text: "Builders answer in one line, up to a few words or a sentence.",
  textarea: "Builders get a larger box for a few sentences.",
  url: "Builders must enter a full link starting with https://.",
  number: "Builders can only enter a number.",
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

/** An answer a question can depend on: "Who they are", or an earlier dropdown question. */
export type ConditionSource = {
  field: string;
  label: string;
  options: { value: string; label: string }[];
};

/**
 * Adds or edits a custom registration question. The answer type decides what comes next
 * (dropdowns get an option list), and a live preview shows what builders will see.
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
  /** What this question can depend on; without sources it is always asked. */
  sources?: ConditionSource[];
}) {
  const start = {
    label: defaults.label ?? "",
    type: defaults.type ?? "text",
    helpText: defaults.helpText ?? "",
    options: defaults.options?.length ? defaults.options : ["", ""],
    required: defaults.required ?? false,
    showIfField: defaults.showIf?.field ?? "",
    showIfValues: defaults.showIf?.values ?? [],
  };
  const [label, setLabel] = useState(start.label);
  const [type, setType] = useState<QuestionType>(start.type);
  const [helpText, setHelpText] = useState(start.helpText);
  const [options, setOptions] = useState<string[]>(start.options);
  const [required, setRequired] = useState(start.required);
  const [showIfField, setShowIfField] = useState(start.showIfField);
  const [showIfValues, setShowIfValues] = useState<string[]>(start.showIfValues);
  const source = sources.find((s) => s.field === showIfField);
  const anchor = useRef<HTMLInputElement>(null);
  const optionList = useRef<HTMLOListElement>(null);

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
      setShowIfField(start.showIfField);
      setShowIfValues(start.showIfValues);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
    // The defaults are fixed for the life of this builder.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filled = [...new Set(options.map((o) => o.trim()).filter(Boolean))];
  const addOption = (focus = true) => {
    if (options.length >= MAX_OPTIONS) return;
    setOptions((o) => [...o, ""]);
    if (focus)
      requestAnimationFrame(() =>
        optionList.current?.querySelector<HTMLInputElement>("li:last-child input")?.focus(),
      );
  };

  return (
    <ActionForm
      action={action}
      hidden={hidden}
      resetOnSuccess={resetOnSuccess}
      className="space-y-5"
    >
      <input ref={anchor} type="hidden" name="type" value={type} />
      <input type="hidden" name="options" value={type === "select" ? filled.join("\n") : ""} />

      <fieldset>
        <legend className="text-paper text-sm font-medium">Answer type</legend>
        <div
          role="radiogroup"
          aria-label="Answer type"
          className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5"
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

      <Field label="Question" htmlFor={`${hidden.questionId ?? "new"}-label`} required>
        <Input
          id={`${hidden.questionId ?? "new"}-label`}
          name="label"
          maxLength={200}
          required
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={
            type === "url"
              ? "GitHub profile"
              : type === "select"
                ? "T-shirt size"
                : "Which year are you in?"
          }
        />
      </Field>
      <Field
        label="Hint"
        htmlFor={`${hidden.questionId ?? "new"}-hint`}
        hint="Optional. Shown under the question."
      >
        <Input
          id={`${hidden.questionId ?? "new"}-hint`}
          name="helpText"
          maxLength={300}
          value={helpText}
          onChange={(e) => setHelpText(e.target.value)}
        />
      </Field>

      {type === "select" ? (
        <div>
          <p className="text-paper text-sm font-medium">
            Options <span className="text-orange">*</span>
          </p>
          <p className="text-subtle mt-0.5 text-xs">Builders pick one of these.</p>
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
          showIfField
            ? "Builders it's shown to can't register without answering."
            : "Builders can't register without answering."
        }
        checked={required}
        onChange={(e) => setRequired(e.currentTarget.checked)}
      />

      {sources.length ? (
        <fieldset className="border-line rounded-xl border p-4">
          <legend className="text-paper px-1 text-sm font-medium">Show this question</legend>
          <input type="hidden" name="showIfField" value={source ? showIfField : ""} />
          {source
            ? showIfValues
                .filter((v) => source.options.some((o) => o.value === v))
                .map((v) => <input key={v} type="hidden" name="showIfValues" value={v} />)
            : null}
          <Select
            aria-label="When to show this question"
            value={source ? showIfField : ""}
            onChange={(e) => {
              setShowIfField(e.target.value);
              setShowIfValues([]);
            }}
          >
            <option value="">Always</option>
            {sources.map((s) => (
              <option key={s.field} value={s.field}>
                Only when “{s.label}” is…
              </option>
            ))}
          </Select>
          {source ? (
            <div className="mt-3">
              <p className="text-subtle text-xs">
                Pick the answers that show it. Builders who answer anything else never see it.
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {source.options.map((o) => (
                  <Checkbox
                    key={o.value}
                    label={o.label}
                    checked={showIfValues.includes(o.value)}
                    onChange={(e) => {
                      const on = e.currentTarget.checked;
                      setShowIfValues((all) =>
                        on ? [...all, o.value] : all.filter((v) => v !== o.value),
                      );
                    }}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </fieldset>
      ) : null}

      <div className="border-line rounded-xl border border-dashed p-4">
        <p className="text-subtle mb-3 text-xs font-medium">Preview</p>
        {source && showIfValues.length ? (
          <p className="text-teal mb-2 text-xs">
            Shown when “{source.label}” is{" "}
            {source.options
              .filter((o) => showIfValues.includes(o.value))
              .map((o) => o.label)
              .join(" or ")}
          </p>
        ) : null}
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
