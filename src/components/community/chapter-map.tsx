"use client";

import { useState, type CSSProperties } from "react";

import { places } from "@/content/story";
import { cn } from "@/lib/utils";

import "../motion/motion.css";

type Map = { width: number; height: number; outline: string; points: { x: number; y: number }[] };

const COLOR = { chapter: "#19b3bf", finale: "#ff5a1f", both: "#ffb07a" } as const;

/**
 * Where Geek Room builds: India with every chapter and finale city pulsing, arcs drawing between
 * them, and the city's details on hover or tap. Map paths come pre-computed from the server.
 */
export function ChapterMap({ map }: { map: Map }) {
  const [active, setActive] = useState(0);
  const hub = map.points[0];
  const current = places[active];

  return (
    <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="dark bg-ink relative overflow-hidden rounded-[28px] border border-white/10 p-4">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(55%_45%_at_45%_25%,rgb(255_90_31/0.18),transparent_70%)]"
        />
        <svg
          viewBox={`0 0 ${map.width} ${map.height}`}
          className="relative mx-auto block w-full max-w-[420px]"
          role="img"
          aria-label="Geek Room chapters and finale cities across India"
        >
          <path
            d={map.outline}
            fill="rgb(255 255 255 / 0.06)"
            stroke="rgb(255 255 255 / 0.25)"
            strokeWidth="1.2"
          />
          {map.points.slice(1).map((p, i) => {
            const mx = (hub.x + p.x) / 2 + 40;
            const my = (hub.y + p.y) / 2;
            return (
              <path
                key={i}
                d={`M${hub.x} ${hub.y} Q${mx} ${my} ${p.x} ${p.y}`}
                fill="none"
                stroke="#ff5a1f"
                strokeWidth="1.6"
                strokeLinecap="round"
                pathLength={100}
                className="mo-arc"
                style={
                  { ["--d" as string]: `${i * 0.4}s`, ["--dur" as string]: "3.6s" } as CSSProperties
                }
              />
            );
          })}
          {map.points.map((p, i) => {
            const place = places[i];
            const c = COLOR[place.kind];
            return (
              <g
                key={place.city}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                tabIndex={0}
                role="button"
                aria-label={`${place.city}: ${place.note}`}
                className="cursor-pointer outline-none"
              >
                <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={i === active ? 6 : 4.5}
                  fill={c}
                  className="transition-all duration-300"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="4.5"
                  fill="none"
                  stroke={c}
                  strokeWidth="1.5"
                  className="mo-ping"
                  style={{ ["--d" as string]: `${i * 0.3}s` } as CSSProperties}
                />
              </g>
            );
          })}
        </svg>
        <div className="relative mt-2 flex flex-wrap justify-center gap-4 text-[12px] text-white/70">
          {(["chapter", "finale", "both"] as const).map((k) => (
            <span key={k} className="flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: COLOR[k] }} />
              {k === "both" ? "Chapter + finale" : k === "chapter" ? "Chapter" : "Finale city"}
            </span>
          ))}
        </div>
      </div>

      <div>
        <div key={current.city} className="mo-pop surface rounded-[24px] p-6">
          <p className="text-subtle font-mono text-[11px] tracking-[0.12em] uppercase">
            {current.kind === "both"
              ? "Chapter + finale city"
              : current.kind === "chapter"
                ? "Chapter"
                : "Finale city"}
          </p>
          <p className="text-paper mt-1 text-2xl font-semibold tracking-tight">{current.city}</p>
          <p className="text-muted mt-1 text-[15px]">{current.note}</p>
        </div>
        <ul className="mt-4 flex flex-wrap gap-2">
          {places.map((p, i) => (
            <li key={p.city}>
              <button
                type="button"
                onClick={() => setActive(i)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[13px] transition-colors",
                  i === active
                    ? "bg-paper text-ink border-transparent"
                    : "border-line-strong text-muted hover:text-paper",
                )}
              >
                {p.city}
              </button>
            </li>
          ))}
        </ul>
        <p className="text-subtle mt-4 text-[13px]">
          Online, Geek Room is open to builders anywhere. Offline, 20+ campus chapters run their own
          hackathons, workshops and talks.
        </p>
      </div>
    </div>
  );
}
