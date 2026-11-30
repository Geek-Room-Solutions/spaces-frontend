"use client";

import { Pencil, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A console list item: what's shown, plus an inline edit form toggled in place.
 * `controls` holds move/remove buttons rendered on the server.
 */
export function ItemRow({
  children,
  edit,
  controls,
  className,
  as: Tag = "li",
}: {
  children: ReactNode;
  edit?: ReactNode;
  controls?: ReactNode;
  className?: string;
  /** "div" when a sortable list already provides the list item. */
  as?: "li" | "div";
}) {
  const [editing, setEditing] = useState(false);
  return (
    <Tag
      className={cn(
        "border-line bg-ink-2 hover:border-line-strong rounded-2xl border transition-colors",
        className,
      )}
    >
      <div className="flex items-start gap-4 p-5 sm:p-6">
        <div className="min-w-0 flex-1">{children}</div>
        <div className="flex shrink-0 items-center gap-1.5">
          {edit ? (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-expanded={editing}
              aria-label={editing ? "Close editor" : "Edit"}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[13px] font-medium transition-colors",
                editing
                  ? "border-orange/40 bg-orange-soft text-paper"
                  : "border-line text-muted hover:border-line-strong hover:bg-ink-3 hover:text-paper",
              )}
            >
              {editing ? <X className="size-4" /> : <Pencil className="size-3.5" />}
              {editing ? "Close" : "Edit"}
            </button>
          ) : null}
          {controls}
        </div>
      </div>
      {edit && editing ? (
        <div className="border-line bg-ink-3/20 rounded-b-2xl border-t p-5 sm:p-6">{edit}</div>
      ) : null}
    </Tag>
  );
}
