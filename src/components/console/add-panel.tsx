"use client";

import { Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

/**
 * Collapsible "add" panel used instead of modals for create forms. `open` only sets the
 * initial state, so the panel (and its success message) stays put after the list refreshes.
 */
export function AddPanel({
  label,
  children,
  open,
}: {
  label: string;
  children: ReactNode;
  open?: boolean;
}) {
  const [isOpen, setOpen] = useState(!!open);
  return (
    <details
      className="group border-line-strong bg-ink-2/60 hover:border-orange/40 open:border-line open:bg-ink-2 rounded-2xl border border-dashed transition-colors open:border-solid"
      open={isOpen}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="text-paper flex cursor-pointer list-none items-center gap-3 rounded-2xl px-5 py-4 text-[15px] font-semibold transition-colors group-open:rounded-b-none [&::-webkit-details-marker]:hidden">
        <span className="bg-orange grid size-8 place-items-center rounded-xl text-white">
          <Plus className="size-4 transition-transform group-open:rotate-45" />
        </span>
        {label}
        <span className="text-subtle ml-auto text-xs font-normal group-open:hidden">
          Click to open
        </span>
      </summary>
      <div className="border-line border-t p-5 sm:p-6">{children}</div>
    </details>
  );
}
