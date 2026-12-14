import type { CSSProperties } from "react";

import { RichText } from "@/components/shared/rich-text";
import { dayOf, monthOf, toDate, toEndDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { ProgramStage } from "@/types/program";

/**
 * The schedule as a rail: horizontal on desktop, vertical on phones. The rail fills up to the
 * stage that is live (or the next one), done stages turn solid and the live one pulses.
 */
export function GraftTimeline({
  stages,
  now = new Date(),
}: {
  stages: ProgramStage[];
  now?: Date;
}) {
  const state = stages.map((s) =>
    now > toEndDate(s.end) ? "done" : now >= toDate(s.start) ? "live" : "next",
  );
  let reached = -1;
  state.forEach((s, i) => {
    if (s !== "next") reached = i;
  });
  const progress = stages.length < 2 ? 0 : Math.max(0, reached) / (stages.length - 1);

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="absolute top-2 bottom-2 left-[15px] w-px bg-white/10 lg:top-[15px] lg:right-[var(--graft-edge)] lg:bottom-auto lg:left-[var(--graft-edge)] lg:h-px lg:w-auto"
        style={
          {
            ["--graft-edge" as string]: `calc(100% / ${2 * Math.max(1, stages.length)})`,
          } as CSSProperties
        }
      >
        <div
          className="graft-rail-fill graft-gradient-bg absolute inset-0 shadow-[0_0_14px_rgb(227_11_90/0.8)]"
          style={{ ["--graft-progress" as string]: progress } as CSSProperties}
        />
      </div>

      <ol
        className="relative grid grid-cols-1 gap-8 lg:[grid-template-columns:var(--graft-cols)] lg:gap-4"
        style={
          {
            ["--graft-cols" as string]: `repeat(${stages.length}, minmax(0, 1fr))`,
          } as CSSProperties
        }
      >
        {stages.map((s, i) => {
          const st = state[i];
          return (
            <li
              key={s.id ?? `${i}-${s.title}`}
              className="relative flex gap-5 lg:flex-col lg:items-center lg:gap-0 lg:text-center"
            >
              <span
                className={cn(
                  "relative z-10 grid size-[31px] shrink-0 place-items-center rounded-full border",
                  st === "done" && "graft-gradient-bg border-transparent",
                  st === "live" && "border-[#00ffb2] bg-[#0b090a]",
                  st === "next" && "border-white/15 bg-[#141113]",
                )}
              >
                {st === "live" ? (
                  <span className="graft-pulse size-2.5 rounded-full bg-[#00ffb2]" />
                ) : (
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      st === "done" ? "bg-white" : "bg-white/30",
                    )}
                  />
                )}
              </span>
              <div className="min-w-0 lg:mt-5 lg:px-2">
                <p className="graft-mono text-[11px] text-white/45 uppercase">
                  {dayOf(s.start)} {monthOf(s.start)}
                  {s.start.slice(0, 10) !== s.end.slice(0, 10) ? (
                    <span className="text-white/30">
                      {" "}
                      → {dayOf(s.end)} {monthOf(s.end)}
                    </span>
                  ) : null}
                </p>
                <p className="text-paper mt-1.5 text-lg font-medium tracking-[-0.02em]">
                  {s.title}
                  {st === "live" ? (
                    <span className="graft-mono ml-2 rounded-full bg-[#00ffb2]/12 px-2 py-0.5 align-middle text-[10px] text-[#00ffb2] uppercase">
                      Live
                    </span>
                  ) : null}
                </p>
                {s.description ? (
                  <p className="text-muted mt-1.5 text-sm leading-relaxed">
                    <RichText text={s.description} />
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
