import type { CSSProperties } from "react";

import { graftLanguages } from "@/content/graft-hacks";

const C = 260;

function ring(labels: readonly string[], r: number, phase: number) {
  return labels.map((label, i) => {
    const a = phase + (i / labels.length) * Math.PI * 2;
    return { label, x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
  });
}

function Pill({ label, x, y, ring }: { label: string; x: number; y: number; ring?: "reverse" }) {
  const w = label.length * 7.4 + 26;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      {/* Counter-turns its ring so the label stays upright. */}
      <g
        className="graft-orbit-upright"
        style={{ transformOrigin: "0 0", animationDirection: ring ? "normal" : undefined }}
      >
        <rect
          x={-w / 2}
          y={-15}
          width={w}
          height={30}
          rx={15}
          fill="#141113"
          stroke="rgb(255 255 255 / 0.14)"
        />
        <circle cx={-w / 2 + 12} cy={0} r={2.6} fill="#00ffb2" />
        <text
          x={6}
          y={4.5}
          textAnchor="middle"
          fill="rgb(247 245 246 / 0.86)"
          style={{ font: "500 12px var(--font-fragment-mono), ui-monospace, monospace" }}
        >
          {label}
        </text>
      </g>
    </g>
  );
}

function Spokes({ points, color }: { points: { x: number; y: number }[]; color: string }) {
  return points.map((p, i) => {
    const path = `M${C} ${C} L${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const dur = 2.4 + (i % 3) * 0.5;
    return (
      <g key={i}>
        <path d={path} stroke="rgb(255 255 255 / 0.08)" strokeDasharray="2 5" />
        {/* Calls go out, results come back. */}
        <circle r={2.6} fill={color} className="graft-packet">
          <animateMotion
            dur={`${dur}s`}
            begin={`${(i * 0.37).toFixed(2)}s`}
            repeatCount="indefinite"
            path={path}
          />
          <animate
            attributeName="opacity"
            values="0;1;1;0"
            dur={`${dur}s`}
            begin={`${(i * 0.37).toFixed(2)}s`}
            repeatCount="indefinite"
          />
        </circle>
        <circle r={2} fill="#00ffb2" className="graft-packet">
          <animateMotion
            dur={`${dur}s`}
            begin={`${(i * 0.37 + dur / 2).toFixed(2)}s`}
            repeatCount="indefinite"
            keyPoints="1;0"
            keyTimes="0;1"
            calcMode="linear"
            path={path}
          />
          <animate
            attributeName="opacity"
            values="0;1;1;0"
            dur={`${dur}s`}
            begin={`${(i * 0.37 + dur / 2).toFixed(2)}s`}
            repeatCount="indefinite"
          />
        </circle>
      </g>
    );
  });
}

/**
 * Graftcode at the centre with the languages it joins circling it: two rings turning in
 * opposite directions, calls travelling out along the spokes and results coming back.
 */
export function PolyglotOrbit() {
  const inner = ring(graftLanguages.slice(0, 5), 128, -Math.PI / 2);
  const outer = ring(graftLanguages.slice(5, 12), 220, -Math.PI / 2 + 0.3);

  return (
    <svg
      viewBox="0 0 520 520"
      role="img"
      aria-label={`Graftcode connects ${graftLanguages.join(", ")} in one application`}
      className="mx-auto block w-full max-w-[560px] overflow-visible"
    >
      <defs>
        <radialGradient id="graft-orbit-glow">
          <stop offset="0" stopColor="#cb2cea" stopOpacity="0.4" />
          <stop offset="0.5" stopColor="#e30b5a" stopOpacity="0.12" />
          <stop offset="1" stopColor="#e30b5a" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="graft-orbit-mark"
          x1="6.46"
          y1="29.33"
          x2="25.55"
          y2="-3.72"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#E30B5A" />
          <stop offset="1" stopColor="#BA1499" />
        </linearGradient>
      </defs>

      <circle cx={C} cy={C} r={250} fill="url(#graft-orbit-glow)" />
      <circle cx={C} cy={C} r={128} fill="none" stroke="rgb(255 255 255 / 0.07)" />
      <circle
        cx={C}
        cy={C}
        r={220}
        fill="none"
        stroke="rgb(255 255 255 / 0.06)"
        strokeDasharray="1 6"
      />

      <g
        className="graft-orbit"
        style={
          { transformOrigin: `${C}px ${C}px`, ["--graft-orbit" as string]: "70s" } as CSSProperties
        }
      >
        <Spokes points={outer} color="#cb2cea" />
        {outer.map((p) => (
          <Pill key={p.label} {...p} />
        ))}
      </g>
      <g
        className="graft-orbit"
        style={
          {
            transformOrigin: `${C}px ${C}px`,
            animationDirection: "reverse",
            ["--graft-orbit" as string]: "50s",
          } as CSSProperties
        }
      >
        <Spokes points={inner} color="#ff3d7f" />
        {inner.map((p) => (
          <Pill key={p.label} {...p} ring="reverse" />
        ))}
      </g>

      {[0, 1.2, 2.4].map((d) => (
        <circle
          key={d}
          cx={C}
          cy={C}
          r={52}
          fill="none"
          stroke="#e30b5a"
          strokeOpacity="0.5"
          className="graft-ripple"
          style={{ ["--graft-delay" as string]: `${d}s` } as CSSProperties}
        />
      ))}
      <circle cx={C} cy={C} r={50} fill="#0b090a" stroke="rgb(255 255 255 / 0.12)" />
      <g className="graft-core" style={{ transformOrigin: `${C}px ${C}px` }}>
        <g transform={`translate(${C - 20} ${C - 20}) scale(1.25)`}>
          <path
            d="M2.12992 14.9388C0.82939 15.5891 0.0078125 16.9189 0.0078125 18.3734V25.6001L29.8758 10.6612C31.1763 10.0106 31.9979 8.68117 31.9979 7.22671V0L2.12992 14.9388Z"
            fill="url(#graft-orbit-mark)"
          />
          <path
            d="M22.4029 22.6336C22.4029 24.2718 21.0753 25.6003 19.4371 25.6003H12.8058L0 32.0002H29.0265C30.6638 32.0002 31.991 30.6731 31.9923 29.0353L32.0005 15.9998L24.0429 19.9798C23.038 20.4824 22.4033 21.5096 22.4033 22.6331L22.4029 22.6336Z"
            fill="url(#graft-orbit-mark)"
          />
        </g>
      </g>
    </svg>
  );
}
