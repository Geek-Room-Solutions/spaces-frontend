import { Users } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

const item = (active: boolean) =>
  cn(
    "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors lg:w-full",
    active
      ? "bg-ink-3 text-paper font-medium"
      : "text-muted hover:text-paper hover:bg-ink-2 border-line border lg:border-transparent",
  );

const countClass = (active: boolean) =>
  cn("ml-auto pl-2 font-mono text-[11px]", active ? "text-orange" : "text-subtle");

/**
 * All participants, then each submission round in order. A round lists the approved
 * builders who cleared every earlier round, so selecting a team moves it down the list.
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
    <nav aria-label="Rounds" className="lg:sticky lg:top-24 lg:self-start">
      <ul className="-mx-1 flex [scrollbar-width:none] gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:p-0">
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
        <li
          aria-hidden="true"
          className="text-subtle hidden px-3 pt-5 pb-1 text-xs font-medium lg:block"
        >
          Rounds
        </li>
        {rounds.map((r, i) => {
          const active = current === r.id;
          return (
            <li key={r.id}>
              <Link
                href={href(r.id)}
                aria-current={active ? "page" : undefined}
                className={item(active)}
              >
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full font-mono text-[10px]",
                    active ? "bg-orange text-white" : "bg-ink-3 text-subtle",
                  )}
                >
                  {i + 1}
                </span>
                <span className="max-w-[14rem] truncate lg:max-w-none lg:flex-1">{r.title}</span>
                <span className={countClass(active)}>{r.count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {rounds.length > 1 ? (
        <p className="text-subtle hidden px-3 pt-4 text-[11px] leading-relaxed lg:block">
          Teams selected in a round show up in the next one.
        </p>
      ) : null}
    </nav>
  );
}
