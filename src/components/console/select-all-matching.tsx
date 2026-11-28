"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Once every row on the page is ticked, offers to select everyone in the view (all pages).
 * Posts `allMatching=1` plus the view's query, and the server lists them again.
 */
export function SelectAllMatching({
  name = "ids",
  total,
  view,
}: {
  name?: string;
  total: number;
  /** The view's query string (round, tab, filters). */
  view: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [pageAll, setPageAll] = useState(false);
  const [pageCount, setPageCount] = useState(0);
  const [all, setAll] = useState(false);

  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;
    const sync = (event?: Event) => {
      const boxes = [
        ...form.querySelectorAll<HTMLInputElement>(`input[type=checkbox][name="${name}"]`),
      ];
      const every = boxes.length > 0 && boxes.every((b) => b.checked);
      setPageCount(boxes.length);
      setPageAll(every);
      // Unticking anyone drops back to the rows actually ticked.
      if (!every || (event?.target as HTMLInputElement | null)?.name === name) setAll(false);
    };
    // The header checkbox ticks rows in React's handler, which runs after this listener.
    const later = (event: Event) => setTimeout(() => sync(event), 0);
    sync();
    form.addEventListener("change", later);
    return () => form.removeEventListener("change", later);
  }, [name]);

  return (
    <div
      ref={root}
      className={cn(
        "bg-orange/10 text-muted flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-xs",
        (!pageAll || total <= pageCount) && "hidden",
      )}
    >
      {!pageAll || total <= pageCount ? null : all ? (
        <>
          <input type="hidden" name="allMatching" value="1" data-total={total} />
          <input type="hidden" name="view" value={view} />
          <span className="text-paper">All {total} in this view are selected.</span>
          <button type="button" className="text-orange font-semibold" onClick={() => setAll(false)}>
            Only this page
          </button>
        </>
      ) : (
        <>
          <span>All {pageCount} on this page are selected.</span>
          <button type="button" className="text-orange font-semibold" onClick={() => setAll(true)}>
            Select all {total} in this view
          </button>
        </>
      )}
    </div>
  );
}
