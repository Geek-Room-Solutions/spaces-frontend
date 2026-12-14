import type { CSSProperties } from "react";

import { loopStages } from "@/content/future-agi-hacks";

import { FagiGlyph } from "./fagi-mark";

const C = 280;
const R = 196;
const LAP = 10; // seconds for the comet to go round once

/**
 * Future AGI's loop as an orbit: the five stages sit on a ring around the star, a comet runs
 * the ring and each stage lights up as it passes, while an inner ring of telemetry dots turns.
 * Pure SVG/SMIL, so it costs no JavaScript.
 */
export function LoopOrbit() {
  const n = loopStages.length;
  const nodes = loopStages.map((s, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return { ...s, i, x: C + R * Math.cos(a), y: C + R * Math.sin(a) };
  });
  // Clockwise circle starting at the top, so the comet passes the stages in order.
  const ring = `M ${C} ${C - R} A ${R} ${R} 0 1 1 ${C - 0.01} ${C - R} Z`;

  return (
    <svg
      viewBox="0 0 560 560"
      role="img"
      aria-label="The Future AGI loop: simulate, evaluate, guard, observe, optimize"
      className="mx-auto block w-full max-w-[580px] overflow-visible"
    >
      <defs>
        <radialGradient id="lp-orbit-glow">
          <stop offset="0" stopColor="#8b5cf6" stopOpacity="0.45" />
          <stop offset="0.45" stopColor="#6d28d9" stopOpacity="0.12" />
          <stop offset="1" stopColor="#6d28d9" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lp-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#3f3f46" stopOpacity="0.6" />
          <stop offset="1" stopColor="#818cf8" stopOpacity="0.45" />
        </linearGradient>
      </defs>

      <circle cx={C} cy={C} r={270} fill="url(#lp-orbit-glow)" />
      <circle
        cx={C}
        cy={C}
        r={262}
        fill="none"
        stroke="rgb(255 255 255 / 0.05)"
        strokeDasharray="1 7"
      />
      <circle cx={C} cy={C} r={R} fill="none" stroke="url(#lp-ring)" strokeWidth="1.2" />

      {/* Inner telemetry ring. */}
      <g
        className="lp-spin"
        style={
          { transformOrigin: `${C}px ${C}px`, ["--lp-orbit" as string]: "40s" } as CSSProperties
        }
      >
        <circle
          cx={C}
          cy={C}
          r={112}
          fill="none"
          stroke="rgb(255 255 255 / 0.08)"
          strokeDasharray="3 9"
        />
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <circle
              key={i}
              cx={C + 112 * Math.cos(a)}
              cy={C + 112 * Math.sin(a)}
              r={i % 2 ? 2 : 3}
              fill={i % 2 ? "#22c55e" : "#a78bfa"}
            />
          );
        })}
      </g>

      {/* The comet and its tail. */}
      {[0, 0.07, 0.14, 0.21, 0.28].map((lag, k) => (
        <circle
          key={lag}
          r={k === 0 ? 5 : 4 - k * 0.6}
          fill={k === 0 ? "#ede9fe" : "#a78bfa"}
          opacity={1 - k * 0.2}
        >
          <animateMotion dur={`${LAP}s`} begin={`${-lag}s`} repeatCount="indefinite" path={ring} />
        </circle>
      ))}

      {/* Stages light up as the comet passes. */}
      {nodes.map((s) => {
        const at = (s.i / n) * LAP;
        const begin = `${(at - 0.6).toFixed(2)}s`;
        const label = s.y < C ? s.y - 48 : s.y + 58;
        return (
          <g key={s.key}>
            <circle cx={s.x} cy={s.y} r={36} fill="#111113" stroke="#27272a" strokeWidth="1.2">
              <animate
                attributeName="stroke"
                values="#27272a;#a78bfa;#a78bfa;#27272a;#27272a"
                keyTimes="0;0.06;0.16;0.3;1"
                dur={`${LAP}s`}
                begin={begin}
                repeatCount="indefinite"
              />
            </circle>
            <circle cx={s.x} cy={s.y} r={36} fill="none" stroke="#a78bfa" opacity="0">
              <animate
                attributeName="opacity"
                values="0;0.7;0;0"
                keyTimes="0;0.06;0.25;1"
                dur={`${LAP}s`}
                begin={begin}
                repeatCount="indefinite"
              />
              <animate
                attributeName="r"
                values="36;36;58;58"
                keyTimes="0;0.06;0.25;1"
                dur={`${LAP}s`}
                begin={begin}
                repeatCount="indefinite"
              />
            </circle>
            <text
              x={s.x}
              y={s.y + 4}
              textAnchor="middle"
              fill="#a78bfa"
              style={{
                font: "600 11px var(--font-jetbrains), ui-monospace, monospace",
                letterSpacing: "0.06em",
              }}
            >
              {s.key}
            </text>
            <text
              x={s.x}
              y={label}
              textAnchor="middle"
              fill="#e4e4e7"
              style={{ font: "500 15px var(--font-inter), ui-sans-serif, sans-serif" }}
            >
              {s.title}
            </text>
          </g>
        );
      })}

      {[0, 1.1, 2.2].map((d) => (
        <circle
          key={d}
          cx={C}
          cy={C}
          r={58}
          fill="none"
          stroke="#8b5cf6"
          strokeOpacity="0.55"
          className="lp-ping"
          style={{ ["--lp-delay" as string]: `${d}s` } as CSSProperties}
        />
      ))}
      <circle cx={C} cy={C} r={60} fill="#0a0a0b" stroke="rgb(255 255 255 / 0.1)" />
      <g className="lp-core" style={{ transformOrigin: `${C}px ${C}px` }}>
        <FagiGlyph x={C - 34} y={C - 34} size={68} id="lp-orbit-mark" />
      </g>
    </svg>
  );
}
