import Link from "next/link";

import { cn } from "@/lib/utils";

/** Segmented tabs with counts; each tab is a link so filters stay in the URL. */
export function StatusTabs({
  tabs,
  current,
  label,
}: {
  tabs: { value: string; label: string; count: number; href: string }[];
  current: string;
  label: string;
}) {
  return (
    <nav
      aria-label={label}
      className="border-line bg-ink-2 flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-2xl border p-1.5"
    >
      {tabs.map((t) => {
        const active = current === t.value;
        return (
          <Link
            key={t.value}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors",
              active ? "bg-paper text-ink" : "text-muted hover:bg-ink-3 hover:text-paper",
            )}
          >
            {t.label}
            <span
              className={cn(
                "rounded-full px-1.5 font-mono text-[11px] tabular-nums",
                active ? "bg-ink/10 text-ink" : "bg-ink-3 text-subtle",
              )}
            >
              {t.count}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
