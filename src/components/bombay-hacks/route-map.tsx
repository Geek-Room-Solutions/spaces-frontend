import type { CSSProperties } from "react";

import { RichText } from "@/components/shared/rich-text";
import { dayOf, monthOf, toDate, toEndDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { ProgramStage } from "@/types/program";

const time = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

/** "4 Feb" for multi-day stages, "4 Feb · 9:00 am" for stages within one day. */
function when(s: ProgramStage) {
  const sameDay = s.start.slice(0, 10) === s.end.slice(0, 10);
  const d = `${dayOf(s.start)} ${monthOf(s.start)}`;
  if (!sameDay) return `${d} → ${dayOf(s.end)} ${monthOf(s.end)}`;
  return `${d} · ${time.format(toDate(s.start)).replace(/\s?(am|pm)/i, (m) => m.toUpperCase())}`;
}

/**
 * The schedule as a Mumbai local route: each stage is a station with a yellow station board,
 * the line fills up to where the event is, and a train sits at the current (or next) stop.
 * Horizontal on desktop, vertical on phones.
 */
export function RouteMap({ stages, now = new Date() }: { stages: ProgramStage[]; now?: Date }) {
  const state = stages.map((s) =>
    now > toEndDate(s.end) ? "done" : now >= toDate(s.start) ? "live" : "next",
  );
  let at = state.findIndex((s) => s === "live");
  if (at < 0) at = state.findIndex((s) => s === "next");
  if (at < 0) at = stages.length - 1;
  const n = stages.length;
  const progress = n < 2 ? 0 : at / (n - 1);

  return (
    <div className="relative">
      {/* Desktop line + train. */}
      <div
        aria-hidden="true"
        className="absolute top-[22px] right-[var(--bh-edge)] left-[var(--bh-edge)] hidden h-[6px] bg-[#2a2a2a] lg:block"
        style={{ ["--bh-edge" as string]: `calc(100% / ${2 * Math.max(1, n)})` } as CSSProperties}
      >
        <div
          className="bh-rail-fill absolute inset-0 bg-[repeating-linear-gradient(90deg,#ffd400_0_18px,#0e0e0e_18px_24px)]"
          style={{ ["--bh-progress" as string]: progress } as CSSProperties}
        />
        <div
          className="bh-train absolute -top-[46px] -translate-x-1/2"
          style={{ left: `${progress * 100}%` }}
        >
          <svg viewBox="0 0 72 34" className="h-[34px] w-[72px] drop-shadow-[0_4px_0_#ff2e93]">
            <rect x="2" y="2" width="68" height="26" rx="6" fill="#ffd400" />
            <rect x="2" y="16" width="68" height="4" fill="#ff2e93" />
            {[8, 22, 36, 50].map((x) => (
              <rect key={x} x={x} y="6" width="10" height="8" rx="1.5" fill="#0e0e0e" />
            ))}
            <circle cx="16" cy="31" r="3" fill="#ffd400" />
            <circle cx="56" cy="31" r="3" fill="#ffd400" />
          </svg>
        </div>
      </div>

      {/* Phones: vertical line. */}
      <div
        aria-hidden="true"
        className="absolute top-3 bottom-3 left-[13px] w-[5px] bg-[#2a2a2a] lg:hidden"
      >
        <div
          className="absolute inset-x-0 top-0 bg-[repeating-linear-gradient(180deg,#ffd400_0_14px,#0e0e0e_14px_20px)]"
          style={{ height: `${progress * 100}%` }}
        />
      </div>

      <ol
        className="relative grid grid-cols-1 gap-8 lg:[grid-template-columns:var(--bh-cols)] lg:gap-4"
        style={{ ["--bh-cols" as string]: `repeat(${n}, minmax(0, 1fr))` } as CSSProperties}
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
                  "relative z-10 mt-0.5 grid size-[31px] shrink-0 place-items-center rounded-full border-[3px] lg:mt-2",
                  st === "done" && "border-[#ffd400] bg-[#ffd400]",
                  st === "live" && "bh-stop-live border-[#ff2e93] bg-[#0e0e0e]",
                  st === "next" && "border-[#ffd400] bg-[#0e0e0e]",
                )}
              >
                <span
                  className={cn(
                    "size-2 rounded-full",
                    st === "done"
                      ? "bg-[#0e0e0e]"
                      : st === "live"
                        ? "bg-[#ff2e93]"
                        : "bg-[#ffd400]",
                  )}
                />
              </span>
              <div className="min-w-0 lg:mt-12 lg:w-full lg:px-1">
                {/* Station board: yellow with black lettering, like Mumbai's platforms. */}
                <div className="inline-block border-2 border-[#0e0e0e] bg-[#ffd400] px-3 py-1.5 text-[#0e0e0e] shadow-[3px_3px_0_#ff2e93]">
                  <p className="bh-display text-[1.35rem] leading-none">{s.title}</p>
                </div>
                <p className="bh-mono mt-3 text-[10.5px] text-[#ff2e93]">
                  {when(s)}
                  {st === "live" ? (
                    <span className="ml-2 bg-[#ff2e93] px-1.5 py-0.5 text-white">Now</span>
                  ) : null}
                </p>
                {s.description ? (
                  <p className="text-muted mt-2 text-sm leading-relaxed">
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
