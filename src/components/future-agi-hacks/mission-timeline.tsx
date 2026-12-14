import type { CSSProperties } from "react";

import { RichText } from "@/components/shared/rich-text";
import { dayOf, monthOf, toDate, toEndDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { ProgramStage } from "@/types/program";

/**
 * The schedule as a mission timeline: horizontal on desktop, vertical on phones. The rail
 * fills up to the stage that is live (or done), done stages turn violet and the live one
 * carries a green status light.
 */
export function MissionTimeline({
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
        className="absolute top-2 bottom-2 left-[15px] w-px bg-[#27272a] lg:top-[15px] lg:right-[var(--lp-edge)] lg:bottom-auto lg:left-[var(--lp-edge)] lg:h-px lg:w-auto"
        style={
          {
            ["--lp-edge" as string]: `calc(100% / ${2 * Math.max(1, stages.length)})`,
          } as CSSProperties
        }
      >
        <div
          className="lp-rail-fill lp-violet-bg absolute inset-0 shadow-[0_0_14px_rgb(139_92_246/0.8)]"
          style={{ ["--lp-progress" as string]: progress } as CSSProperties}
        />
      </div>

      <ol
        className="relative grid grid-cols-1 gap-8 lg:[grid-template-columns:var(--lp-cols)] lg:gap-4"
        style={
          { ["--lp-cols" as string]: `repeat(${stages.length}, minmax(0, 1fr))` } as CSSProperties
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
                  "relative z-10 grid size-[31px] shrink-0 place-items-center rounded-lg border",
                  st === "done" && "lp-violet-bg border-transparent",
                  st === "live" && "border-[#22c55e] bg-[#0a0a0b]",
                  st === "next" && "border-[#3f3f46] bg-[#111113]",
                )}
              >
                {st === "live" ? (
                  <span className="lp-blip size-2.5 rounded-full bg-[#22c55e]" />
                ) : (
                  <span className="lp-mono text-[10px] text-white/70">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                )}
              </span>
              <div className="min-w-0 lg:mt-5 lg:px-2">
                <p className="lp-mono text-[11px] tracking-[0.06em] text-[#71717a] uppercase">
                  {dayOf(s.start)} {monthOf(s.start)}
                  {s.start.slice(0, 10) !== s.end.slice(0, 10) ? (
                    <span className="text-[#52525b]">
                      {" "}
                      → {dayOf(s.end)} {monthOf(s.end)}
                    </span>
                  ) : null}
                </p>
                <p className="mt-1.5 text-lg font-semibold tracking-[-0.02em] text-white">
                  {s.title}
                  {st === "live" ? (
                    <span className="lp-mono ml-2 rounded-md bg-[#22c55e]/12 px-1.5 py-0.5 align-middle text-[10px] text-[#22c55e]">
                      LIVE
                    </span>
                  ) : null}
                </p>
                {s.description ? (
                  <p className="mt-1.5 text-sm leading-relaxed text-[#a1a1aa]">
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
