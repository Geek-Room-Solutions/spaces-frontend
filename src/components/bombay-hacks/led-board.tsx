"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * A Mumbai local's platform indicator: amber LED text behind a dot grid, cycling through
 * messages with a slide, plus a live clock in the corner. Server render shows the first message;
 * reduced motion keeps it still.
 */
export function LedBoard({
  messages,
  className,
}: {
  messages: readonly string[];
  className?: string;
}) {
  const [i, setI] = useState(0);
  const [clock, setClock] = useState<string | null>(null);

  useEffect(() => {
    const fmt = () =>
      new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Asia/Kolkata",
      }).format(new Date());
    setClock(fmt());
    const tick = window.setInterval(() => setClock(fmt()), 15_000);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return () => window.clearInterval(tick);
    const cycle = window.setInterval(() => setI((n) => (n + 1) % messages.length), 3200);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(cycle);
    };
  }, [messages.length]);

  return (
    <div className={cn("bh-led relative overflow-hidden rounded-xl", className)} aria-live="off">
      <div className="flex items-center gap-4 px-4 py-3 sm:px-5">
        <span className="bh-mono bh-led-text shrink-0 rounded-md border border-[#ffb020]/40 px-2 py-0.5 text-[11px]">
          PF 1
        </span>
        <div className="relative h-6 min-w-0 flex-1 overflow-hidden">
          <p
            key={i}
            className="bh-mono bh-led-text absolute inset-0 animate-[fade-up_0.5s_var(--ease-out-expo)_both] truncate text-[15px] leading-6 tracking-[0.18em] sm:text-[17px]"
          >
            {messages[i]}
          </p>
        </div>
        <span className="bh-mono bh-led-text shrink-0 text-[13px] tabular-nums">
          {clock ?? "--:--"}
        </span>
      </div>
      <div aria-hidden="true" className="bh-led-dots pointer-events-none absolute inset-0" />
    </div>
  );
}
