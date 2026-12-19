import { Inbox, Info } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";

import { fieldClass } from "@/components/forms/question-field";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { CheckedInput } from "./checked-input";
import { SectionGroup, SectionIcon } from "./section-mark";
import { GlassSelect, type GlassSelectProps } from "@/components/ui/glass-select";
import { cn } from "@/lib/utils";

/** Page title row for console screens. */
export function ConsoleHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pb-2">
      <div className="flex min-w-0 items-start gap-4">
        <SectionIcon />
        <div className="min-w-0">
          <SectionGroup />
          <h1 className="text-paper mt-1 text-[26px] leading-tight font-semibold tracking-[-0.03em] sm:text-[30px]">
            {title}
          </h1>
          {description ? (
            <p className="text-muted mt-1.5 max-w-3xl text-[15px] leading-relaxed">{description}</p>
          ) : null}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "border-line bg-ink-2 rounded-2xl border shadow-[0_1px_0_0_rgb(255_255_255/0.03)_inset] print:break-inside-avoid print:shadow-none",
        className,
      )}
    >
      {title ? (
        <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-paper text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
            {description ? <p className="text-subtle mt-0.5 text-[13px]">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

/**
 * A field label with its explanation behind an (i): hover or focus shows it as a tooltip, so
 * fields side by side keep their inputs on one line whether or not they have a hint.
 */
export function FieldLabel({
  label,
  hint,
  htmlFor,
  required,
}: {
  label: string;
  hint?: ReactNode;
  htmlFor?: string;
  required?: boolean;
}) {
  const tipId = useId();
  return (
    <div className="group/tip relative flex items-center gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-paper text-sm font-medium"
        aria-describedby={hint ? tipId : undefined}
      >
        {label}
        {required ? <span className="text-orange"> *</span> : null}
      </label>
      {hint ? (
        <>
          <span
            tabIndex={0}
            aria-label={`About ${label}`}
            aria-describedby={tipId}
            className="text-subtle hover:text-paper focus-visible:text-paper focus-visible:ring-orange/60 grid size-4 cursor-help place-items-center rounded-full outline-none focus-visible:ring-2"
          >
            <Info className="size-3.5" aria-hidden="true" />
          </span>
          <span
            id={tipId}
            role="tooltip"
            className="border-line-strong bg-ink-2 text-muted pointer-events-none invisible absolute bottom-full left-0 z-30 mb-2 w-max max-w-[min(18rem,100%)] translate-y-1 rounded-xl border px-3 py-2 text-xs leading-relaxed opacity-0 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)] transition-[opacity,transform] duration-150 group-focus-within/tip:visible group-focus-within/tip:translate-y-0 group-focus-within/tip:opacity-100 group-hover/tip:visible group-hover/tip:translate-y-0 group-hover/tip:opacity-100"
          >
            {hint}
          </span>
        </>
      ) : null}
    </div>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  required,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  htmlFor?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <FieldLabel label={label} hint={hint} htmlFor={htmlFor} required={required} />
      <div className="mt-2">{children}</div>
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  // Dates and times use the platform picker instead of the browser's.
  if (props.type === "datetime-local") {
    const { id, name, value, defaultValue, onChange, min, max, required, disabled } = props;
    return (
      <DateTimePicker
        id={id}
        name={name}
        value={value === undefined ? undefined : String(value)}
        defaultValue={defaultValue === undefined ? undefined : String(defaultValue)}
        onChange={onChange}
        min={min === undefined ? undefined : String(min)}
        max={max === undefined ? undefined : String(max)}
        required={required}
        disabled={disabled}
        className={className}
        aria-label={props["aria-label"]}
        aria-invalid={props["aria-invalid"] === true || props["aria-invalid"] === "true"}
      />
    );
  }
  // Links and emails check themselves as they're typed.
  if (props.type === "url" || props.type === "email")
    return <CheckedInput className={className} {...props} />;
  return <input className={cn(fieldClass, "py-2.5", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(fieldClass, "resize-y py-2.5", className)} {...props} />;
}

/** The platform dropdown (glass panel) with the console field look. */
export function Select(props: GlassSelectProps) {
  return <GlassSelect {...props} />;
}

export const fileInputClass =
  "border-line-strong bg-ink text-muted hover:border-orange/50 block w-full cursor-pointer rounded-xl border border-dashed p-3 text-sm transition-colors file:bg-paper file:text-ink file:mr-4 file:cursor-pointer file:rounded-lg file:border-0 file:px-4 file:py-2 file:text-[13px] file:font-medium";

export function Checkbox({
  label,
  hint,
  ...props
}: ComponentProps<"input"> & { label: string; hint?: string }) {
  return (
    <label className="border-line hover:border-line-strong hover:bg-ink-3/40 has-[:checked]:border-orange/40 has-[:checked]:bg-orange-soft flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
      <input
        type="checkbox"
        className="accent-orange mt-0.5 size-[18px] shrink-0 cursor-pointer"
        {...props}
      />
      <span>
        <span className="text-paper block text-sm font-medium">{label}</span>
        {hint ? <span className="text-subtle mt-0.5 block text-xs">{hint}</span> : null}
      </span>
    </label>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="border-line bg-ink-2 rounded-2xl border px-5 py-4">
      <p className="text-subtle flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] uppercase">
        {icon ? <span className="text-orange [&_svg]:size-3.5">{icon}</span> : null}
        {label}
      </p>
      <p className="text-paper mt-2 text-[28px] leading-none font-semibold tracking-[-0.03em] tabular-nums">
        {value}
      </p>
      {hint ? <p className="text-subtle mt-2 text-xs">{hint}</p> : null}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-line-strong bg-ink-2/40 rounded-2xl border border-dashed px-6 py-16 text-center">
      <span className="bg-ink-3 text-subtle mx-auto mb-4 grid size-12 place-items-center rounded-2xl">
        <Inbox className="size-6" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <p className="text-paper text-base font-semibold">{title}</p>
      {children ? (
        <div className="text-muted mx-auto mt-2 max-w-md text-sm leading-relaxed">{children}</div>
      ) : null}
    </div>
  );
}

/** Minimal styled table; callers render <thead>/<tbody>. */
export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("border-line bg-ink-2 overflow-x-auto rounded-2xl border", className)}>
      <table className="[&_tbody_tr]:border-line [&_tbody_tr:hover]:bg-ink-3/45 w-full min-w-[760px] text-left text-sm [&_tbody_tr]:border-t [&_tbody_tr]:transition-colors [&_td]:px-5 [&_td]:py-4 [&_th]:px-5 [&_th]:py-3.5">
        {children}
      </table>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        "bg-ink-3/40 text-subtle text-[11px] font-semibold tracking-[0.08em] whitespace-nowrap uppercase",
        className,
      )}
    >
      {children}
    </th>
  );
}

export { AddPanel } from "./add-panel";
