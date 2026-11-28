import Link from "next/link";

import { cn } from "@/lib/utils";

/** Underlined tabs with counts; each tab is a link so filters stay in the URL. */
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
    <nav aria-label={label} className="border-line flex gap-6 overflow-x-auto border-b">
      {tabs.map((t) => (
        <Link
          key={t.value}
          href={t.href}
          aria-current={current === t.value ? "page" : undefined}
          className={cn(
            "-mb-px shrink-0 border-b-2 pb-3 text-sm transition-colors",
            current === t.value
              ? "border-orange text-paper"
              : "text-subtle hover:text-paper border-transparent",
          )}
        >
          {t.label} <span className="text-subtle font-mono text-[11px]">{t.count}</span>
        </Link>
      ))}
    </nav>
  );
}
