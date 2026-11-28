"use client";

import { Check } from "lucide-react";
import type { KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

export type Choice<T extends string> = { value: T; label: string; hint?: string };

/**
 * Single-choice cards. Nothing is picked until the organizer chooses; choosing another card
 * switches, and choosing the picked card again clears it. The value posts as a hidden input.
 */
export function ChoiceCards<T extends string>({
  name,
  label,
  choices,
  value,
  onChange,
  columns = 3,
  required,
}: {
  name: string;
  label: string;
  choices: readonly Choice<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  columns?: 2 | 3;
  required?: boolean;
}) {
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const step =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? 1
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? -1
          : 0;
    if (!step) return;
    e.preventDefault();
    const next = (i + step + choices.length) % choices.length;
    const buttons = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button");
    buttons?.[next]?.focus();
  };

  return (
    <fieldset>
      <legend className="text-paper text-sm font-medium">
        {label} {required ? <span className="text-orange">*</span> : null}
      </legend>
      <div
        role="radiogroup"
        aria-label={label}
        aria-required={required || undefined}
        className={cn(
          "mt-2 grid gap-3",
          columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2",
        )}
      >
        {choices.map((c, i) => {
          const on = value === c.value;
          return (
            <button
              key={c.value}
              type="button"
              role="radio"
              aria-checked={on}
              // Roving focus: the picked card (or the first) is the tab stop.
              tabIndex={on || (!value && i === 0) ? 0 : -1}
              onClick={() => onChange(on ? null : c.value)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn(
                "focus-visible:ring-orange/30 relative rounded-xl border p-4 text-left transition-colors outline-none focus-visible:ring-4",
                on ? "border-orange bg-orange-soft" : "border-line-strong hover:border-paper/40",
              )}
            >
              {on ? (
                <span className="bg-orange text-ink absolute top-3 right-3 grid size-5 place-items-center rounded-full">
                  <Check className="size-3" strokeWidth={3} />
                </span>
              ) : null}
              <span className="text-paper block pr-6 text-sm font-semibold">{c.label}</span>
              {c.hint ? <span className="text-subtle mt-0.5 block text-xs">{c.hint}</span> : null}
            </button>
          );
        })}
      </div>
      <input type="hidden" name={name} value={value ?? ""} />
      {value ? (
        <p className="text-subtle mt-2 text-xs">Click the selected option again to clear it.</p>
      ) : null}
    </fieldset>
  );
}
