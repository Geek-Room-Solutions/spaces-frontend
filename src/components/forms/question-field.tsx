import { GlassSelect } from "@/components/ui/glass-select";
import type { QuestionCondition, QuestionType } from "@/lib/registration-logic";
import { cn } from "@/lib/utils";

import { choiceClass, fieldClass } from "./field-class";
import { MultipleChoice } from "./multiple-choice";

export { choiceClass, fieldClass };

export type QuestionView = {
  id: string;
  label: string;
  helpText?: string | null;
  type: QuestionType;
  required: boolean;
  options?: string[] | null;
  /** Ask only for some answers to an earlier question (or some roles); null = always. */
  showIf?: QuestionCondition | null;
};

export const labelClass = "text-paper text-[13px] font-medium tracking-tight";

export const errorClass = "mt-1.5 text-[13px] text-red-600 dark:text-red-400";

/**
 * Renders an organizer-defined question; the answer is posted as `${prefix}${id}`. A multiple
 * choice answer is posted as one value, its picked options joined by CHOICE_SEPARATOR.
 */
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
  /** Called with the new answer as the builder types or picks (for dependent questions). */
  onAnswer?: (value: string) => void;
}) {
  const name = `${prefix}${question.id}`;
  const options = question.options ?? [];
  const sites = question.type === "url" ? options : [];
  const choice = question.type === "radio" || question.type === "multiselect";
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
  const title = (
    <>
      {question.label}
      {question.required ? <span className="text-orange"> *</span> : null}
    </>
  );
  const hint = question.helpText ? (
    <p className="text-subtle mt-0.5 text-[13px]">{question.helpText}</p>
  ) : null;

  if (choice)
    return (
      <fieldset aria-invalid={error ? true : undefined}>
        <legend className={labelClass}>{title}</legend>
        {hint}
        {question.type === "radio" ? (
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {options.map((o) => (
              <label key={o} className={choiceClass}>
                <input
                  type="radio"
                  name={name}
                  value={o}
                  required={question.required}
                  defaultChecked={defaultValue === o}
                  onChange={() => onAnswer?.(o)}
                  className="accent-orange mt-1 size-4 shrink-0"
                />
                <span className="min-w-0 break-words">{o}</span>
              </label>
            ))}
          </div>
        ) : (
          <MultipleChoice
            name={name}
            options={options}
            required={question.required}
            defaultValue={defaultValue}
            onAnswer={onAnswer}
          />
        )}
        {error ? <p className={errorClass}>{error}</p> : null}
      </fieldset>
    );

  return (
    <div>
      <label htmlFor={name} className={labelClass}>
        {title}
      </label>
      {hint}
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
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </GlassSelect>
      ) : (
        <input
          type={question.type === "url" ? "url" : question.type === "number" ? "number" : "text"}
          placeholder={
            question.type === "url"
              ? sites.length
                ? `https://${sites[0]}/…`
                : "https://"
              : undefined
          }
          // A link question's options are its allowed sites; the API checks the same rule.
          pattern={
            sites.length
              ? `https://([a-z0-9\\-]+\\.)*(${sites.map(escapeRe).join("|")})(/.*)?`
              : undefined
          }
          title={
            sites.length ? `A link on ${sites.join(" or ")}, starting with https://` : undefined
          }
          maxLength={2000}
          className={cn(fieldClass, "mt-2")}
          {...common}
        />
      )}
      {error ? <p className={errorClass}>{error}</p> : null}
    </div>
  );
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
