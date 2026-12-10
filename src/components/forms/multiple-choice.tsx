"use client";

import { useState } from "react";

import { CHOICE_SEPARATOR, splitChoices } from "@/lib/registration-logic";

import { choiceClass } from "./field-class";

/** Checkboxes posted as one hidden value; when required, the browser asks for at least one. */
export function MultipleChoice({
  name,
  options,
  required,
  defaultValue,
  onAnswer,
}: {
  name: string;
  options: string[];
  required: boolean;
  defaultValue?: string;
  onAnswer?: (value: string) => void;
}) {
  const [picked, setPicked] = useState(() =>
    splitChoices(defaultValue).filter((v) => options.includes(v)),
  );
  // In the question's order, as the API stores it.
  const value = options.filter((o) => picked.includes(o)).join(CHOICE_SEPARATOR);
  return (
    <>
      <input type="hidden" name={name} value={value} />
      <p className="text-subtle mt-0.5 text-[13px]">Pick all that apply.</p>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <label key={o} className={choiceClass}>
            <input
              type="checkbox"
              checked={picked.includes(o)}
              required={required && picked.length === 0}
              onChange={(e) => {
                const on = e.currentTarget.checked;
                const next = on ? [...picked, o] : picked.filter((v) => v !== o);
                setPicked(next);
                onAnswer?.(options.filter((x) => next.includes(x)).join(CHOICE_SEPARATOR));
              }}
              className="accent-orange mt-1 size-4 shrink-0"
            />
            <span className="min-w-0 break-words">{o}</span>
          </label>
        ))}
      </div>
    </>
  );
}
