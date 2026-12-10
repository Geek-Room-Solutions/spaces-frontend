"use client";

import { Pause, Play, Radio, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type Stop = { id: string; label: string };

const SONG = {
  id: "BrUxXqUTn0A",
  title: "Peeche Bombay (Mumbai Anthem)",
  artists: "Suhasini, Xeede, Max Kate",
  url: "https://www.youtube.com/watch?v=BrUxXqUTn0A",
} as const;

/** A kaali-peeli auto-rickshaw, side view, facing right. Wheels rotate with `spin` degrees. */
function Rickshaw({ spin }: { spin: number }) {
  const wheel = (cx: number, r: number) => (
    <g transform={`rotate(${spin} ${cx} 40)`}>
      <circle cx={cx} cy="40" r={r} fill="#0e0e0e" stroke="#ffd400" strokeWidth="1.6" />
      <path
        d={`M${cx - r + 2} 40 H${cx + r - 2} M${cx} ${40 - r + 2} V${40 + r - 2}`}
        stroke="#ffd400"
        strokeWidth="1.2"
      />
      <circle cx={cx} cy="40" r="1.6" fill="#ffd400" />
    </g>
  );
  return (
    <svg viewBox="0 0 72 48" className="h-full w-full overflow-visible" aria-hidden="true">
      {/* Yellow canopy over a black body, as Mumbai's autos are. */}
      <path d="M10 12 Q12 4 24 4 H50 Q60 4 62 14 L62 20 H10 Z" fill="#ffd400" />
      <path
        d="M8 20 H64 L68 30 Q68 36 62 36 H10 Q6 36 6 30 Z"
        fill="#141414"
        stroke="#ffd400"
        strokeWidth="1.4"
      />
      <path d="M50 8 H58 Q60 9 60 14 V20 H50 Z" fill="#9fd8ff" opacity="0.75" />
      <rect x="16" y="20" width="22" height="10" rx="2" fill="#ffd400" opacity="0.18" />
      <path d="M14 24 H38" stroke="#ff2e93" strokeWidth="2" />
      <circle cx="66" cy="27" r="2.2" fill="#fff3c4" />
      <path d="M68 27 l8 -3 v6 z" fill="#fff3c4" opacity="0.45" />
      {wheel(18, 7)}
      {wheel(56, 6)}
    </svg>
  );
}

/**
 * The Bombay Hacks guide: a road along the bottom of the screen where an auto-rickshaw drives
 * as you scroll (wheels spinning, turning round when you scroll back up), with station signs
 * for each section and a bubble naming the stop you're at. Click a sign to jump; tap the auto
 * and it honks and drives to the next stop. At the left end, "Bombay FM" plays the city's
 * anthem through YouTube's embedded player, loaded only when the visitor presses play.
 */
export function BombayRoad({ stops, radio = true }: { stops: Stop[]; radio?: boolean }) {
  const player = useRef<HTMLIFrameElement>(null);
  const [progress, setProgress] = useState(0);
  const [spin, setSpin] = useState(0);
  const [backward, setBackward] = useState(false);
  const [moving, setMoving] = useState(false);
  const [marks, setMarks] = useState<{ id: string; label: string; at: number }[]>([]);
  const [current, setCurrent] = useState(-1);
  const [honk, setHonk] = useState(false);
  const [radioOpen, setRadioOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [shown, setShown] = useState(false);
  const [inTour, setInTour] = useState(false);

  // Where each section sits along the road, as a fraction of the scrollable height.
  const measure = useCallback(() => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    setMarks(
      stops
        .map((s) => {
          const el = document.getElementById(s.id);
          if (!el) return null;
          const top = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3;
          return { ...s, at: Math.min(1, Math.max(0, top / max)) };
        })
        .filter((m): m is { id: string; label: string; at: number } => m !== null),
    );
  }, [stops]);

  // Step aside while the 3D auto tour is on screen: one auto at a time.
  useEffect(() => {
    const tour = document.getElementById("auto-tour");
    if (!tour) return;
    const io = new IntersectionObserver(([e]) => setInTour(e.isIntersecting), { threshold: 0.05 });
    io.observe(tour);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, [measure]);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = window.scrollY;
    let frame = 0;
    let stop = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, y / max));
      setProgress(p);
      setShown(y > 120);
      if (y !== last) {
        if (!still) setSpin(y * 1.4);
        setBackward(y < last);
        setMoving(true);
        window.clearTimeout(stop);
        stop = window.setTimeout(() => setMoving(false), 220);
      }
      last = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      window.clearTimeout(stop);
    };
  }, []);

  useEffect(() => {
    let idx = -1;
    marks.forEach((m, i) => {
      if (progress >= m.at - 0.005) idx = i;
    });
    setCurrent(idx);
  }, [progress, marks]);

  const go = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  const honkAndGo = () => {
    setHonk(true);
    window.setTimeout(() => setHonk(false), 1400);
    const next = marks[current + 1] ?? marks[0];
    if (next) go(next.id);
  };

  // YouTube's embed takes commands over postMessage (enablejsapi=1), so no extra script loads.
  const command = (func: "playVideo" | "pauseVideo") =>
    player.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args: [] }),
      "https://www.youtube-nocookie.com",
    );

  const togglePlay = () => {
    if (!radioOpen) {
      setRadioOpen(true); // mounting the player starts it (autoplay after this click)
      setPlaying(true);
      return;
    }
    command(playing ? "pauseVideo" : "playVideo");
    setPlaying((p) => !p);
  };

  const here = current >= 0 ? marks[current] : null;
  const bubble = honk ? "Poom poom! Chalo!" : here ? here.label : "Chalo, bhidu!";

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-3 bottom-[84px] z-40 transition-[opacity,transform] duration-500 lg:bottom-4",
        shown && !inTour ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
      )}
    >
      {/* Radio card: the visible YouTube player, with credits. */}
      {radioOpen ? (
        <div className="pointer-events-auto mx-auto mb-[72px] flex max-w-[1240px] lg:px-5">
          <div className="flex w-full max-w-[360px] items-center gap-3 border-2 border-[#ffd400] bg-[#0e0e0e] p-2.5 shadow-[4px_4px_0_#ff2e93]">
            <div className="relative aspect-video w-[136px] shrink-0 overflow-hidden bg-black">
              <iframe
                ref={player}
                title={`${SONG.title} by ${SONG.artists}`}
                src={`https://www.youtube-nocookie.com/embed/${SONG.id}?enablejsapi=1&autoplay=1&loop=1&playlist=${SONG.id}&playsinline=1&rel=0&modestbranding=1`}
                allow="autoplay; encrypted-media; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
                className="absolute inset-0 size-full"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="bh-mono text-[9.5px] text-[#ff2e93]">Bombay FM · Now playing</p>
              <p className="bh-display mt-1 truncate text-[1.05rem] text-[#ffd400]">{SONG.title}</p>
              <a
                href={SONG.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block truncate text-[11.5px] text-[#fff8e1]/65 hover:text-[#ffd400]"
              >
                {SONG.artists} · YouTube
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                setRadioOpen(false);
                setPlaying(false);
              }}
              aria-label="Close the radio"
              className="grid size-7 shrink-0 place-items-center self-start text-[#fff8e1]/60 hover:text-[#ffd400]"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="mx-auto flex max-w-[1240px] items-end gap-2 lg:px-5">
        {/* Bombay FM button. */}
        {radio ? (
          <button
            type="button"
            onClick={togglePlay}
            aria-pressed={playing}
            aria-label={playing ? "Pause Peeche Bombay" : "Play Peeche Bombay, the Mumbai anthem"}
            className="pointer-events-auto flex h-11 shrink-0 items-center gap-2 border-2 border-[#ffd400] bg-[#ffd400] px-3 text-[#0e0e0e] shadow-[3px_3px_0_#ff2e93] transition-transform hover:-translate-y-0.5"
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            <span className="bh-mono hidden text-[10.5px] tracking-[0.12em] sm:inline">
              Bombay FM
            </span>
            {playing ? (
              <span aria-hidden="true" className="flex h-4 items-end gap-[2px]">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="w-[3px] animate-[bh-eq_0.9s_ease-in-out_infinite] bg-[#0e0e0e]"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </span>
            ) : (
              <Radio className="size-4" />
            )}
          </button>
        ) : null}

        {/* The road. */}
        <div className="relative h-11 min-w-0 flex-1 border-2 border-[#ffd400]/70 bg-[#1a1a1a]/95 shadow-[3px_3px_0_#ff2e93] backdrop-blur-md">
          <div
            aria-hidden="true"
            className="absolute inset-x-2 top-1/2 h-[2px] -translate-y-1/2 bg-[repeating-linear-gradient(90deg,#ffd400_0_14px,transparent_14px_26px)] opacity-60"
          />
          {/* Distance covered. */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-[#ffd400]/10"
            style={{ width: `${progress * 100}%` }}
          />

          {/* Station signs. */}
          {marks.map((m, i) => (
            <button
              key={m.id}
              type="button"
              onClick={() => go(m.id)}
              title={m.label}
              aria-label={`Go to ${m.label}`}
              className="pointer-events-auto absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `calc(12px + ${m.at} * (100% - 24px))` }}
            >
              <span
                className={cn(
                  "block size-3 rounded-full border-2 transition-colors",
                  i <= current ? "border-[#0e0e0e] bg-[#ffd400]" : "border-[#ffd400] bg-[#1a1a1a]",
                )}
              />
            </button>
          ))}

          {/* The auto-rickshaw and its speech bubble. */}
          <div
            className="absolute bottom-[4px] -translate-x-1/2 transition-[left] duration-150 ease-out"
            style={{ left: `calc(32px + ${progress} * (100% - 64px))` }}
          >
            <div
              className={cn(
                "bh-mono pointer-events-none absolute bottom-[58px] left-1/2 -translate-x-1/2 border-2 border-[#0e0e0e] px-2 py-1 text-[9.5px] whitespace-nowrap shadow-[2px_2px_0_#0e0e0e] transition-colors",
                honk ? "bg-[#ff2e93] text-white" : "bg-[#fff3c4] text-[#0e0e0e]",
              )}
            >
              {bubble}
              <span className="absolute -bottom-[7px] left-1/2 size-2.5 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-[#0e0e0e] bg-inherit" />
            </div>
            <button
              type="button"
              onClick={honkAndGo}
              aria-label={`Honk and drive to the next stop${marks[current + 1] ? `: ${marks[current + 1].label}` : ""}`}
              className={cn(
                "pointer-events-auto block h-[54px] w-[80px]",
                moving && "animate-[bh-bump_0.25s_ease-in-out_infinite]",
                honk && "animate-[bh-honk_0.35s_ease-in-out_3]",
              )}
            >
              <span className={cn("block size-full", backward && "-scale-x-100")}>
                <Rickshaw spin={backward ? -spin : spin} />
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
