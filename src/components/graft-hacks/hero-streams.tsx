"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

/** Purple → pink → red, top to bottom, as in Graftcode's artwork. */
const STOPS: [number, number, number][] = [
  [203, 44, 234],
  [227, 11, 140],
  [255, 32, 72],
];

function colorAt(f: number): [number, number, number] {
  const x = Math.min(1, Math.max(0, f)) * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(x));
  const t = x - i;
  const [a, b] = [STOPS[i], STOPS[i + 1]];
  return [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * t)) as [number, number, number];
}

const rgba = ([r, g, b]: [number, number, number], a: number) => `rgba(${r},${g},${b},${a})`;

type Curve = {
  x0: number;
  y0: number;
  c1x: number;
  c2x: number;
  x1: number;
  y1: number;
  f: number;
};
type Packet = { curve: number; t: number; speed: number };

function point(c: Curve, t: number) {
  const u = 1 - t;
  // Cubic bezier with horizontal tangents at both ends.
  const x = u * u * u * c.x0 + 3 * u * u * t * c.c1x + 3 * u * t * t * c.c2x + t * t * t * c.x1;
  const y = u * u * u * c.y0 + 3 * u * u * t * c.y0 + 3 * u * t * t * c.y1 + t * t * t * c.y1;
  return { x, y };
}

/**
 * The Graft Hacks hero artwork, after Graftcode's own: three binary streams run in from the
 * left, fan out into threads and land in a flickering lattice of bits. Drawn on a canvas so it
 * stays cheap: threads and the lattice are cached offscreen, only packets and a few bit flips
 * are drawn per frame. Pauses off-screen and in hidden tabs; one still frame for reduced motion.
 */
