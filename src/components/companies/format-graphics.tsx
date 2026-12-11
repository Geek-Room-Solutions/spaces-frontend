import type { CSSProperties } from "react";

import type { FormatKey } from "@/content/companies";

import "../motion/motion.css";

export type MapData = {
  world: { width: number; height: number; countries: string[]; points: { x: number; y: number }[] };
  india: { width: number; height: number; outline: string; points: { x: number; y: number }[] };
};

const v = (vars: Record<string, string | number>) => vars as CSSProperties;
const O = "#ff5a1f";
const T = "#19b3bf";

/** Pseudo-random but stable (same on server and client). */
const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Global: arcs from India out to builders around the world, endpoints pulsing. */
function GlobalScene({ map }: { map: MapData["world"] }) {
  const [hub, ...cities] = map.points;
  return (
    <svg viewBox={`0 0 ${map.width} ${map.height}`} className="h-full w-full" aria-hidden="true">
      {map.countries.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="rgb(255 255 255 / 0.07)"
          stroke="rgb(255 255 255 / 0.1)"
          strokeWidth="0.5"
        />
      ))}
      {cities.map((c, i) => {
        const mx = (hub.x + c.x) / 2;
        const my = Math.min(hub.y, c.y) - Math.abs(hub.x - c.x) * 0.28 - 18;
        const d = `M${hub.x} ${hub.y} Q${mx} ${my} ${c.x} ${c.y}`;
        return (
          <g key={i}>
            <path d={d} fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="1" />
            <path
              d={d}
              fill="none"
              stroke={i % 2 ? T : O}
              strokeWidth="2"
              strokeLinecap="round"
              pathLength={100}
              className="mo-arc"
              style={v({ "--d": `${i * 0.35}s`, "--dur": "3.4s" })}
            />
            <circle cx={c.x} cy={c.y} r="3" fill={i % 2 ? T : O} />
            <circle
              cx={c.x}
              cy={c.y}
              r="3"
              fill="none"
              stroke={i % 2 ? T : O}
              className="mo-ping"
              style={v({ "--d": `${i * 0.35 + 2.6}s` })}
            />
          </g>
        );
      })}
      <circle cx={hub.x} cy={hub.y} r="5" fill={O} />
      <circle
        cx={hub.x}
        cy={hub.y}
        r="5"
        fill="none"
        stroke={O}
        strokeWidth="1.5"
        className="mo-ping"
      />
    </svg>
  );
}

/** India in person: applications stream in from everywhere to one finale city. */
function IndiaScene({ map }: { map: MapData["india"] }) {
  const [finale, ...cities] = map.points;
  const particles = Array.from({ length: 26 }, (_, i) => ({
    fx: (rand(i) - 0.5) * map.width * 0.8,
    fy: (rand(i + 50) - 0.2) * map.height * 0.75,
    d: rand(i + 99) * 3,
  }));
  return (
    <svg viewBox={`0 0 ${map.width} ${map.height}`} className="h-full w-full" aria-hidden="true">
      <path
        d={map.outline}
        fill="rgb(255 255 255 / 0.06)"
        stroke="rgb(255 255 255 / 0.22)"
        strokeWidth="1.2"
      />
      {cities.map((c, i) => (
        <g key={i}>
          <circle cx={c.x} cy={c.y} r="3.5" fill={T} />
          <circle
            cx={c.x}
            cy={c.y}
            r="3.5"
            fill="none"
            stroke={T}
            className="mo-ping"
            style={v({ "--d": `${i * 0.5}s` })}
          />
        </g>
      ))}
      <g transform={`translate(${finale.x} ${finale.y})`}>
        {particles.map((p, i) => (
          <circle
            key={i}
            r="2.4"
            fill={i % 3 ? "#ffd2bd" : T}
            className="mo-fly"
            style={v({ "--fx": `${p.fx}px`, "--fy": `${p.fy}px`, "--d": `${p.d}s`, "--dur": "3s" })}
          />
        ))}
        <circle r="7" fill={O} />
        <circle r="7" fill="none" stroke={O} strokeWidth="2" className="mo-ping" />
      </g>
    </svg>
  );
}

/** India virtual: a grid of team tiles coding live, and a surprise problem statement. */
function VirtualScene() {
  return (
    <div
      className="relative grid h-full grid-cols-4 gap-2 p-4 sm:grid-cols-6 sm:p-5"
      aria-hidden="true"
    >
      {Array.from({ length: 24 }, (_, i) => (
        <div
          key={i}
          className={`rounded-xl border border-white/[0.08] bg-white/[0.03] p-2 ${i >= 16 ? "hidden sm:block" : ""}`}
        >
          <div className="flex items-center gap-1.5">
            <span
              className="size-2 rounded-full"
              style={{ background: i % 4 === 0 ? O : i % 3 === 0 ? "#a78bfa" : T }}
            />
            <span className="h-1 w-6 rounded-full bg-white/20" />
          </div>
          <div className="mt-2 space-y-1">
            {[0, 1, 2].map((k) => (
              <span
                key={k}
                className="mo-type block h-1 rounded-full bg-white/35"
                style={v({
                  width: `${50 + rand(i * 3 + k) * 50}%`,
                  "--d": `${rand(i + k * 7) * 2.4}s`,
                })}
              />
            ))}
          </div>
        </div>
      ))}
      <div
        className="mo-pop absolute right-4 bottom-4 left-4 rounded-2xl border border-[#ff5a1f]/40 bg-[#1a0f0b]/95 p-3 sm:left-auto sm:w-[260px]"
        style={v({ "--d": "1.2s" })}
      >
        <p className="font-mono text-[10px] tracking-[0.12em] text-[#ff8a5c]">
          ● SURPRISE PROBLEM STATEMENT
        </p>
        <p className="mt-1 text-[13px] text-white">
          Build a voice agent for kirana stores. 3 hours. Go.
        </p>
      </div>
    </div>
  );
}

