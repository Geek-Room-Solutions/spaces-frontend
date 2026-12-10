"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

const UNITS = [
  { key: "d", label: "Days", ms: 86_400_000 },
  { key: "h", label: "Hrs", ms: 3_600_000 },
  { key: "m", label: "Min", ms: 60_000 },
  { key: "s", label: "Sec", ms: 1_000 },
] as const;

function split(ms: number) {
  let rest = Math.max(0, ms);
  return UNITS.map((u) => {
    const value = Math.floor(rest / u.ms);
    rest -= value * u.ms;
    return { ...u, value };
  });
}

/** One digit tile; re-keys on change so the flip plays. */
function Flap({ digit }: { digit: string }) {
  return (
    <span className="bh-flap relative grid h-11 w-7 place-items-center overflow-hidden rounded-md sm:h-16 sm:w-12">
      <span
        key={digit}
        className="bh-flap-in bh-display text-[1.9rem] leading-none text-[#ffd400] sm:text-[2.8rem]"
      >
        {digit}
      </span>
    </span>
  );
}

/**
 * A railway split-flap board counting down to `to`. Time is only read in the browser, so the
 * server (and first paint) shows dashes and hydration stays stable.
 */
export function FlapCountdown({
  to,
  label,
  doneLabel,
  className,
}: {
  to: string;
  label: string;
  doneLabel: string;
  className?: string;
}) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    if (!Number.isFinite(target) || Date.now() >= target) return;
    const timer = window.setInterval(() => {
      tick();
      if (Date.now() >= target) window.clearInterval(timer);
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [target]);

  const left = now === null ? null : target - now;
  if (left !== null && left <= 0) {
    return <p className={cn("bh-display text-4xl text-[#ffd400]", className)}>{doneLabel}</p>;
  }
  const parts = left === null ? null : split(left);

  return (
    <div className={className}>
      <p className="bh-mono text-[11px] text-[#ff2e93]">{label}</p>
      <ol
        className="mt-3 flex flex-wrap gap-2 sm:gap-4"
        aria-label={
          parts
            ? `${label} ${parts
                .filter((p) => p.key !== "s")
                .map((p) => `${p.value} ${p.label}`)
                .join(" ")}`
            : label
        }
      >
        {(parts ?? split(0)).map((p) => {
          const text = parts ? String(p.value).padStart(2, "0") : "--";
          return (
            <li key={p.key} aria-hidden="true" className="flex flex-col items-center">
              <span className="flex gap-1">
                {text.split("").map((d, i) => (
                  <Flap key={i} digit={d} />
                ))}
              </span>
              <span className="bh-mono mt-2 text-[10px] text-white/50">{p.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
