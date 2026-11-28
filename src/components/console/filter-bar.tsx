import { Search } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { fieldClass } from "@/components/forms/question-field";
import { cn } from "@/lib/utils";

/** GET form for list filters; keeps state in the URL so views are shareable. */
export function FilterBar({
  action,
  q,
  children,
  placeholder = "Search",
  resetHref,
}: {
  action: string;
  q?: string;
  children?: ReactNode;
  placeholder?: string;
  resetHref: string;
}) {
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <label className="relative min-w-[220px] flex-1">
        <span className="sr-only">Search</span>
        <Search className="text-subtle pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <input
          name="q"
          defaultValue={q}
          placeholder={placeholder}
          className={cn(fieldClass, "py-2 pl-9")}
        />
      </label>
      {children}
      <button type="submit" className="bg-paper text-ink rounded-lg px-4 py-2 text-xs font-medium">
        Apply
      </button>
      <Link href={resetHref} className="text-subtle hover:text-paper px-2 text-xs">
        Reset
      </Link>
    </form>
  );
}

export function Pagination({
  page,
  total,
  pageSize,
  href,
}: {
  page: number;
  total: number;
  pageSize: number;
  href: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="text-subtle flex items-center justify-between gap-4 text-xs">
      <span>
        Showing {total ? (page - 1) * pageSize + 1 : 0}–{Math.min(total, page * pageSize)} of{" "}
        {total}
      </span>
      <span className="flex items-center gap-2">
        {page > 1 ? (
          <Link
            href={href(page - 1)}
            className="border-line-strong hover:text-paper rounded-lg border px-3 py-1"
          >
            Previous
          </Link>
        ) : null}
        <span>
          Page {page} / {pages}
        </span>
        {page < pages ? (
          <Link
            href={href(page + 1)}
            className="border-line-strong hover:text-paper rounded-lg border px-3 py-1"
          >
            Next
          </Link>
        ) : null}
      </span>
    </div>
  );
}
