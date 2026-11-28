"use client";

import { ArrowDownUp, Filter, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { GlassSelect } from "@/components/ui/glass-select";
import { cn } from "@/lib/utils";

import { Select } from "./ui";

export type FilterOption = { value: string; label: string };

export type FilterField = {
  name: string;
  value?: string;
  /** Label of the empty choice, e.g. "All phases". */
  any: string;
  options: FilterOption[];
};

export type FilterSection = { label: string; fields: FilterField[] };

/**
 * "Filters" button with a panel of optional sections. Only ticked sections apply: an
 * unticked section's selects have no name, so the GET form leaves them out of the URL.
 * The panel stays mounted (just hidden) so pressing Enter in search keeps the filters.
 */
export function FilterMenu({
  title,
  sections,
  active,
}: {
  title: string;
  sections: FilterSection[];
  active: number;
}) {
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(() =>
    sections.map((s) => s.fields.some((f) => !!f.value)),
  );
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = (i: number, on: boolean) =>
    setEnabled((prev) => prev.map((v, j) => (j === i ? on : v)));

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={cn(
          "border-line-strong text-paper hover:border-paper/40 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition-colors",
          active > 0 && "border-orange/60",
        )}
      >
        <Filter className="size-3.5" /> Filters
        {active > 0 ? (
          <span className="bg-orange text-ink grid size-4 place-items-center rounded-full font-mono text-[10px]">
            {active}
          </span>
        ) : null}
      </button>

      <div
        hidden={!open}
        role="dialog"
        aria-label={title}
        className="border-line bg-ink-2 absolute top-full right-0 z-30 mt-2 w-[min(320px,calc(100vw-2rem))] rounded-xl border shadow-2xl shadow-black/40"
      >
        <p className="border-line text-paper border-b px-4 py-3 text-sm font-semibold">{title}</p>
        <div className="max-h-[60vh] space-y-4 overflow-y-auto px-4 py-4">
          {sections.map((section, i) => (
            <fieldset key={section.label} className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={enabled[i]}
                  onChange={(e) => toggle(i, e.target.checked)}
                  className="accent-orange size-4"
                />
                <span className="text-paper text-sm">{section.label}</span>
              </label>
              {section.fields.map((field) => (
                <Select
                  key={field.name}
                  name={enabled[i] ? field.name : undefined}
                  defaultValue={field.value ?? ""}
                  aria-label={`${section.label}: ${field.any}`}
                  // Picking a value is a clear sign the section should apply.
                  onChange={(e) => e.target.value && toggle(i, true)}
                  className={cn("py-2 text-sm", !enabled[i] && "opacity-50")}
                >
                  <option value="">{field.any}</option>
                  {field.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Select>
              ))}
            </fieldset>
          ))}
        </div>
        <div className="border-line flex items-center justify-between gap-2 border-t px-4 py-3">
          <button
            type="button"
            onClick={() => setEnabled(sections.map(() => false))}
            className="text-subtle hover:text-paper inline-flex items-center gap-1 text-xs"
          >
            <X className="size-3" /> Clear all
          </button>
          <button
            type="submit"
            className="bg-paper text-ink rounded-lg px-4 py-2 text-xs font-medium"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}

/** Sort picker that applies as soon as it changes. */
export function SortSelect({
  value,
  options,
}: {
  value: string;
  options: readonly FilterOption[];
}) {
  return (
    <div className="border-line-strong text-paper hover:border-paper/40 relative inline-flex items-center gap-2 rounded-full border py-2 pr-3 pl-4 text-xs font-medium">
      <ArrowDownUp className="size-3.5" />
      <GlassSelect
        variant="plain"
        name="sort"
        aria-label="Sort"
        defaultValue={value}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </GlassSelect>
    </div>
  );
}
