"use client";

import { FileText, Megaphone, Radio, Rocket, Scale, Trophy, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { funnel, pipeline } from "@/content/companies";
import { cn } from "@/lib/utils";

import { CountUp } from "../motion/count-up";
import "../motion/motion.css";

const ICONS = [FileText, Rocket, Megaphone, Users, Radio, Scale, Trophy];
const STEP_MS = 2600;

/**
 * How a program runs, start to end: seven steps on a week ruler, advancing on their own while
 * on screen (click to pick one), and below them a real funnel from Code Cubicle 5.0.
 */
export function Pipeline() {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const [onScreen, setOnScreen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), {
      threshold: 0.35,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || !onScreen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setStep((s) => (s + 1) % pipeline.length), STEP_MS);
    return () => window.clearTimeout(t);
  }, [auto, onScreen, step]);

  const n = pipeline.length;
  const current = pipeline[step];
  const max = Math.log10(funnel.steps[0].value);

  return (
    <div ref={box}>
      {/* Track */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="bg-line-strong absolute top-[22px] right-[7%] left-[7%] h-[3px] rounded-full"
        >
          <div
            className="bg-orange h-full rounded-full transition-[width] duration-700 ease-[var(--ease-out-expo)]"
            style={{ width: `${(step / (n - 1)) * 100}%` }}
          />
        </div>
        <ol className="relative grid grid-cols-7 gap-1">
          {pipeline.map((p, i) => {
            const Icon = ICONS[i];
            const state = i < step ? "done" : i === step ? "live" : "next";
            return (
              <li key={p.key} className="flex flex-col items-center text-center">
                <button
                  type="button"
                  onClick={() => {
                    setAuto(false);
                    setStep(i);
                  }}
                  aria-current={state === "live" ? "step" : undefined}
                  aria-label={p.title}
                  className={cn(
                    "relative grid size-11 place-items-center rounded-full border-2 transition-all duration-500",
                    state === "done" && "bg-orange border-orange text-white",
                    state === "live" &&
                      "bg-ink-2 border-orange text-orange scale-110 shadow-[0_0_0_6px_var(--gr-orange-soft)]",
                    state === "next" && "bg-ink-2 border-line-strong text-subtle",
                  )}
                >
                  <Icon className="size-[18px]" />
                </button>
                <p
                  className={cn(
                    "mt-2 text-[12.5px] font-semibold sm:text-sm",
                    state === "next" ? "text-subtle" : "text-paper",
                  )}
                >
                  {p.title}
                </p>
                <p className="text-subtle hidden font-mono text-[10.5px] sm:block">{p.week}</p>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Current step */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div
          key={current.key}
          className="surface mo-pop flex items-center gap-4 rounded-[22px] p-5"
        >
          <span className="bg-orange-soft text-orange grid size-12 shrink-0 place-items-center rounded-2xl font-mono text-sm">
            0{step + 1}
          </span>
          <div>
            <p className="text-paper text-lg font-semibold tracking-tight">
              {current.title}{" "}
              <span className="text-subtle font-mono text-[12px] font-normal">
                · {current.week}
              </span>
            </p>
            <p className="text-muted mt-0.5 text-[15px]">{current.line}</p>
          </div>
        </div>

        {/* Funnel */}
        <div className="surface rounded-[22px] p-5">
          <p className="text-subtle text-[12px] font-medium">{funnel.event}</p>
          <div className="mt-3 space-y-2.5">
            {funnel.steps.map((s, i) => (
              <div
                key={s.label}
                className="grid grid-cols-[110px_1fr] items-center gap-3 sm:grid-cols-[140px_1fr]"
              >
                <span className="text-muted text-[13px]">{s.label}</span>
                <div className="bg-ink-3 relative h-7 overflow-hidden rounded-lg">
                  {onScreen ? (
                    <div
                      className="mo-bar bg-orange absolute inset-y-0 left-0 rounded-lg"
                      style={{
                        ["--w" as string]: `${Math.max(8, (Math.log10(s.value) / max) * 100)}%`,
                        ["--d" as string]: `${i * 0.25}s`,
                        opacity: 1 - i * 0.22,
                      }}
                    />
                  ) : null}
                  <span className="text-paper absolute inset-y-0 right-3 flex items-center text-[13px] font-semibold tabular-nums">
                    <CountUp value={s.value} />
                  </span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-subtle mt-2 text-[11px]">Bar lengths on a log scale</p>
        </div>
      </div>
    </div>
  );
}
