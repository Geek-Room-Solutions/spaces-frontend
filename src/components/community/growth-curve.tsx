"use client";

import { useEffect, useRef, useState } from "react";

import "../motion/motion.css";

/**
 * Geek Room's growth as a curve that draws itself: from a group chat in 2023, past 30,000
 * members in May 2024, to 150K+ builders today. Only published milestones are marked; the line
 * between them is a smooth guide, not data.
 */
export function GrowthCurve() {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOn(true), {
      threshold: 0.3,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const d = "M20 230 C90 228 130 214 175 190 S290 120 360 92 S470 40 540 26";
  const marks = [
    { x: 20, y: 230, label: "2023", sub: "A WhatsApp group", d: "0.2s" },
    { x: 175, y: 190, label: "May 2024", sub: "30,000 members", d: "1.1s" },
    { x: 360, y: 92, label: "2025", sub: "Going global", d: "1.9s" },
    { x: 540, y: 26, label: "Today", sub: "150K+ builders", d: "2.6s" },
  ];

  return (
    <div
      ref={box}
      className="dark bg-ink relative overflow-hidden rounded-[28px] border border-white/10 p-4 sm:p-6"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(60%_80%_at_90%_10%,rgb(255_90_31/0.25),transparent_70%),radial-gradient(50%_60%_at_0%_100%,rgb(25_179_191/0.16),transparent_70%)]"
      />
      <svg
        viewBox="0 0 560 260"
        className="relative w-full"
        role="img"
        aria-label="Geek Room grew from a WhatsApp group in 2023 to 150K+ builders today"
      >
        <defs>
          <linearGradient id="gc-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#19b3bf" />
            <stop offset="1" stopColor="#ff5a1f" />
          </linearGradient>
          <linearGradient id="gc-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff5a1f" stopOpacity="0.28" />
            <stop offset="1" stopColor="#ff5a1f" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[60, 120, 180, 240].map((y) => (
          <line key={y} x1="0" x2="560" y1={y} y2={y} stroke="rgb(255 255 255 / 0.06)" />
        ))}
        {on ? (
          <>
            <path
              d={`${d} L540 260 L20 260 Z`}
              fill="url(#gc-area)"
              className="mo-fade"
              style={{ ["--d" as string]: "1.4s" }}
            />
            <path
              d={d}
              fill="none"
              stroke="url(#gc-line)"
              strokeWidth="4"
              strokeLinecap="round"
              pathLength={100}
              className="mo-draw"
              style={{ ["--dur" as string]: "2.8s" }}
            />
            {marks.map((m) => (
              <g key={m.label} className="mo-pop" style={{ ["--d" as string]: m.d }}>
                <circle cx={m.x} cy={m.y} r="6" fill="#fff" stroke="#ff5a1f" strokeWidth="3" />
                <circle
                  cx={m.x}
                  cy={m.y}
                  r="6"
                  fill="none"
                  stroke="#ff5a1f"
                  className="mo-ping"
                  style={{ ["--d" as string]: m.d }}
                />
                <text
                  x={m.x + (m.x > 480 ? -10 : 10)}
                  y={m.y - 14}
                  textAnchor={m.x > 480 ? "end" : "start"}
                  fill="#fff"
                  fontSize="13"
                  fontWeight="600"
                >
                  {m.label}
                </text>
                <text
                  x={m.x + (m.x > 480 ? -10 : 10)}
                  y={m.y + 2}
                  textAnchor={m.x > 480 ? "end" : "start"}
                  fill="rgb(255 255 255 / 0.6)"
                  fontSize="11"
                >
                  {m.sub}
                </text>
              </g>
            ))}
          </>
        ) : null}
      </svg>
    </div>
  );
}