/** At your office: floors light up, a spotlight sweeps the stage, the clock counts down. */
function OfficeScene() {
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="og-spot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Building */}
      <rect
        x="230"
        y="30"
        width="140"
        height="200"
        rx="6"
        fill="rgb(255 255 255 / 0.05)"
        stroke="rgb(255 255 255 / 0.15)"
      />
      {Array.from({ length: 8 }, (_, r) =>
        Array.from({ length: 5 }, (_, c) => (
          <rect
            key={`${r}-${c}`}
            x={244 + c * 25}
            y={44 + r * 22}
            width="16"
            height="12"
            rx="2"
            fill={O}
            className="mo-blink"
            style={v({ "--d": `${rand(r * 5 + c) * 3}s` })}
          />
        )),
      )}
      <text
        x="300"
        y="250"
        textAnchor="middle"
        fill="rgb(255 255 255 / 0.55)"
        fontSize="11"
        fontFamily="ui-monospace, monospace"
      >
        YOUR OFFICE
      </text>
      {/* Stage */}
      <g className="mo-sweep" style={{ transformBox: "view-box", transformOrigin: "110px 20px" }}>
        <path d="M110 20 L60 200 L160 200 Z" fill="url(#og-spot)" />
      </g>
      <rect x="20" y="200" width="180" height="16" rx="4" fill="rgb(255 255 255 / 0.12)" />
      <rect
        x="40"
        y="120"
        width="140"
        height="56"
        rx="8"
        fill="#151517"
        stroke={O}
        strokeWidth="1.5"
      />
      <text x="110" y="143" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="600">
        Your Company × Geek Room
      </text>
      <text
        x="110"
        y="164"
        textAnchor="middle"
        fill={O}
        fontSize="14"
        fontFamily="ui-monospace, monospace"
      >
        <tspan>36:00:00</tspan>
      </text>
      {[60, 90, 120, 150].map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy="232"
          r="7"
          fill="rgb(255 255 255 / 0.25)"
          className="mo-float"
          style={v({ "--d": `${i * 0.4}s` })}
        />
      ))}
    </svg>
  );
}

/** Hiring: a funnel that narrows to pre-placement interviews. */
function HiringScene() {
  const stages = [
    { label: "Applied", w: "100%" },
    { label: "Profile shortlist", w: "62%" },
    { label: "Build and demo", w: "40%" },
    { label: "Panel scores", w: "24%" },
    { label: "Pre-placement interviews", w: "12%" },
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 p-6 sm:p-8" aria-hidden="true">
      {stages.map((s, i) => (
        <div key={s.label} className="flex flex-col items-center">
          <div className="relative h-9 w-full overflow-hidden rounded-lg bg-white/[0.04]">
            <div
              className="mo-bar absolute inset-y-0 left-1/2 -translate-x-1/2 rounded-lg"
              style={v({
                "--w": s.w,
                "--d": `${0.2 + i * 0.25}s`,
                background: i === stages.length - 1 ? O : `rgb(255 90 31 / ${0.25 + i * 0.12})`,
              })}
            />
            <span className="absolute inset-0 grid place-items-center text-[12.5px] font-medium text-white">
              {s.label}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Meetups and talks: a speaker on stage, slides changing, the room filling up. */
function MeetupScene() {
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" aria-hidden="true">
      <rect
        x="90"
        y="20"
        width="220"
        height="110"
        rx="10"
        fill="#151517"
        stroke="rgb(255 255 255 / 0.15)"
      />
      <text x="200" y="62" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="600">
        Your API, live
      </text>
      <text x="200" y="84" textAnchor="middle" fill="rgb(255 255 255 / 0.55)" fontSize="11">
        demo · Q&amp;A · swag
      </text>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect
          key={i}
          x={150 + i * 15}
          y="98"
          width="9"
          height="20"
          rx="2"
          fill={i % 2 ? T : O}
          className="mo-eq"
          style={v({ "--d": `${i * 0.12}s`, transformBox: "fill-box" })}
        />
      ))}
      <circle cx="200" cy="152" r="10" fill="rgb(255 255 255 / 0.6)" />
      <rect x="190" y="164" width="20" height="18" rx="5" fill="rgb(255 255 255 / 0.45)" />
      {Array.from({ length: 3 }, (_, r) =>
        Array.from({ length: 11 }, (_, c) => (
          <circle
            key={`${r}-${c}`}
            cx={60 + c * 28 + (r % 2) * 14}
            cy={200 + r * 20}
            r="7"
            fill="rgb(255 255 255 / 0.28)"
            className="mo-pop"
            style={v({ "--d": `${0.2 + (r * 11 + c) * 0.04}s` })}
          />
        )),
      )}
    </svg>
  );
}

export function FormatGraphic({ format, maps }: { format: FormatKey; maps: MapData }) {
  switch (format) {
    case "global":
      return <GlobalScene map={maps.world} />;
    case "india":
      return <IndiaScene map={maps.india} />;
    case "virtual":
      return <VirtualScene />;
    case "office":
      return <OfficeScene />;
    case "hiring":
      return <HiringScene />;
    default:
      return <MeetupScene />;
  }
}
