"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

import type { Slice } from "@/lib/console/viz";
import { cn, formatNumber } from "@/lib/utils";

/** Series colours in fixed order (see --viz-* in globals.css). Never cycled past the end. */
export const VIZ = ["var(--viz-1)", "var(--viz-2)", "var(--viz-3)", "var(--viz-4)", "var(--viz-5)"];

const pct = (n: number, of: number) => (of ? Math.round((n / of) * 1000) / 10 : 0);

/* ------------------------------------------------------------------ Donut */

export type { Slice };

/**
 * Ring chart for a part-to-whole split (≤ 5 slices; fold the rest into "Other" first).
 * Hovering a slice or its legend row shows it in the centre; the legend always carries the
 * numbers, so identity never rests on colour alone.
 */
export function Donut({
  slices,
  centerLabel,
  size = 176,
}: {
  slices: Slice[];
  /** Small text under the centre number (e.g. "participants"). */
  centerLabel?: string;
  size?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const total = slices.reduce((n, s) => n + s.value, 0);
  const r = 42;
  const stroke = 13;
  const c = 2 * Math.PI * r;
  // A 2-unit surface gap between slices when there is more than one.
  const visible = slices.filter((s) => s.value > 0).length;
  const gap = visible > 1 ? 1.6 : 0;
  let offset = 0;
  const arcs = slices.map((s, i) => {
    const len = total ? (s.value / total) * c : 0;
    const arc = { i, start: offset, len: Math.max(0, len - gap) };
    offset += len;
    return arc;
  });
  const shown = active !== null ? slices[active] : null;

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-hidden="true">
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="var(--color-ink-3)"
            strokeWidth={stroke}
          />
          {total
            ? arcs.map(({ i, start, len }) =>
                len > 0 ? (
                  <circle
                    key={i}
                    cx="50"
                    cy="50"
                    r={r}
                    fill="none"
                    stroke={slices[i]!.color ?? VIZ[i]}
                    strokeWidth={active === i ? stroke + 3 : stroke}
                    strokeDasharray={`${len} ${c - len}`}
                    strokeDashoffset={-start}
                    className="cursor-pointer transition-[stroke-width,opacity] duration-150"
                    opacity={active === null || active === i ? 1 : 0.35}
                    onMouseEnter={() => setActive(i)}
                    onMouseLeave={() => setActive(null)}
                  />
                ) : null,
              )
            : null}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-paper text-2xl font-semibold tracking-[-0.03em] tabular-nums">
              {shown ? `${pct(shown.value, total)}%` : formatNumber(total)}
            </p>
            <p className="text-subtle max-w-[7rem] truncate text-[11px]">
              {shown ? shown.label : (centerLabel ?? "total")}
            </p>
          </div>
        </div>
      </div>
      <ul className="w-full space-y-1.5 text-sm">
        {slices.map((s, i) => (
          <li
            key={s.label}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-1 transition-colors",
              active === i && "bg-ink-3/70",
            )}
          >
            <span
              className="size-2.5 shrink-0 rounded-[3px]"
              style={{ background: s.color ?? VIZ[i] }}
            />
            <span className="text-muted flex-1 truncate">{s.label}</span>
            <span className="text-paper font-mono text-xs tabular-nums">
              {formatNumber(s.value)}
            </span>
            <span className="text-subtle w-12 text-right font-mono text-xs tabular-nums">
              {pct(s.value, total)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------- Timeline */

/** One line of a timeline: which numeric field of each day it plots. */
export type TimelineSeries<K extends string> = { key: K; label: string; color: string };
type Day<K extends string> = { day: string } & Record<K, number>;

const ACTIVITY = [
  { key: "participants", label: "Participants", color: VIZ[0]! },
  { key: "teams", label: "Teams", color: VIZ[1]! },
  { key: "submissions", label: "Submissions", color: VIZ[2]! },
] as const;
type ActivityKey = (typeof ACTIVITY)[number]["key"];

const short = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** Rounded "nice" axis max and step for counts. */
function niceScale(max: number) {
  if (max <= 4) return { top: 4, step: 1 };
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  return { top: Math.ceil(max / step) * step, step };
}

/** Smooth path through points (monotone-ish cubic, no overshoot below zero). */
function smooth(points: [number, number][]) {
  if (!points.length) return "";
  let d = `M${points[0]![0]},${points[0]![1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!;
    const [x1, y1] = points[i]!;
    const mx = (x0 + x1) / 2;
    d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  return d;
}

/**
 * New participants, teams and submissions per day, as soft areas with a crosshair tooltip.
 * The tabs show one series or all three on the same axis (they're all daily counts).
 */
export function ActivityTimeline({
  data,
  teams = true,
}: {
  data: Day<ActivityKey>[];
  teams?: boolean;
}) {
  return (
    <Timeline
      data={data}
      series={ACTIVITY.filter((s) => teams || s.key !== "teams")}
      label="New participants, teams and submissions per day"
    />
  );
}

/**
 * Daily counts as soft areas with a crosshair tooltip, any number of series on one axis.
 * The legend totals each series; the tabs show one series or all of them.
 */
export function Timeline<K extends string>({
  data,
  series,
  label,
}: {
  data: Day<K>[];
  series: readonly TimelineSeries<K>[];
  /** Accessible name of the chart. */
  label: string;
}) {
  const [only, setOnly] = useState<K | "all">("all");
  const [hover, setHover] = useState<number | null>(null);
  const gid = useId().replace(/:/g, "");
  const shown = only === "all" ? series : series.filter((s) => s.key === only);

  // Drawn at the container's real width, so text and strokes stay their true size.
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(900);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(320, Math.round(e!.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 280;
  const pad = { l: 36, r: 12, t: 12, b: 28 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const max = Math.max(0, ...data.flatMap((d) => shown.map((s) => d[s.key])));
  const { top, step } = niceScale(max);
  const x = (i: number) => pad.l + (data.length > 1 ? (i / (data.length - 1)) * iw : iw / 2);
  const y = (v: number) => pad.t + ih - (v / top) * ih;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(3, Math.floor(W / 110))));

  const paths = useMemo(
    () =>
      shown.map((s) => {
        const pts = data.map((d, i) => [x(i), y(d[s.key])] as [number, number]);
        const line = smooth(pts);
        const area = pts.length
          ? `${line} L${pts.at(-1)![0]},${pad.t + ih} L${pts[0]![0]},${pad.t + ih} Z`
          : "";
        return { ...s, line, area };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, only, top, W],
  );

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((px - pad.l) / iw) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };
  const h = hover !== null ? data[hover] : null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-4 text-xs">
          {series.map((s) => (
            <li key={s.key} className="text-muted inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px]" style={{ background: s.color }} />
              {s.label}
              <span className="text-paper font-mono tabular-nums">
                {formatNumber(data.reduce((n, d) => n + d[s.key], 0))}
              </span>
            </li>
          ))}
        </ul>
        <div className="bg-ink-3/60 inline-flex gap-1 rounded-full p-1" role="tablist">
          {[{ key: "all", label: "All" } as const, ...series].map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={only === t.key}
              onClick={() => setOnly(t.key)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                only === t.key ? "bg-paper text-ink" : "text-muted hover:text-paper",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={box} className="relative mt-4">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full touch-none overflow-visible"
          role="img"
          aria-label={label}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            {paths.map((p) => (
              <linearGradient key={p.key} id={`${gid}-${p.key}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={p.color} stopOpacity="0.28" />
                <stop offset="100%" stopColor={p.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={pad.l}
                x2={W - pad.r}
                y1={y(t)}
                y2={y(t)}
                stroke="var(--color-line)"
                strokeWidth="1"
              />
              <text
                x={pad.l - 8}
                y={y(t)}
                dy="0.32em"
                textAnchor="end"
                className="fill-subtle font-mono text-[11px]"
              >
                {formatNumber(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) =>
            // Every few days, plus the last day unless that would crowd the one before it.
            (i % labelEvery === 0 && data.length - 1 - i >= labelEvery / 2) ||
            i === data.length - 1 ? (
              <text
                key={d.day}
                x={x(i)}
                y={H - 6}
                textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}
                className="fill-subtle font-mono text-[11px]"
              >
                {short(d.day)}
              </text>
            ) : null,
          )}
          {paths.map((p) => (
            <path key={`a-${p.key}`} d={p.area} fill={`url(#${gid}-${p.key})`} />
          ))}
          {paths.map((p) => (
            <path
              key={`l-${p.key}`}
              d={p.line}
              fill="none"
              stroke={p.color}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
          {h ? (
            <g>
              <line
                x1={x(hover!)}
                x2={x(hover!)}
                y1={pad.t}
                y2={pad.t + ih}
                stroke="var(--color-line-strong)"
                strokeDasharray="3 3"
              />
              {paths.map((p) => (
                <circle
                  key={p.key}
                  cx={x(hover!)}
                  cy={y(h[p.key])}
                  r="4.5"
                  fill={p.color}
                  stroke="var(--color-ink-2)"
                  strokeWidth="2"
                />
              ))}
            </g>
          ) : null}
        </svg>
        {h ? (
          <div
            className="border-line bg-ink-2/95 pointer-events-none absolute top-2 z-10 min-w-40 rounded-lg border px-3 py-2 text-xs shadow-lg backdrop-blur"
            style={
              hover! / Math.max(1, data.length - 1) > 0.6
                ? { right: `${100 - (x(hover!) / W) * 100 + 2}%` }
                : { left: `${(x(hover!) / W) * 100 + 2}%` }
            }
          >
            <p className="text-paper mb-1.5 font-medium">{short(h.day)}</p>
            {shown.map((s) => (
              <p key={s.key} className="flex items-center gap-2">
                <span className="size-2 rounded-[2px]" style={{ background: s.color }} />
                <span className="text-muted flex-1">{s.label}</span>
                <span className="text-paper font-mono tabular-nums">{h[s.key]}</span>
              </p>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- Columns */

/** Vertical bars (one series) with value tooltips, for ordered categories like years. */
export function Columns({
  rows,
  empty = "No data yet",
  color = VIZ[0],
}: {
  rows: { key: string; value: number }[];
  empty?: string;
  color?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  if (!rows.length) return <p className="text-subtle text-sm">{empty}</p>;
  const { top, step } = niceScale(Math.max(...rows.map((r) => r.value)));
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).reverse();
  const total = rows.reduce((n, r) => n + r.value, 0);
  return (
    <div className="flex gap-3">
      <div className="text-subtle flex h-52 flex-col justify-between pb-6 text-right font-mono text-[11px]">
        {ticks.map((t) => (
          <span key={t} className="leading-none">
            {formatNumber(t)}
          </span>
        ))}
      </div>
      <div className="relative flex-1">
        <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
          {ticks.map((t) => (
            <span key={t} className="border-line block border-t" />
          ))}
        </div>
        <div className="relative flex h-52 items-end gap-2 pb-6 sm:gap-3">
          {rows.map((r, i) => (
            <div
              key={r.key}
              className="relative flex h-full flex-1 flex-col items-center justify-end"
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
            >
              {active === i ? (
                <span className="border-line bg-ink-2 text-paper absolute -top-1 z-10 -translate-y-full rounded-md border px-2 py-1 font-mono text-[11px] whitespace-nowrap shadow">
                  {r.key}: {formatNumber(r.value)} ({pct(r.value, total)}%)
                </span>
              ) : null}
              <div
                className="w-full max-w-14 rounded-t-[4px] transition-opacity"
                style={{
                  height: `${(r.value / top) * 100}%`,
                  minHeight: r.value ? 2 : 0,
                  background: color,
                  opacity: active === null || active === i ? 1 : 0.45,
                }}
              />
              <span className="text-subtle absolute -bottom-0 translate-y-full pt-1 font-mono text-[11px]">
                {r.key}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
