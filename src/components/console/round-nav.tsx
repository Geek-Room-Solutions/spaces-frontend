import { ChevronRight, Users } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

const item = (active: boolean) =>
  cn(
    "flex shrink-0 items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm transition-colors",
    active
      ? "border-orange/40 bg-orange-soft text-paper font-medium"
      : "border-line bg-ink-2 text-muted hover:text-paper hover:border-line-strong hover:bg-ink-3/60",
  );

const countClass = (active: boolean) =>
  cn(
    "rounded-full px-2 py-px font-mono text-[11px] tabular-nums",
    active ? "bg-ink-4 text-paper" : "bg-ink-3 text-subtle",
  );

/**
 * All participants, then each submission round in order, as one horizontal stage strip. A
 * round lists the approved builders who cleared every earlier round, so selecting a team
 * moves it one stage along.
 */
export function RoundNav({
  rounds,
  current,
  allCount,
  href,
}: {
  rounds: { id: string; title: string; count: number; elimination: boolean }[];
  current?: string;
  allCount: number;
  href: (round?: string) => string;
}) {
  return (
    <nav aria-label="Rounds">
      <ol className="-mx-1 flex [scrollbar-width:none] items-center gap-1.5 overflow-x-auto px-1 pb-1">
        <li>
          <Link
            href={href()}
            aria-current={!current ? "page" : undefined}
            className={item(!current)}
          >
            <Users className={cn("size-4", !current ? "text-orange" : "text-subtle")} />
            All participants
            <span className={countClass(!current)}>{allCount}</span>
          </Link>
        </li>
        {rounds.map((r, i) => {
          const active = current === r.id;
          return (
            <li key={r.id} className="flex shrink-0 items-center gap-1.5">
              <ChevronRight className="text-subtle size-4" aria-hidden="true" />
              <Link
                href={href(r.id)}
                aria-current={active ? "page" : undefined}
                className={item(active)}
              >
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full font-mono text-[10px]",
                    active ? "bg-orange text-white" : "bg-ink-4 text-muted",
                  )}
                >
                  {i + 1}
                </span>
                <span className="max-w-[16rem] truncate">{r.title}</span>
                <span className={countClass(active)}>{r.count}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      {rounds.length > 1 ? (
        <p className="text-subtle mt-2 text-xs">
          Teams selected in a round show up in the next one.
        </p>
      ) : null}
    </nav>
  );
}
