"use client";

import { useEffect, useRef, useState } from "react";

import { graftedCode, plumbingCode } from "@/content/graft-hacks";
import { cn } from "@/lib/utils";

import { CodeLine } from "./how-it-works";

/**
 * Before / after: the controller, DTOs and client Graftcode removes, struck out line by line,
 * then the same call as one import. Plays once when it scrolls into view; the toggle lets a
 * reader flip between the two.
 */
export function CodeCompare() {
  const [grafted, setGrafted] = useState(false);
  const [played, setPlayed] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let timer = 0;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        setPlayed(true);
        timer = window.setTimeout(() => setGrafted(true), 2600);
      },
      { threshold: 0.5 },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      ref={box}
      className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#070607]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <div className="graft-mono flex rounded-full bg-white/5 p-1 text-[11.5px] uppercase">
          {[
            { on: false, label: "Without Graftcode" },
            { on: true, label: "With Graftcode" },
          ].map((t) => (
            <button
              key={t.label}
              type="button"
              aria-pressed={grafted === t.on}
              onClick={() => setGrafted(t.on)}
              className={cn(
                "rounded-full px-3 py-1.5 transition-colors duration-300",
                grafted === t.on
                  ? t.on
                    ? "graft-gradient-bg text-white"
                    : "bg-white/12 text-white"
                  : "text-subtle hover:text-paper",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className="graft-mono hidden text-[11.5px] text-white/40 sm:block">
          {grafted ? `${graftedCode.length} lines` : `${plumbingCode.length}+ lines`}
        </span>
      </div>

      <div className="relative min-h-[420px] sm:min-h-[470px]">
        <pre
          aria-hidden={grafted}
          className={cn(
            "graft-mono absolute inset-0 overflow-hidden p-5 text-[11.5px] leading-[1.7] text-white/55 transition-[opacity,filter,transform] duration-700 sm:p-6 sm:text-[12.5px]",
            grafted && "pointer-events-none scale-[0.97] opacity-0 blur-sm",
          )}
        >
          {plumbingCode.map((line, i) => (
            <span key={i} className="block whitespace-pre">
              <span
                className={cn(line && played && "graft-strike")}
                style={{ ["--graft-i" as string]: i }}
              >
                {line || " "}
              </span>
            </span>
          ))}
        </pre>

        <div
          aria-hidden={!grafted}
          className={cn(
            "absolute inset-0 flex flex-col justify-center p-6 transition-[opacity,filter,transform] duration-700 sm:p-10",
            grafted ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0 blur-sm",
          )}
        >
          <pre className="graft-mono text-[12.5px] leading-7 break-words whitespace-pre-wrap sm:text-[15px] sm:leading-8">
            {graftedCode.map((line, i) => (
              <span key={i} className="block">
                <CodeLine text={line} />
                {"\n"}
              </span>
            ))}
          </pre>
          <p className="mt-8 max-w-sm text-[15px] leading-relaxed text-white/60">
            Same call, no endpoint, DTO or client to write. The service can be in Python, .NET or
            Java; you call it like a local function.
          </p>
          <div className="graft-mono mt-6 flex flex-wrap gap-2 text-[11px] uppercase">
            {["No REST", "No gRPC", "No SDK", "Typed"].map((t) => (
              <span key={t} className="rounded-full border border-white/10 px-3 py-1 text-white/70">
                {t === "Typed" ? <span className="text-[#00ffb2]">✓ {t}</span> : <>✕ {t}</>}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
