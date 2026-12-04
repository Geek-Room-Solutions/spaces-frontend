import { errorClass, fieldClass, labelClass } from "@/components/forms/question-field";
import { GlassSelect } from "@/components/ui/glass-select";
import { FORM_LIMITS, answerKey, type FormField } from "@/lib/forms";
import { cn } from "@/lib/utils";

/** Up to this many options show as radio cards; more use a searchable dropdown. */
const MAX_RADIO_CARDS = 6;

const choiceClass =
  "border-line-strong bg-ink-2 hover:border-paper/25 has-[:checked]:border-orange has-[:checked]:bg-orange-soft text-paper flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 text-[15px] transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-orange/15";

type Props = {
  field: Pick<FormField, "id" | "label" | "helpText" | "type" | "required" | "options">;
  /** Message from the last submit, shown under the question. */
  error?: string;
  /** Preview only: shows the question without making it part of a real form. */
  preview?: boolean;
  allowClear?: boolean;
  /** Prefills a saved answer or restores it after a failed submit. */
  defaultValue?: string | string[];
};

/**
 * One question of an event's entry form, named `f_<fieldId>` like the API expects. Used by
 * the public form and the console builder's live preview, so organizers see exactly what
 * builders will.
 */
export function FormFieldInput({
  field,
  error,
  preview = false,
  allowClear = false,
  defaultValue,
}: Props) {
  const name = answerKey(field.id);
  const id = preview ? `preview-${field.id}` : name;
  const describedBy = [field.helpText ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");
  const common = {
    id,
    name: preview ? undefined : name,
    required: !preview && field.required,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
  };
  const single = typeof defaultValue === "string" ? defaultValue : undefined;
  const canClear = allowClear && !field.required;
  const many = Array.isArray(defaultValue) ? defaultValue : single ? [single] : [];

  const heading =
    field.type === "checkbox" ? null : (
      <>
        {field.type === "single_choice" || field.type === "multi_choice" ? (
          <legend className={labelClass}>
            {field.label}
            {field.required ? <span className="text-orange"> *</span> : null}
          </legend>
        ) : (
          <label htmlFor={id} className={labelClass}>
            {field.label}
            {field.required ? <span className="text-orange"> *</span> : null}
          </label>
        )}
        {field.helpText ? (
          <p id={`${id}-hint`} className="text-subtle mt-0.5 text-[13px] leading-relaxed">
            {field.helpText}
          </p>
        ) : null}
      </>
    );

  let control: React.ReactNode;
  switch (field.type) {
    case "long_text":
      control = (
        <textarea
          rows={5}
          maxLength={FORM_LIMITS.longText}
          defaultValue={single}
          className={cn(fieldClass, "mt-2 resize-y")}
          {...common}
        />
      );
      break;
    case "single_choice":
      control =
        field.options.length > MAX_RADIO_CARDS ? (
          <GlassSelect
            className="mt-2"
            {...common}
            aria-label={field.label}
            defaultValue={single && field.options.includes(single) ? single : ""}
          >
            <option value="" disabled={!canClear}>
              {canClear ? "No answer" : "Choose one"}
            </option>
            {field.options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </GlassSelect>
        ) : (
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(canClear ? [...field.options, ""] : field.options).map((o, i) => (
              <label key={o} className={choiceClass}>
                <input
                  type="radio"
                  name={common.name}
                  value={o}
                  required={common.required}
                  defaultChecked={o ? single === o : !single || !field.options.includes(single)}
                  aria-describedby={i === 0 ? common["aria-describedby"] : undefined}
                  className="accent-orange mt-1 size-4 shrink-0"
                />
                <span className="min-w-0 break-words">{o || "No answer"}</span>
              </label>
            ))}
          </div>
        );
      break;
    case "multi_choice":
      control = (
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {field.options.map((o, i) => (
            <label key={o} className={choiceClass}>
              <input
                type="checkbox"
                name={common.name}
                value={o}
                defaultChecked={many.includes(o)}
                aria-describedby={i === 0 ? common["aria-describedby"] : undefined}
                className="accent-orange mt-1 size-4 shrink-0"
              />
              <span className="min-w-0 break-words">{o}</span>
            </label>
          ))}
        </div>
      );
      break;
    case "checkbox":
      control = (
        <label
          htmlFor={id}
          className="bg-ink-3/50 text-paper flex cursor-pointer items-start gap-3 rounded-2xl p-4 text-[15px] leading-relaxed"
        >
          <input
            type="checkbox"
            value="on"
            defaultChecked={single === "on"}
            className="accent-orange mt-1 size-[18px] shrink-0 cursor-pointer"
            {...common}
          />
          <span className="min-w-0">
            {field.label}
            {field.required ? <span className="text-orange"> *</span> : null}
            {field.helpText ? (
              <span id={`${id}-hint`} className="text-subtle mt-0.5 block text-[13px]">
                {field.helpText}
              </span>
            ) : null}
          </span>
        </label>
      );
      break;
    default: {
      const input = {
        short_text: { type: "text", maxLength: FORM_LIMITS.shortText },
        email: {
          type: "email",
          maxLength: 254,
          autoComplete: "email",
          placeholder: "you@example.com",
        },
        phone: { type: "tel", maxLength: 24, autoComplete: "tel", placeholder: "+91 98765 43210" },
        url: { type: "url", maxLength: 2000, placeholder: "https://" },
        number: { type: "number", step: "any", inputMode: "decimal" as const },
        date: { type: "date" },
      }[field.type];
      control = (
        <input defaultValue={single} className={cn(fieldClass, "mt-2")} {...input} {...common} />
      );
    }
  }

  const body = (
    <>
      {heading}
      {control}
      {error ? (
        <p id={`${id}-error`} className={errorClass} role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
  return field.type === "single_choice" || field.type === "multi_choice" ? (
    <fieldset className="min-w-0">{body}</fieldset>
  ) : (
    <div>{body}</div>
  );
}
