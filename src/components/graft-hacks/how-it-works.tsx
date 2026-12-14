"use client";

import { useEffect, useRef, useState } from "react";

import { graftSteps } from "@/content/graft-hacks";
import { cn } from "@/lib/utils";

const STEP_MS = 5200;

/**
 * Graftcode's three steps beside a terminal that plays each one. The steps advance on their
 * own while the section is on screen (a progress bar shows the time left); choosing a step
 * stops the autoplay so a reader can stay on it.
 */
export function HowItWorks() {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const [onScreen, setOnScreen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), {
      threshold: 0.35,
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || !onScreen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setStep((s) => (s + 1) % graftSteps.length), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [auto, onScreen, step]);

  const current = graftSteps[step];

  return (
    <div
      ref={box}
      className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
    >
      <ol className="space-y-2.5" role="tablist" aria-label="How Graftcode works">
        {graftSteps.map((s, i) => {
          const on = i === step;
          return (
            <li key={s.title}>
              <button
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="graft-terminal"
                onClick={() => {
                  setAuto(false);
                  setStep(i);
                }}
                className={cn(
                  "relative w-full overflow-hidden rounded-[22px] border p-5 text-left transition-colors duration-300 sm:p-6",
                  on
                    ? "border-white/15 bg-white/[0.06]"
                    : "border-transparent bg-white/[0.02] hover:bg-white/[0.04]",
                )}
              >
                <span className="flex items-start gap-4">
                  <span
                    className={cn(
                      "graft-mono grid size-9 shrink-0 place-items-center rounded-xl text-[13px] transition-colors",
                      on ? "graft-gradient-bg text-white" : "text-subtle bg-white/5",
                    )}
                  >
                    0{i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="text-paper block text-lg font-medium tracking-[-0.02em]">
                      {s.title}
                    </span>
                    <span
                      className={cn(
                        "text-muted grid text-[15px] leading-relaxed transition-[grid-template-rows,opacity,margin] duration-500",
                        on ? "mt-1.5 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                      )}
                    >
                      <span className="overflow-hidden">{s.body}</span>
                    </span>
                  </span>
                </span>
                {on && auto && onScreen ? (
                  <span
                    key={step}
                    aria-hidden="true"
                    className="graft-gradient-bg absolute bottom-0 left-0 h-0.5 w-full origin-left animate-[graft-progress_var(--d)_linear_forwards]"
                    style={{ ["--d" as string]: `${STEP_MS}ms` }}
                  />
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>

      <div
        id="graft-terminal"
        role="tabpanel"
        className="relative overflow-hidden rounded-[26px] border border-white/10 bg-[#070607] shadow-[0_40px_80px_-40px_rgb(227_11_90/0.45)]"
      >
        <div className="flex items-center gap-2 border-b border-white/[0.07] px-4 py-3">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="graft-mono text-subtle ml-3 text-[11.5px]">{current.file}</span>
          <span className="graft-mono ml-auto text-[11px] text-white/30">
            step {step + 1}/{graftSteps.length}
          </span>
        </div>
        <pre
          key={step}
          className="graft-mono min-h-[240px] p-5 text-[12px] leading-7 break-words whitespace-pre-wrap sm:p-7 sm:text-[14px]"
        >
          {current.lines.map((line, i) => (
            <span key={i} className="graft-line block" style={{ ["--graft-i" as string]: i }}>
              {line.kind === "cmd" ? (
                <>
                  <span className="text-[#00ffb2]">❯ </span>
                  <span className="text-white">{line.text}</span>
                </>
              ) : line.kind === "ok" ? (
                <span className="graft-gradient-text">{line.text}</span>
              ) : line.kind === "code" ? (
                <CodeLine text={line.text} />
              ) : (
                <span className="text-white/55">{line.text}</span>
              )}
              {"\n"}
            </span>
          ))}
          <span
            className="graft-line inline-block h-4 w-2 translate-y-0.5 animate-[graft-blink_1s_steps(1)_infinite] bg-white/70"
            style={{ ["--graft-i" as string]: current.lines.length }}
          />
        </pre>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -bottom-24 size-72 rounded-full bg-[radial-gradient(closest-side,rgb(203_44_234/0.35),transparent)]"
        />
      </div>
    </div>
  );
}

/** Light syntax colouring for the few lines of TypeScript the page shows. */
export function CodeLine({ text }: { text: string }) {
  const parts = text.split(
    /("[^"]*"|\b(?:import|from|const|await|export|async|function|return)\b|\/\/.*$)/,
  );
  return (
    <>
      {parts.map((p, i) =>
        !p ? null : p.startsWith("//") ? (
          <span key={i} className="text-white/35">
            {p}
          </span>
        ) : p.startsWith('"') ? (
          <span key={i} className="text-[#00ffb2]">
            {p}
          </span>
        ) : /^(import|from|const|await|export|async|function|return)$/.test(p) ? (
          <span key={i} className="text-[#ff4f93]">
            {p}
          </span>
        ) : (
          <span key={i} className="text-white/85">
            {p}
          </span>
        ),
      )}
    </>
  );
}