export function HeroStreams({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cell = 13;
    let w = 0;
    let h = 0;
    let curves: Curve[] = [];
    let packets: Packet[] = [];
    let threads: HTMLCanvasElement | null = null;
    let lattice: HTMLCanvasElement | null = null;
    let latticeX = 0;
    let cols = 0;
    let rows = 0;
    let sources: { y: number; f: number }[] = [];
    let frame = 0;
    let visible = true;
    let offset = 0;

    const layout = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const narrow = w < 640;
      const sourceX = w * (narrow ? 0.18 : 0.26);
      latticeX = w * (narrow ? 0.62 : 0.66);
      const top = h * 0.1;
      const bottom = h * 0.9;
      sources = [0.3, 0.5, 0.7].map((p, i) => ({ y: h * p, f: i / 2 }));

      // Threads: each source fans to targets spread over the lattice's height.
      curves = [];
      const targets = narrow ? 26 : 44;
      sources.forEach((s) => {
        for (let j = 0; j < targets; j++) {
          const ty = top + ((bottom - top) * j) / (targets - 1);
          const span = latticeX - sourceX;
          curves.push({
            x0: sourceX,
            y0: s.y,
            c1x: sourceX + span * (0.35 + Math.random() * 0.15),
            c2x: sourceX + span * (0.45 + Math.random() * 0.2),
            x1: latticeX,
            y1: ty,
            f: s.f * 0.6 + ((ty - top) / (bottom - top)) * 0.4,
          });
        }
      });

      threads = document.createElement("canvas");
      threads.width = canvas.width;
      threads.height = canvas.height;
      const tc = threads.getContext("2d")!;
      tc.setTransform(dpr, 0, 0, dpr, 0, 0);
      tc.lineWidth = 0.7;
      for (const c of curves) {
        const g = tc.createLinearGradient(c.x0, 0, c.x1, 0);
        g.addColorStop(0, rgba(colorAt(c.f), 0.55));
        g.addColorStop(1, rgba(colorAt(c.f), 0.12));
        tc.strokeStyle = g;
        tc.beginPath();
        tc.moveTo(c.x0, c.y0);
        tc.bezierCurveTo(c.c1x, c.y0, c.c2x, c.y1, c.x1, c.y1);
        tc.stroke();
      }

      // Lattice of bits, cached; a few cells are redrawn each frame.
      cols = Math.max(4, Math.floor((w - latticeX - 8) / cell));
      rows = Math.max(4, Math.floor((bottom - top) / cell));
      lattice = document.createElement("canvas");
      lattice.width = canvas.width;
      lattice.height = canvas.height;
      const lc = lattice.getContext("2d")!;
      lc.setTransform(dpr, 0, 0, dpr, 0, 0);
      lc.font = `500 10px ui-monospace, "Fragment Mono", monospace`;
      lc.textBaseline = "top";
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) drawCell(lc, r, c, top);

      packets = Array.from({ length: narrow ? 70 : 150 }, () => ({
        curve: Math.floor(Math.random() * curves.length),
        t: Math.random(),
        speed: 0.0025 + Math.random() * 0.005,
      }));
    };

    const drawCell = (lc: CanvasRenderingContext2D, r: number, c: number, top: number) => {
      const x = latticeX + 10 + c * cell;
      const y = top + r * cell;
      lc.clearRect(x - 1, y - 1, cell, cell);
      // Denser and brighter near the threads' landing edge, fading to the right.
      const fade = 1 - (c / cols) * 0.55;
      if (Math.random() > 0.82 * fade + 0.1) return;
      const bright = Math.random() < 0.08;
      lc.fillStyle = rgba(colorAt(r / rows), (bright ? 0.95 : 0.22 + Math.random() * 0.35) * fade);
      lc.fillText(Math.random() < 0.5 ? "0" : "1", x, y);
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      if (threads) ctx.drawImage(threads, 0, 0, w, h);

      // Incoming binary streams.
      ctx.font = `500 11px ui-monospace, "Fragment Mono", monospace`;
      ctx.textBaseline = "middle";
      const sourceX = curves[0]?.x0 ?? 0;
      const step = 9;
      sources.forEach((s, i) => {
        const n = Math.ceil(sourceX / step);
        for (let k = 0; k < n; k++) {
          const x = ((k * step + offset * (1 + i * 0.15)) % (n * step)) - step;
          if (x < 0 || x > sourceX - 6) continue;
          const a = Math.pow(x / sourceX, 2.2);
          ctx.fillStyle = rgba(colorAt(s.f), 0.15 + a * 0.85);
          ctx.fillText((k * 7 + i * 3) % 5 < 2 ? "1" : "0", x, s.y);
        }
        const glow = ctx.createRadialGradient(sourceX, s.y, 0, sourceX, s.y, 26);
        glow.addColorStop(0, rgba(colorAt(s.f), 0.9));
        glow.addColorStop(1, rgba(colorAt(s.f), 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sourceX, s.y, 26, 0, Math.PI * 2);
        ctx.fill();
      });

      // Packets riding the threads.
      for (const p of packets) {
        const c = curves[p.curve];
        if (!c) continue;
        const { x, y } = point(c, p.t);
        const col = colorAt(c.f);
        ctx.fillStyle = rgba(col, 0.25);
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgba([255, 235, 245], 0.95);
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (lattice) ctx.drawImage(lattice, 0, 0, w, h);
    };

    const tick = () => {
      frame = 0;
      if (!visible || document.hidden) return;
      offset += 0.7;
      for (const p of packets) {
        p.t += p.speed;
        if (p.t > 1) {
          p.t = 0;
          p.curve = Math.floor(Math.random() * curves.length);
        }
      }
      if (lattice) {
        const lc = lattice.getContext("2d")!;
        lc.font = `500 10px ui-monospace, "Fragment Mono", monospace`;
        lc.textBaseline = "top";
        const top = h * 0.1;
        for (let k = 0; k < 18; k++) {
          drawCell(lc, Math.floor(Math.random() * rows), Math.floor(Math.random() * cols), top);
        }
      }
      draw();
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (still || frame) return;
      frame = requestAnimationFrame(tick);
    };

    layout();
    draw();
    start();

    const resize = new ResizeObserver(() => {
      layout();
      draw();
    });
    resize.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    seen.observe(canvas);
    const onVisibility = () => {
      if (!document.hidden) start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={cn("block size-full", className)} />;
}
