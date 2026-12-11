"use client";

import { Activity, CheckCircle2, FileCheck2, Mic, Trophy, UserPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import "../motion/motion.css";

const FEED = [
  { Icon: UserPlus, text: "New team registered · IIT Delhi", tone: "text-teal" },
  { Icon: UserPlus, text: "4 builders joined from Bengaluru", tone: "text-teal" },
  { Icon: CheckCircle2, text: "250 teams shortlisted", tone: "text-orange" },
  { Icon: Mic, text: "Mentor session: your API, live", tone: "text-[#a78bfa]" },
  { Icon: FileCheck2, text: "Submission received · VoiceOps", tone: "text-teal" },
  { Icon: Trophy, text: "15 teams on stage for the finale", tone: "text-orange" },
];

/** Climbs to `to`, then keeps ticking slowly so it reads as live. */
function useLive(to: number, ms: number, tickEvery: number, active: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(to);
      return;
    }
    let raf = 0;
    let timer = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(step);
      else timer = window.setInterval(() => setN((v) => v + 1), tickEvery);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(timer);
    };
  }, [to, ms, tickEvery, active]);
  return n;
}

/**
 * The For Companies hero visual: a live event console for "your" hackathon. Registrations and
 * teams climb (at Code Cubicle 6.0's real scale) and keep ticking, a sparkline draws, and a feed
 * of what's happening slides in. Starts when it scrolls into view; still for reduced motion.
 */
export function LaunchConsole() {
  const box = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [feed, setFeed] = useState(0);
  const regs = useLive(3700, 3200, 1400, active);
  const teams = useLive(1631, 3200, 3100, active);
  const colleges = useLive(180, 3200, 9000, active);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setActive(true), {
      threshold: 0.3,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setFeed((f) => f + 1), 1900);
    return () => window.clearInterval(t);
  }, [active]);

  const visible = [0, 1, 2].map((k) => FEED[(feed + k) % FEED.length]);

  return (
    <div ref={box} className="dark relative">
      <div
        aria-hidden="true"
        className="absolute -inset-8 -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(255_90_31/0.28),transparent)]"
      />
      <div className="bg-ink text-paper overflow-hidden rounded-[28px] border border-white/10 shadow-[0_50px_100px_-40px_rgb(255_90_31/0.45)]">
        <div className="flex items-center gap-2 border-b border-white/[0.07] px-4 py-3">
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="text-subtle ml-3 truncate font-mono text-[11px]">
            spaces · Your Company × Geek Room · Hackathon 2027
          </span>
          <span className="text-teal ml-auto flex items-center gap-1.5 font-mono text-[10px]">
            <Activity className="size-3" /> LIVE
          </span>
        </div>

        <div className="grid grid-cols-3 gap-px bg-white/[0.06]">
          {[
            { label: "Registrations", value: regs },
            { label: "Teams", value: teams },
            { label: "Colleges", value: colleges },
          ].map((s) => (
            <div key={s.label} className="bg-ink p-4 sm:p-5">
              <p className="text-subtle text-[11.5px]">{s.label}</p>
              <p className="mt-1 text-[1.65rem] leading-none font-semibold tracking-[-0.04em] tabular-nums sm:text-[2rem]">
                {s.value.toLocaleString("en-IN")}
              </p>
            </div>
          ))}
        </div>

        <div className="px-4 pt-4 sm:px-5">
          <p className="text-subtle text-[11px]">Registrations, last 21 days</p>
          <svg viewBox="0 0 300 70" preserveAspectRatio="none" className="mt-2 h-[70px] w-full">
            <defs>
              <linearGradient id="lc-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ff5a1f" stopOpacity="0.35" />
                <stop offset="1" stopColor="#ff5a1f" stopOpacity="0" />
              </linearGradient>
            </defs>
            {active ? (
              <>
                <path
                  d="M0 66 C30 64 50 60 75 55 S120 48 150 38 S205 22 235 16 S280 6 300 4 L300 70 L0 70 Z"
                  fill="url(#lc-area)"
                  className="mo-fade"
                  style={{ ["--d" as string]: "1.2s" }}
                />
                <path
                  d="M0 66 C30 64 50 60 75 55 S120 48 150 38 S205 22 235 16 S280 6 300 4"
                  fill="none"
                  stroke="#ff5a1f"
                  strokeWidth="2.5"
                  pathLength={100}
                  className="mo-draw"
                  style={{ ["--dur" as string]: "2.6s" }}
                />
              </>
            ) : null}
          </svg>
        </div>

        <ul
          className="relative h-[156px] space-y-2 overflow-hidden px-4 pt-3 pb-4 sm:px-5"
          aria-live="off"
        >
          {visible.map((f, k) => (
            <li
              key={`${feed}-${k}`}
              className={cn(
                "mo-toast flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5 text-[13px]",
                k === 0 && "border-white/15 bg-white/[0.06]",
              )}
              style={{ animationDelay: `${k * 70}ms`, opacity: 1 - k * 0.22 }}
            >
              <f.Icon className={cn("size-4 shrink-0", f.tone)} />
              <span className="truncate">{f.text}</span>
              <span className="text-subtle ml-auto shrink-0 font-mono text-[10px]">now</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
