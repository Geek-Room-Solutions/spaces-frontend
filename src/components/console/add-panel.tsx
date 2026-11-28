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
      className="group border-line bg-ink-2 rounded-xl border"
      open={isOpen}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="text-paper hover:bg-ink-3/40 flex cursor-pointer list-none items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium transition-colors group-open:rounded-b-none [&::-webkit-details-marker]:hidden">
        <Plus className="text-orange size-4 transition-transform group-open:rotate-45" />
        {label}
      </summary>
      <div className="border-line border-t p-4">{children}</div>
    </details>
  );
}
