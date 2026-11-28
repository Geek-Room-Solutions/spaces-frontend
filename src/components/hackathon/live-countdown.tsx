"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

const UNITS = [
  { key: "d", label: "days", ms: 86_400_000 },
  { key: "h", label: "hrs", ms: 3_600_000 },
  { key: "m", label: "min", ms: 60_000 },
  { key: "s", label: "sec", ms: 1_000 },
] as const;

function split(ms: number) {
  let rest = Math.max(0, ms);
  return UNITS.map((u) => {
    const value = Math.floor(rest / u.ms);
    rest -= value * u.ms;
    return { ...u, value };
  });
}

/**
 * Ticking days / hours / minutes / seconds until `to`. The page around it is cached, so the
 * time is only read in the browser: the server (and first paint) shows placeholders, which
 * keeps hydration stable. Stops ticking at zero and then shows `doneLabel`.
 */
export function LiveCountdown({
  to,
  label,
  doneLabel = "Time's up",
  size = "lg",
  className,
}: {
  /** ISO timestamp. */
  to: string;
  /** What the time counts down to, e.g. "Applications close in". */
  label: string;
  doneLabel?: string;
  size?: "sm" | "lg";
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
    return (
      <p className={cn("text-paper text-lg font-semibold tracking-tight", className)}>
        {doneLabel}
      </p>
    );
  }

  const parts = left === null ? null : split(left);
  // Drop seconds when days remain on the compact variant, to stay calm in small spaces.
  const shown =
    size === "sm" && parts && parts[0].value > 0 ? parts.slice(0, 3) : (parts ?? split(0));

  return (
    <div className={className}>
      <p className="text-subtle text-[12.5px] font-medium">{label}</p>
      <ol
        className={cn("mt-2 grid gap-1.5", shown.length === 4 ? "grid-cols-4" : "grid-cols-3")}
        aria-label={
          parts
            ? `${label} ${parts
                .filter((p) => p.key !== "s")
                .map((p) => `${p.value} ${p.label}`)
                .join(" ")}`
            : label
        }
      >
        {shown.map((p) => (
          <li
            key={p.key}
            aria-hidden="true"
            className={cn(
              "bg-ink-3/70 flex flex-col items-center rounded-2xl",
              size === "lg" ? "py-3" : "py-2",
            )}
          >
            <span
              className={cn(
                "text-paper leading-none font-semibold tracking-[-0.04em] tabular-nums",
                size === "lg" ? "text-[1.75rem]" : "text-xl",
              )}
            >
              {parts ? String(p.value).padStart(2, "0") : "--"}
            </span>
            <span className="text-subtle mt-1 text-[11px] font-medium">{p.label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
