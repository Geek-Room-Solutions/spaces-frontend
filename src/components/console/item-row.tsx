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
    <Tag className={cn("border-line bg-ink-2 rounded-xl border", className)}>
      <div className="flex items-start gap-3 p-5">
        <div className="min-w-0 flex-1">{children}</div>
        <div className="flex shrink-0 items-center gap-1">
          {edit ? (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-expanded={editing}
              aria-label={editing ? "Close editor" : "Edit"}
              className="text-subtle hover:text-paper grid size-8 place-items-center rounded-full transition-colors"
            >
              {editing ? <X className="size-4" /> : <Pencil className="size-3.5" />}
            </button>
          ) : null}
          {controls}
        </div>
      </div>
      {edit && editing ? <div className="border-line border-t p-5">{edit}</div> : null}
    </Tag>
  );
}
