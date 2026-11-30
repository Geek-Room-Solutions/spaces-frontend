import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** A headline number with an icon, for the dashboard and analytics header rows. */
export function MetricTile({
  icon,
  label,
  value,
  hint,
  className,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "border-line bg-ink-2 flex items-center gap-4 rounded-2xl border px-5 py-4",
        className,
      )}
    >
      <span className="bg-orange-soft text-orange grid size-11 shrink-0 place-items-center rounded-xl [&_svg]:size-5">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-subtle text-[11px] font-semibold tracking-[0.08em] uppercase">{label}</p>
        <p className="text-paper text-2xl leading-tight font-semibold tracking-[-0.03em] tabular-nums">
          {value}
        </p>
        {hint ? <p className="text-subtle truncate text-xs">{hint}</p> : null}
      </div>
    </div>
  );
}
