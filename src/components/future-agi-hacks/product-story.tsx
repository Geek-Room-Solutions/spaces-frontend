"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { cn } from "@/lib/utils";

const STEPS = [
  {
    key: "SIM",
    title: "Simulate",
    line: "Thousands of tricky conversations, before any real user.",
  },
  { key: "EVAL", title: "Evaluate", line: "Every answer scored, every hallucination pinpointed." },
  { key: "GUARD", title: "Guard", line: "Bad outputs blocked in milliseconds, live." },
  { key: "OBS", title: "Observe", line: "Every step of every run, traced." },
  { key: "OPT", title: "Optimize", line: "Learn from production. Ship a better agent." },
] as const;

const v = (name: string, value: string | number) => ({ [name]: value }) as CSSProperties;

/**
 * "How your agent gets better": a sticky, scroll-driven walkthrough of Future AGI. Scrolling
 * picks the step; each step's product window plays its own animation (and replays when you
 * come back to it). Click a step to jump to it.
 */
export function ProductStory() {
  const outer = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [within, setWithin] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = outer.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const p = Math.min(0.9999, Math.max(0, -r.top / span));
      const s = Math.floor(p * STEPS.length);
      setStep(s);
      setWithin(p * STEPS.length - s);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const jump = (i: number) => {
    const el = outer.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + ((i + 0.15) / STEPS.length) * span, behavior: "smooth" });
  };

  return (
    <section
      id="how"
      ref={outer}
      aria-label="How Future AGI makes your agent better"
      style={{ height: `${STEPS.length * 75 + 100}svh` }}
      className="relative"
    >
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden pt-20">
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 items-center gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-12 lg:px-8">
          {/* Steps. */}
          <div>
            <p className="lp-mono flex items-center gap-2 text-[11.5px] tracking-[0.14em] text-[#71717a] uppercase">
              <span className="text-[#a78bfa]">{"// How it works"}</span>
            </p>
            <h2 className="mt-3 text-[clamp(1.8rem,3.4vw,2.7rem)] leading-[1.05] font-semibold tracking-[-0.04em] text-white">
              Your agent, <span className="lp-gradient-text">getting better.</span>
            </h2>
            <ol className="mt-6 hidden space-y-1 lg:block">
              {STEPS.map((s, i) => (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => jump(i)}
                    className={cn(
                      "relative flex w-full items-start gap-4 overflow-hidden rounded-2xl px-4 py-3 text-left transition-colors duration-300",
                      i === step ? "bg-white/[0.05]" : "hover:bg-white/[0.025]",
                    )}
                  >
                    <span
                      className={cn(
                        "lp-mono mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg text-[11px] transition-colors duration-300",
                        i === step
                          ? "lp-violet-bg text-white"
                          : i < step
                            ? "bg-[#22c55e]/15 text-[#22c55e]"
                            : "bg-white/5 text-[#71717a]",
                      )}
                    >
                      {i < step ? "✓" : `0${i + 1}`}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={cn(
                          "block text-[17px] font-semibold tracking-tight",
                          i === step ? "text-white" : "text-[#a1a1aa]",
                        )}
                      >
                        {s.title}
                      </span>
                      <span
                        className={cn(
                          "grid text-[14px] leading-snug text-[#a1a1aa] transition-[grid-template-rows,opacity] duration-500",
                          i === step
                            ? "mt-1 grid-rows-[1fr] opacity-100"
                            : "grid-rows-[0fr] opacity-0",
                        )}
                      >
                        <span className="overflow-hidden">{s.line}</span>
                      </span>
                    </span>
                    {i === step ? (
                      <span
                        aria-hidden="true"
                        className="lp-violet-bg absolute bottom-0 left-0 h-0.5 origin-left"
                        style={{ width: `${Math.round(within * 100)}%` }}
                      />
                    ) : null}
                  </button>
                </li>
              ))}
            </ol>
            {/* Phones: current step only, with dots. */}
            <div className="mt-4 lg:hidden">
              <div className="flex gap-1.5">
                {STEPS.map((s, i) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => jump(i)}
                    aria-label={s.title}
                    className={cn(
                      "h-1.5 flex-1 rounded-full transition-colors",
                      i <= step ? "bg-[#8b5cf6]" : "bg-white/10",
                    )}
                  />
                ))}
              </div>
              <p key={step} className="lp-enter mt-3 text-lg font-semibold text-white">
                <span className="lp-mono mr-2 text-[12px] text-[#a78bfa]">0{step + 1}</span>
                {STEPS[step].title}
                <span className="mt-1 block text-[14px] font-normal text-[#a1a1aa]">
                  {STEPS[step].line}
                </span>
              </p>
            </div>
          </div>

          {/* Product window. */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(139_92_246/0.28),transparent)]"
            />
            <div className="overflow-hidden rounded-[22px] border border-[#27272a] bg-[#0b0b0d] shadow-[0_50px_100px_-40px_rgb(139_92_246/0.55)]">
              <div className="flex items-center gap-2 border-b border-[#1f1f23] px-4 py-3">
                <span className="size-2.5 rounded-full bg-[#3f3f46]" />
                <span className="size-2.5 rounded-full bg-[#3f3f46]" />
                <span className="size-2.5 rounded-full bg-[#3f3f46]" />
                <span className="lp-mono ml-3 truncate text-[11px] text-[#71717a]">
                  app.futureagi.com / support-bot /{" "}
                  <span className="text-[#c4b5fd]">{STEPS[step].title.toLowerCase()}</span>
                </span>
                <span className="lp-mono ml-auto flex items-center gap-1.5 text-[10px] text-[#22c55e]">
                  <span className="lp-blip size-1.5 rounded-full bg-[#22c55e]" /> LIVE
                </span>
              </div>
              <div key={step} className="relative h-[360px] sm:h-[400px]">
                {step === 0 ? <SimulateScene /> : null}
                {step === 1 ? <EvaluateScene /> : null}
                {step === 2 ? <GuardScene /> : null}
                {step === 3 ? <ObserveScene /> : null}
                {step === 4 ? <OptimizeScene /> : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------ */

/** A number that counts from 0 to `to` over `ms` once mounted. */
function Counter({
  to,
  ms = 2200,
  delay = 0,
  suffix = "",
}: {
  to: number;
  ms?: number;
  delay?: number;
  suffix?: string;
}) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now() + delay;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      setN(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, delay]);
  return (
    <span className="tabular-nums">
      {n.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

const FAILS = new Set([5, 13, 22, 30, 41, 46]);

function SimulateScene() {
  const personas = [
    "Angry customer",
    "Hindi · noisy line",
    "Interrupts mid-sentence",
    "Asks for a refund on day 45",
  ];
  return (
    <div className="flex h-full flex-col p-5 sm:p-6">
      <div className="flex flex-wrap gap-1.5">
        {personas.map((p, i) => (
          <span
            key={p}
            className="lp-pop rounded-full border border-[#3f3f46] bg-white/[0.03] px-2.5 py-1 text-[11.5px] text-[#d4d4d8]"
            style={v("--d", `${i * 0.12}s`)}
          >
            {p}
          </span>
        ))}
      </div>
      <div className="mt-5 grid flex-1 grid-cols-8 gap-1.5 sm:gap-2">
        {Array.from({ length: 48 }, (_, i) => (
          <span
            key={i}
            className={cn("lp-cell rounded-md", FAILS.has(i) ? "lp-cell-fail" : "lp-cell-pass")}
            style={v("--d", `${0.3 + i * 0.045}s`)}
          />
        ))}
      </div>
      <div className="mt-5 flex items-end justify-between">
        <div>
          <p className="lp-mono text-[10.5px] tracking-[0.12em] text-[#71717a]">SCENARIOS RUN</p>
          <p className="text-[2rem] leading-none font-semibold tracking-[-0.04em] text-white">
            <Counter to={2400} ms={2600} delay={300} />
          </p>
        </div>
        <p
          className="lp-pop lp-mono rounded-full bg-[#22c55e]/12 px-3 py-1 text-[12px] text-[#22c55e]"
          style={v("--d", "2.7s")}
        >
          94% passed
        </p>
      </div>
    </div>
  );
}

/** The agent's answer, word by word, with the two hallucinations flagged once it's written. */
function Words({ start }: { start: number }) {
  const parts: { text: string; flag?: string }[] = [
    { text: "Sure! We offer a full refund within" },
    { text: "90 days", flag: "2.3s" },
    { text: "," },
    { text: "no questions asked", flag: "2.7s" },
    { text: "." },
  ];
  let i = 0;
  return (
    <>
      {parts.map((part, k) => {
        const words = part.text.split(" ");
        const spans = words.map((w, j) => (
          <span key={`${k}-${j}`} className="lp-word" style={v("--d", `${start + i++ * 0.09}s`)}>
            {w}
            {j < words.length - 1 ? " " : ""}
          </span>
        ));
        const glue = part.text === "," || part.text === "." ? "" : " ";
        return (
          <span key={k}>
            {k > 0 && glue ? " " : ""}
            {part.flag ? (
              <mark className="lp-flag" style={v("--d", part.flag)}>
                {spans}
              </mark>
            ) : (
              spans
            )}
          </span>
        );
      })}
    </>
  );
}

function EvaluateScene() {
  return (
    <div className="grid h-full grid-cols-1 content-start gap-3 p-4 sm:grid-cols-[1.25fr_1fr] sm:content-stretch sm:gap-4 sm:p-6">
      <div className="space-y-3">
        <div className="lp-pop ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-[#27272a] px-3.5 py-2.5 text-[13.5px] text-[#e4e4e7]">
          It&apos;s been 45 days and it&apos;s broken. Can I get a refund?
        </div>
        <div
          className="lp-pop max-w-[92%] rounded-2xl rounded-bl-md border border-[#3f3f46] bg-[#141416] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[#e4e4e7]"
          style={v("--d", "0.5s")}
        >
          <Words start={0.7} />
        </div>
        <div className="space-y-1.5">
          <p
            className="lp-pop lp-mono w-fit rounded-md bg-[#ef4444]/12 px-2 py-1 text-[11px] text-[#f87171]"
            style={v("--d", "2.5s")}
          >
            ✗ Policy says 30 days, not 90
          </p>
          <p
            className="lp-pop lp-mono w-fit rounded-md bg-[#ef4444]/12 px-2 py-1 text-[11px] text-[#f87171]"
            style={v("--d", "2.9s")}
          >
            ✗ &ldquo;No questions asked&rdquo; isn&apos;t in the policy
          </p>
        </div>
      </div>
      <div className="flex items-center justify-center gap-4 rounded-2xl border border-[#1f1f23] bg-[#0e0e10] p-3 sm:flex-col sm:gap-0 sm:p-4">
        <svg viewBox="0 0 120 70" className="w-[110px] sm:w-full sm:max-w-[200px]">
          <path
            d="M10 62 A50 50 0 0 1 110 62"
            fill="none"
            stroke="#27272a"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M10 62 A50 50 0 0 1 110 62"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="9"
            strokeLinecap="round"
            pathLength={100}
            className="lp-gauge"
            style={{ ...v("--to", 100 - 58), ...v("--d", "3.1s") }}
          />
        </svg>
        <p className="-mt-2 text-[2.2rem] leading-none font-semibold tracking-[-0.05em] text-white">
          <Counter to={58} delay={3100} ms={1200} />
          <span className="text-lg text-[#71717a]">%</span>
        </p>
        <p className="lp-mono mt-1 text-[10px] tracking-[0.14em] text-[#71717a]">OVERALL SCORE</p>
        <div className="mt-4 hidden w-full space-y-2 sm:block">
          {[
            ["Factuality", 52, "#ef4444"],
            ["Grounded", 40, "#ef4444"],
            ["Tone", 92, "#22c55e"],
          ].map(([label, val, color], i) => (
            <div key={label as string}>
              <div className="flex justify-between text-[11.5px] text-[#a1a1aa]">
                <span>{label}</span>
                <span className="lp-mono" style={{ color: color as string }}>
                  {val}%
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="lp-grow h-full rounded-full"
                  style={{
                    background: color as string,
                    ...v("--w", `${val}%`),
                    ...v("--d", `${3.2 + i * 0.15}s`),
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function GuardScene() {
  const packets = [false, true, false, false, true, false, true, false];
  return (
    <div className="flex h-full flex-col p-5 sm:p-6">
      <div className="relative flex-1">
        {/* Track. */}
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-[#3f3f46] via-[#3f3f46] to-[#22c55e]/60" />
        <span className="lp-mono absolute top-[calc(50%-34px)] left-0 text-[10px] tracking-[0.12em] text-[#71717a]">
          AGENT
        </span>
        <span className="lp-mono absolute top-[calc(50%-34px)] right-0 text-[10px] tracking-[0.12em] text-[#71717a]">
          USER
        </span>
        {/* Shield gate. */}
        <div className="absolute top-1/2 left-[56%] -translate-x-1/2 -translate-y-1/2">
          <svg
            viewBox="0 0 60 70"
            className="lp-shield h-[96px] w-[82px] drop-shadow-[0_0_22px_rgb(139_92_246/0.8)]"
          >
            <path
              d="M30 3 L56 13 V34 C56 51 44 62 30 67 C16 62 4 51 4 34 V13 Z"
              fill="#1b1430"
              stroke="#a78bfa"
              strokeWidth="2.5"
            />
            <path
              d="M19 35 L27 43 L42 26"
              fill="none"
              stroke="#c4b5fd"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        {/* Packets. */}
        {packets.map((bad, i) => (
          <span
            key={i}
            className={cn(
              "absolute top-1/2 left-0 size-3.5 -translate-y-1/2 rounded-full",
              bad ? "lp-packet-bad bg-[#ef4444]" : "lp-packet-ok bg-[#22c55e]",
            )}
            style={v("--d", `${i * 0.55}s`)}
          />
        ))}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {[
          ["Hallucination", "9ms"],
          ["PII leak", "8ms"],
          ["Wrong amount", "5ms"],
        ].map(([what, ms], i) => (
          <div
            key={what}
            className="lp-pop rounded-xl border border-[#ef4444]/25 bg-[#ef4444]/[0.06] p-3"
            style={v("--d", `${0.9 + i * 0.6}s`)}
          >
            <p className="lp-mono text-[9.5px] tracking-[0.12em] text-[#f87171]">BLOCKED · {ms}</p>
            <p className="mt-1 text-[13px] text-[#e4e4e7]">{what}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ObserveScene() {
  const spans = [
    ["request", 0, 6, "#71717a"],
    ["retrieve", 6, 22, "#818cf8"],
    ["llm.draft", 22, 64, "#a78bfa"],
    ["evaluate", 64, 78, "#f59e0b"],
    ["guard", 78, 86, "#c084fc"],
    ["respond", 86, 100, "#22c55e"],
  ] as const;
  return (
    <div className="flex h-full flex-col gap-4 p-5 sm:p-6">
      <div className="space-y-2">
        {spans.map(([name, from, to, color], i) => (
          <div key={name} className="grid grid-cols-[84px_1fr] items-center gap-3">
            <span className="lp-mono truncate text-[11px] text-[#a1a1aa]">{name}</span>
            <div className="relative h-5 rounded bg-white/[0.03]">
              <div
                className="lp-span absolute inset-y-0 rounded"
                style={{
                  left: `${from}%`,
                  ...v("--w", `${to - from}%`),
                  background: color,
                  ...v("--d", `${i * 0.32}s`),
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="relative flex-1 rounded-xl border border-[#1f1f23] bg-[#0e0e10] p-3">
        <div className="flex items-center justify-between">
          <p className="lp-mono text-[10px] tracking-[0.12em] text-[#71717a]">
            LATENCY · LAST 60 MIN
          </p>
          <p className="lp-mono text-[11px] text-white">
            p50 <Counter to={428} ms={1600} delay={1800} suffix="ms" />
          </p>
        </div>
        <svg
          viewBox="0 0 300 80"
          preserveAspectRatio="none"
          className="mt-2 h-[calc(100%-22px)] w-full"
        >
          <path
            d="M0 52 L20 48 L40 55 L60 40 L80 46 L100 30 L120 44 L140 38 L160 50 L180 34 L200 42 L220 28 L240 36 L260 24 L280 33 L300 26"
            fill="none"
            stroke="#a78bfa"
            strokeWidth="2"
            pathLength={100}
            className="lp-draw"
            style={v("--d", "1.9s")}
          />
          <circle r="3.5" fill="#c4b5fd" className="lp-ping-dot">
            <animateMotion
              dur="5s"
              repeatCount="indefinite"
              path="M0 52 L20 48 L40 55 L60 40 L80 46 L100 30 L120 44 L140 38 L160 50 L180 34 L200 42 L220 28 L240 36 L260 24 L280 33 L300 26"
            />
          </circle>
        </svg>
      </div>
    </div>
  );
}

function OptimizeScene() {
  return (
    <div className="grid h-full grid-cols-1 gap-4 p-5 sm:grid-cols-[1.5fr_1fr] sm:p-6">
      <div className="relative rounded-xl border border-[#1f1f23] bg-[#0e0e10] p-3">
        <p className="lp-mono text-[10px] tracking-[0.12em] text-[#71717a]">HALLUCINATION RATE</p>
        <svg viewBox="0 0 300 160" className="mt-2 h-[calc(100%-24px)] w-full">
          {[30, 70, 110, 150].map((y) => (
            <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="#1f1f23" />
          ))}
          <path
            d="M0 40 C60 38 120 42 180 39 S260 41 300 40"
            fill="none"
            stroke="#52525b"
            strokeDasharray="4 6"
            strokeWidth="2"
          />
          <path
            d="M0 40 C40 44 70 60 110 78 S190 118 240 124 S280 126 300 127 L300 160 L0 160 Z"
            fill="url(#lp-area)"
            className="lp-fade"
            style={v("--d", "1.6s")}
          />
          <path
            d="M0 40 C40 44 70 60 110 78 S190 118 240 124 S280 126 300 127"
            fill="none"
            stroke="#22c55e"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength={100}
            className="lp-draw"
            style={v("--d", "0.3s")}
          />
          <defs>
            <linearGradient id="lp-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#22c55e" stopOpacity="0.35" />
              <stop offset="1" stopColor="#22c55e" stopOpacity="0" />
            </linearGradient>
          </defs>
          <text
            x="6"
            y="30"
            fill="#a1a1aa"
            fontSize="11"
            fontFamily="var(--font-jetbrains), monospace"
          >
            3.4%
          </text>
          <text
            x="262"
            y="118"
            fill="#22c55e"
            fontSize="11"
            fontFamily="var(--font-jetbrains), monospace"
            className="lp-fade"
            style={v("--d", "1.9s")}
          >
            1.3%
          </text>
        </svg>
      </div>
      <div className="flex flex-col justify-center gap-3">
        <div className="rounded-xl border border-[#1f1f23] bg-[#0e0e10] p-4">
          <p className="lp-mono text-[10px] tracking-[0.12em] text-[#71717a]">AGENT SCORE</p>
          <p className="mt-1 flex items-baseline gap-2 text-white">
            <span className="text-lg text-[#71717a] line-through decoration-[#ef4444]/70">58</span>
            <span className="text-[2.4rem] leading-none font-semibold tracking-[-0.05em]">
              <Counter to={94} delay={600} ms={1800} />
            </span>
            <span
              className="lp-pop lp-mono rounded-full bg-[#22c55e]/12 px-2 py-0.5 text-[11px] text-[#22c55e]"
              style={v("--d", "2.3s")}
            >
              v2 +36
            </span>
          </p>
        </div>
        <div
          className="lp-pop rounded-xl border border-[#22c55e]/25 bg-[#22c55e]/[0.06] p-4"
          style={v("--d", "2.1s")}
        >
          <p className="text-[2rem] leading-none font-semibold tracking-[-0.04em] text-[#22c55e]">
            −62%
          </p>
          <p className="mt-1 text-[13px] text-[#d4d4d8]">fewer hallucinations</p>
        </div>
      </div>
    </div>
  );
}
