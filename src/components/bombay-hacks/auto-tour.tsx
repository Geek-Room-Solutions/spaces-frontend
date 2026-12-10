"use client";

import { ArrowDown, ArrowRight, MapPin } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { plan, type TourStop } from "./tour-plan";

export type { TourStop };

/* ------------------------------------------------------------------------------------------ */
/* The component.                                                                             */
/* ------------------------------------------------------------------------------------------ */

/**
 * A 3D auto-rickshaw ride through Bombay at dusk. As you scroll through this section, the
 * auto drives the western seafront from Colaba to Goregaon, stopping at a landmark for each
 * part of the page (Gateway of India, CST, Marine Drive, across the Sea Link, the venue, a
 * chai tapri), and ends with the camera rising over the city as fireworks go up. Each stop
 * shows a card that jumps to its section; the station map jumps the auto to any stop.
 *
 * The scene (tour-scene.ts, with three.js) is loaded only when this section nears the
 * screen, is built from shapes in code (no model downloads), pauses off-screen, and without
 * WebGL the stops are shown as a plain list.
 */
export function AutoTour({ stops }: { stops: TourStop[] }) {
  const outer = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progress = useRef(0);
  const [p, setP] = useState(0);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [noGl, setNoGl] = useState(false);
  const choreo = useMemo(() => plan(stops.length), [stops.length]);

  // Scroll progress through the section.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = outer.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const v = Math.min(1, Math.max(0, -r.top / span));
      progress.current = v;
      setP(v);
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

  // Load three.js only when the section is about to be seen.
  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), {
      rootMargin: "800px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near || !canvasRef.current) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      try {
        const { buildScene } = await import("./tour-scene");
        if (cancelled || !canvasRef.current) return;
        const teardown = await buildScene(canvasRef.current, stops, choreo, progress, () =>
          setReady(true),
        );
        if (cancelled) teardown();
        else dispose = teardown;
      } catch {
        if (!cancelled) setNoGl(true);
      }
    })();
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [near, stops, choreo]);

  const jumpToStop = useCallback(
    (i: number) => {
      const el = outer.current;
      if (!el) return;
      const target = choreo.arrive[i] + (choreo.leave[i] - choreo.arrive[i]) * 0.35;
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: top + target * (el.offsetHeight - window.innerHeight),
        behavior: "smooth",
      });
    },
    [choreo],
  );

  const goToSection = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Which stop the auto is at (or heading to), for the overlay.
  let at = -1;
  choreo.arrive.forEach((a, i) => {
    if (p >= a - choreo.seg * 0.12 && p <= choreo.leave[i] + choreo.seg * 0.04) at = i;
  });
  let passed = -1;
  choreo.arrive.forEach((a, i) => {
    if (p >= a - choreo.seg * 0.12) passed = i;
  });
  const intro = p < choreo.arrive[0] - choreo.seg * 0.25;
  const done = p > choreo.leave[stops.length - 1] + choreo.seg * 0.2;
  const km = choreo.roadAt(p) * 32;
  const fare = Math.round(26 + Math.max(0, km - 1.5) * 17);

  if (noGl) {
    return (
      <section id="auto-tour" className="py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <p className="bh-mono text-[11px] text-[#ff2e93]">Auto tour</p>
          <ol className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stops.map((s, i) => (
              <li key={s.section} className="bh-card p-6">
                <p className="bh-mono text-[10px] text-[#ff2e93]">
                  Stop {String(i + 1).padStart(2, "0")} · {s.sectionLabel}
                </p>
                <p className="bh-display mt-2 text-[1.8rem] text-[#ffd400]">{s.name}</p>
                <p className="text-muted mt-2 text-sm">{s.blurb}</p>
                <button
                  type="button"
                  onClick={() => goToSection(s.section)}
                  className="bh-mono mt-4 inline-flex items-center gap-2 text-[11px] text-[#ffd400]"
                >
                  {s.sectionLabel} <ArrowRight className="size-3.5" />
                </button>
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  return (
    <section
      id="auto-tour"
      ref={outer}
      aria-label="A 3D auto-rickshaw tour of Bombay and of this page"
      className="relative"
      style={{ height: `${(stops.length + 1.9) * 100}svh` }}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden border-y-4 border-[#ffd400] bg-[#120a1c]">
        <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-hidden="true" />
        {!ready ? (
          <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(70%_60%_at_50%_80%,rgb(255_90_31/0.35),transparent_70%)]">
            <p className="bh-mono animate-pulse text-[12px] text-[#ffd400]">Calling an auto…</p>
          </div>
        ) : null}

        {/* Top bar: what this is, and the stop. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent px-4 pt-24 pb-10 sm:px-8 sm:pt-28">
          <div className="mx-auto flex max-w-[1240px] items-start justify-between gap-4">
            <div>
              <p className="bh-mono text-[11px] text-[#ff2e93]">
                The auto tour · Colaba → Goregaon
              </p>
              <p className="bh-display mt-2 text-[clamp(1.8rem,4vw,3rem)] text-[#ffd400]">
                {at >= 0
                  ? stops[at].name
                  : done
                    ? "Pahunch gaye!"
                    : intro || passed + 1 >= stops.length
                      ? "Hop in, bhidu."
                      : `Next: ${stops[passed + 1].name}`}
              </p>
            </div>
            {/* Auto meter. */}
            <div className="bh-led hidden shrink-0 rounded-md px-4 py-2 text-right sm:block">
              <p className="bh-mono bh-led-text text-[10px]">Meter</p>
              <p className="bh-mono bh-led-text text-[18px] tracking-[0.1em] tabular-nums">
                {km.toFixed(1)} km · ₹{fare}
              </p>
            </div>
          </div>
        </div>

        {/* Intro hint. */}
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-28 text-center transition-opacity duration-500 sm:bottom-24",
            intro ? "opacity-100" : "opacity-0",
          )}
        >
          <p className="text-lg font-semibold text-[#fff8e1] drop-shadow">
            Scroll to ride through Bombay. Every landmark opens a part of the page.
          </p>
          <ArrowDown className="mx-auto mt-3 size-6 animate-bounce text-[#ffd400]" />
        </div>

        {/* Station map (desktop). */}
        <ol className="absolute top-1/2 right-6 hidden -translate-y-1/2 lg:block">
          <span
            aria-hidden="true"
            className="absolute top-3 bottom-3 left-[9px] w-[3px] bg-[#ffd400]/25"
          />
          {stops.map((s, i) => (
            <li key={s.section} className="relative">
              <button
                type="button"
                onClick={() => jumpToStop(i)}
                className="group flex items-center gap-3 py-2 text-left"
                aria-current={at === i ? "step" : undefined}
              >
                <span
                  className={cn(
                    "relative z-10 size-[21px] shrink-0 rounded-full border-[3px] transition-colors",
                    at === i
                      ? "bh-stop-live border-[#ff2e93] bg-[#ffd400]"
                      : i <= passed
                        ? "border-[#0e0e0e] bg-[#ffd400]"
                        : "border-[#ffd400] bg-[#120a1c]",
                  )}
                />
                <span
                  className={cn(
                    "bh-mono rounded-sm px-2 py-1 text-[10.5px] transition-colors",
                    at === i
                      ? "bg-[#ffd400] text-[#0e0e0e]"
                      : "bg-black/50 text-[#fff8e1]/80 group-hover:text-[#ffd400]",
                  )}
                >
                  {s.name}
                </span>
              </button>
            </li>
          ))}
        </ol>

        {/* Stop dots (phones). */}
        <div className="absolute top-[11.5rem] left-1/2 flex -translate-x-1/2 gap-2 sm:top-[13rem] lg:hidden">
          {stops.map((s, i) => (
            <button
              key={s.section}
              type="button"
              onClick={() => jumpToStop(i)}
              aria-label={`Drive to ${s.name}`}
              className={cn(
                "size-3 rounded-full border-2 border-[#ffd400]",
                at === i ? "bg-[#ff2e93]" : i <= passed ? "bg-[#ffd400]" : "bg-transparent",
              )}
            />
          ))}
        </div>

        {/* Stop card. */}
        {stops.map((s, i) => (
          <div
            key={s.section}
            className={cn(
              "absolute inset-x-4 bottom-[96px] transition-[opacity,transform] duration-500 sm:inset-x-auto sm:bottom-10 sm:left-8 sm:w-[420px]",
              at === i
                ? "translate-y-0 opacity-100"
                : "pointer-events-none translate-y-6 opacity-0",
            )}
          >
            <div className="border-2 border-[#ffd400] bg-[#0e0e0e]/92 p-5 shadow-[6px_6px_0_#ff2e93] backdrop-blur-md sm:p-6">
              <p className="bh-mono text-[10.5px] text-[#ff2e93]">
                Stop {String(i + 1).padStart(2, "0")} · {s.sectionLabel}
              </p>
              <p className="bh-display mt-2 text-[2rem] text-[#ffd400]">{s.name}</p>
              <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-[#fff8e1]/60">
                <MapPin className="size-3.5" /> {s.where}
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-[#fff8e1]/85">{s.blurb}</p>
              <button
                type="button"
                onClick={() => goToSection(s.section)}
                tabIndex={at === i ? 0 : -1}
                className="bh-mono mt-5 inline-flex items-center gap-2 bg-[#ffd400] px-4 py-2.5 text-[11px] text-[#0e0e0e] shadow-[3px_3px_0_#ff2e93] transition-transform hover:-translate-y-0.5"
              >
                Explore {s.sectionLabel} <ArrowRight className="size-3.5" />
              </button>
            </div>
          </div>
        ))}

        {/* End. */}
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-24 text-center transition-opacity duration-500",
            done ? "opacity-100" : "opacity-0",
          )}
        >
          <p className="bh-display text-[clamp(1.6rem,3.4vw,2.6rem)] text-[#ffd400] drop-shadow">
            Welcome to Bombay Hacks.
          </p>
          <p className="mt-2 text-lg font-semibold text-[#fff8e1] drop-shadow">
            Ride complete. Keep scrolling to explore every stop.
          </p>
        </div>
      </div>
    </section>
  );
}
