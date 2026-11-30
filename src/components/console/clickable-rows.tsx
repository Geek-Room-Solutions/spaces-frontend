"use client";

import { useRouter } from "next/navigation";
import { useRef, type ReactNode } from "react";

/** Clicks on these act on their own, never as a row click. */
const INTERACTIVE = "a, button, input, select, textarea, label, summary, dialog, [role=button]";

/**
 * Makes whole table rows clickable: a click anywhere on a row (outside its own controls)
 * clicks the row's `[data-row-open]` element (e.g. "View profile"), or follows its
 * `data-href`. Wrap the <Table>.
 */
export function ClickableRows({ children }: { children: ReactNode }) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={root}
      className="[&_tbody_tr:has([data-row-open])]:cursor-pointer [&_tbody_tr[data-href]]:cursor-pointer"
      onClick={(e) => {
        const target = e.target as HTMLElement;
        // Text being selected, or a click on a control inside the row: leave it alone.
        if (window.getSelection()?.toString()) return;
        if (target.closest(INTERACTIVE)) return;
        const row = target.closest("tbody tr");
        if (!row || !root.current?.contains(row)) return;
        const open = row.querySelector<HTMLElement>("[data-row-open]");
        if (open) open.click();
        else if (row instanceof HTMLElement && row.dataset.href) router.push(row.dataset.href);
      }}
    >
      {children}
    </div>
  );
}
