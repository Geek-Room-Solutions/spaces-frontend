import { GlassSelect } from "@/components/ui/glass-select";
import type { QuestionCondition } from "@/lib/registration-logic";
import { cn } from "@/lib/utils";

import { fieldClass } from "./field-class";

export { fieldClass };

export type QuestionView = {
  id: string;
  label: string;
  helpText?: string | null;
  type: "text" | "textarea" | "url" | "select" | "number";
  required: boolean;
  options?: string[] | null;
  /** Ask only for some answers to an earlier question (or some roles); null = always. */
  showIf?: QuestionCondition | null;
};

export const labelClass = "text-paper text-[13px] font-medium tracking-tight";

export const errorClass = "mt-1.5 text-[13px] text-red-600 dark:text-red-400";

/** Renders an organizer-defined question; the input is named `${prefix}${id}`. */
export function QuestionField({
  question,
  prefix = "q_",
  defaultValue,
  error,
  onAnswer,
}: {
  question: QuestionView;
  prefix?: string;
  defaultValue?: string;
  error?: string;
  /** Called with the new answer as the builder types or picks (for conditional questions). */
  onAnswer?: (value: string) => void;
}) {
  const name = `${prefix}${question.id}`;
  const common = {
    id: name,
    name,
    required: question.required,
    defaultValue,
    "aria-invalid": error ? true : undefined,
    onChange: onAnswer
      ? (e: { currentTarget: { value: string } }) => onAnswer(e.currentTarget.value)
      : undefined,
  };
  return (
    <div>
      <label htmlFor={name} className={labelClass}>
        {question.label}
        {question.required ? <span className="text-orange"> *</span> : null}
      </label>
      {question.helpText ? (
        <p className="text-subtle mt-0.5 text-[13px]">{question.helpText}</p>
      ) : null}
      {question.type === "textarea" ? (
        <textarea
          rows={4}
          maxLength={2000}
          className={cn(fieldClass, "mt-2 resize-y")}
          {...common}
        />
      ) : question.type === "select" ? (
        <GlassSelect className="mt-2" {...common} defaultValue={defaultValue ?? ""}>
          <option value="" disabled>
            Select one
          </option>
          {(question.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </GlassSelect>
      ) : (
        <input
          type={question.type === "url" ? "url" : question.type === "number" ? "number" : "text"}
          placeholder={question.type === "url" ? "https://" : undefined}
          maxLength={2000}
          className={cn(fieldClass, "mt-2")}
          {...common}
        />
      )}
      {error ? <p className={errorClass}>{error}</p> : null}
    </div>
  );
}
