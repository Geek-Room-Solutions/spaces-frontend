"use client";

import { Check } from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { formats, type FormatKey } from "@/content/companies";
import { cn } from "@/lib/utils";

import { FormatGraphic, type MapData } from "./format-graphics";

const STEP_MS = 7000;
const FORMAT_EVENT = "gr:format";

/**
 * Follows `?format=` as the URL changes on this page (a menu link to another format doesn't
 * remount the explorer). Render it inside <Suspense>; the explorer itself stays server-rendered.
 */
export function FormatParam() {
  const params = useSearchParams();
  const key = params.get("format");
  useEffect(() => {
    if (key) window.dispatchEvent(new CustomEvent(FORMAT_EVENT, { detail: key }));
  }, [key]);
  return null;
}

/**
 * Every way Geek Room runs a program, on one page: pick a format and see it animate, what you
 * get, and two real examples with their numbers. Cycles on its own while on screen until the
 * reader picks one; `?format=` (from the nav and old offering links) selects one up front.
 */
export function FormatExplorer({ maps }: { maps: MapData }) {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  const [onScreen, setOnScreen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // `?format=` (from the nav, old offering links, or a click here) selects a format.
  useEffect(() => {
    const select = (key: string | null) => {
      const idx = formats.findIndex((f) => f.key === key);
      if (idx >= 0) {
        setI(idx);
        setAuto(false);
      }
    };
    select(new URLSearchParams(window.location.search).get("format"));
    const onFormat = (e: Event) => select((e as CustomEvent<string>).detail);
    window.addEventListener(FORMAT_EVENT, onFormat);
    return () => window.removeEventListener(FORMAT_EVENT, onFormat);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || !onScreen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setI((n) => (n + 1) % formats.length), STEP_MS);
    return () => window.clearTimeout(t);
  }, [auto, onScreen, i]);

  const pick = (key: FormatKey) => {
    setAuto(false);
    setI(formats.findIndex((f) => f.key === key));
    const url = new URL(window.location.href);
    url.searchParams.set("format", key);
    window.history.replaceState(null, "", url);
  };

  const f = formats[i];

  return (
    <div ref={box}>
      <div role="tablist" aria-label="Formats" className="flex flex-wrap gap-2">
        {formats.map((x, k) => (
          <button
            key={x.key}
            type="button"
            role="tab"
            aria-selected={k === i}
            onClick={() => pick(x.key)}
            className={cn(
              "relative overflow-hidden rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-300",
              k === i
                ? "bg-paper text-ink border-transparent"
                : "border-line-strong text-muted hover:text-paper hover:border-paper/30",
            )}
          >
            {x.label}
            {k === i && auto && onScreen ? (
              <span
                key={i}
                aria-hidden="true"
                className="bg-orange absolute bottom-0 left-0 h-0.5 w-full origin-left animate-[mo-progress_var(--d)_linear_forwards]"
                style={{ ["--d" as string]: `${STEP_MS}ms` }}
              />
            ) : null}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]"
      >
        {/* Graphic */}
        <div className="dark bg-ink relative h-[300px] overflow-hidden rounded-[28px] border border-white/10 sm:h-[380px]">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_45%,rgb(255_90_31/0.16),transparent_70%)]"
          />
          <div key={f.key} className="mo-fade relative h-full">
            <FormatGraphic format={f.key} maps={maps} />
          </div>
          <p className="text-paper/70 absolute top-4 left-5 font-mono text-[11px] tracking-[0.12em] uppercase">
            {f.label}
          </p>
        </div>

        {/* Details */}
        <div key={`d-${f.key}`} className="mo-fade flex flex-col">
          <h3 className="text-paper text-[1.7rem] leading-tight font-semibold tracking-[-0.03em]">
            {f.title}
          </h3>
          <p className="text-muted mt-2 text-[15.5px] leading-relaxed">{f.line}</p>
          <ul className="mt-4 space-y-2">
            {f.gets.map((g) => (
              <li key={g} className="text-paper flex gap-2.5 text-[14.5px]">
                <Check className="text-orange mt-0.5 size-4 shrink-0" strokeWidth={2.5} />
                {g}
              </li>
            ))}
          </ul>
          <div
            className={cn(
              "mt-5 grid grid-cols-2 gap-3",
              f.examples.length === 3 && "sm:grid-cols-3 [&>*:last-child]:max-sm:col-span-2",
            )}
          >
            {f.examples.map((e, k) => (
              <div
                key={e.name}
                className="surface mo-pop overflow-hidden rounded-[20px]"
                style={{ ["--d" as string]: `${0.1 + k * 0.1}s` }}
              >
                <div className="bg-ink-3 relative aspect-[16/9]">
                  <Image
                    src={e.image}
                    alt={e.name}
                    fill
                    sizes="(min-width: 1024px) 220px, 50vw"
                    className="object-cover"
                  />
                </div>
                <div className="p-3">
                  <p className="text-paper text-[14px] leading-tight font-semibold">{e.name}</p>
                  <p className="text-subtle mt-0.5 truncate text-[11.5px]">
                    {e.partner ? `${e.partner} · ` : ""}
                    {e.where}
                  </p>
                  <dl
                    className={cn(
                      "mt-2 grid grid-cols-2 gap-2",
                      f.examples.length === 3 && "sm:grid-cols-1 sm:gap-1.5",
                    )}
                  >
                    {e.stats.map((s) => (
                      <div key={s.label}>
                        <dd className="text-paper text-[15px] font-semibold tracking-tight">
                          {s.value}
                        </dd>
                        <dt className="text-subtle text-[10.5px] leading-tight">{s.label}</dt>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
