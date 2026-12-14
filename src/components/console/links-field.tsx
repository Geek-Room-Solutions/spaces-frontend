"use client";

import { Link2, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Input } from "@/components/console/ui";

export type LinkItem = { label: string; url: string };

const blank = (): LinkItem => ({ label: "", url: "" });

/**
 * Rows of "name + link" (docs, Drive folders, briefs). Posts them as one JSON `links` field;
 * empty rows are dropped by the server.
 */
export function LinksField({
  name = "links",
  defaultValue = [],
  labelPlaceholder = "Problem statement doc",
  max = 6,
  note = "links per track",
}: {
  name?: string;
  defaultValue?: LinkItem[];
  labelPlaceholder?: string;
  max?: number;
  /** "Up to {max} …" */
  note?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<LinkItem[]>(defaultValue.length ? defaultValue : []);

  // A form reset (after adding a track) clears the rows too.
  useEffect(() => {
    const form = root.current?.closest("form");
    const reset = () => setRows(defaultValue.length ? defaultValue : []);
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [defaultValue]);

  const update = (i: number, patch: Partial<LinkItem>) =>
    setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  // Tell the form something changed (its "Saved" state listens for input events).
  const touched = () =>
    root.current?.closest("form")?.dispatchEvent(new Event("input", { bubbles: true }));

  return (
    <div ref={root} className="space-y-2">
      <input
        type="hidden"
        name={name}
        value={JSON.stringify(rows.filter((r) => r.label.trim() || r.url.trim()))}
      />
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          <Link2 className="text-subtle size-4 shrink-0" aria-hidden="true" />
          <Input
            aria-label={`Link ${i + 1} name`}
            value={row.label}
            maxLength={60}
            placeholder={labelPlaceholder}
            onChange={(e) => update(i, { label: e.target.value })}
            className="w-56 shrink-0"
          />
          <Input
            aria-label={`Link ${i + 1} address`}
            type="url"
            value={row.url}
            placeholder="https://docs.google.com/…"
            onChange={(e) => update(i, { url: e.target.value })}
            className="min-w-0 flex-1"
          />
          <button
            type="button"
            aria-label={`Remove link ${i + 1}`}
            onClick={() => {
              setRows((r) => r.filter((_, j) => j !== i));
              touched();
            }}
            className="border-line text-subtle grid size-10 shrink-0 place-items-center rounded-xl border transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
      {rows.length < max ? (
        <button
          type="button"
          onClick={() => setRows((r) => [...r, blank()])}
          className="border-line-strong text-paper hover:bg-ink-3 inline-flex h-9 items-center gap-1.5 rounded-xl border border-dashed px-3 text-[13px] font-medium transition-colors"
        >
          <Plus className="size-3.5" /> Add link
        </button>
      ) : (
        <p className="text-subtle text-xs">
          Up to {max} {note}.
        </p>
      )}
    </div>
  );
}
