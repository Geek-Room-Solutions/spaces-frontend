"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Winter edition: snow crystals drifting over every page, and a Santa hat on the logo, until the
 * end of January 2027 (IST). Checked in the visitor's browser, so it stops by itself without a
 * deploy. The snow is off for people who ask for reduced motion, paused in background tabs, and
 * never in the way of a click.
 */
export const SNOW_ENDS_AT = Date.parse("2027-01-31T23:59:59+05:30");

/** One six-armed crystal, drawn once per colour and reused for every flake. */
function crystal(color: string, px: number) {
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const g = c.getContext("2d");
  if (!g) return c;
  const r = px * 0.44;
  g.translate(px / 2, px / 2);
  g.strokeStyle = color;
  g.lineCap = "round";
  g.lineWidth = px * 0.06;
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -r);
    // two pairs of branches along each arm
    for (const [at, len] of [
      [0.45, 0.26],
      [0.72, 0.18],
    ]) {
      g.moveTo(0, -r * at);
      g.lineTo(-r * len, -r * (at + len));
      g.moveTo(0, -r * at);
      g.lineTo(r * len, -r * (at + len));
    }
    g.stroke();
  }
  return c;
}

export function Snowfall() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || Date.now() >= SNOW_ENDS_AT) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // white on dark pages; a soft winter blue on light ones, where white would vanish
    const onDark = crystal("rgba(255,255,255,0.9)", 64);
    const onLight = crystal("rgba(110,145,195,0.8)", 64);
    const flakes = Array.from({ length: Math.round(Math.min(42, w / 34)) }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: 7 + Math.random() * 10,
      speed: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      turn: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.02,
      alpha: 0.55 + Math.random() * 0.45,
    }));

    const root = document.documentElement;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(50, now - last) / 16.7;
      last = now;
      ctx.clearRect(0, 0, w, h);
      const dark = root.classList.contains("dark") || root.dataset.theme === "dark";
      const sprite = dark ? onDark : onLight;
      for (const f of flakes) {
        f.y += f.speed * dt * (0.6 + f.size / 20);
        f.phase += 0.008 * dt;
        f.x += Math.sin(f.phase) * 0.3 * dt;
        f.turn += f.spin * dt;
        if (f.y > h + 20) {
          f.y = -20;
          f.x = Math.random() * w;
        }
        if (f.x > w + 20) f.x = -20;
        if (f.x < -20) f.x = w + 20;
        ctx.save();
        ctx.globalAlpha = f.alpha;
        ctx.translate(f.x, f.y);
        ctx.rotate(f.turn);
        ctx.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-full w-full print:hidden"
    />
  );
}

/** A Santa hat that sits on the logo's top-left corner during the winter edition. */
export function SantaHat({ className }: { className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(Date.now() < SNOW_ENDS_AT), []);
  if (!on) return null;
  return (
    <svg
      viewBox="0 0 64 52"
      aria-hidden="true"
      className={className}
      style={{ position: "absolute", pointerEvents: "none", transform: "rotate(-18deg)" }}
    >
      <path
        d="M8 40 C14 20 28 6 46 8 C52 9 56 14 58 22 C50 18 42 20 38 30 L34 40 Z"
        fill="#d62828"
      />
      <path d="M46 8 C52 9 56 14 58 22 C54 20 50 20 47 22 Z" fill="#a4161a" />
      <rect
        x="4"
        y="36"
        width="36"
        height="12"
        rx="6"
        fill="#ffffff"
        stroke="rgba(0,0,0,0.14)"
        strokeWidth="1.5"
      />
      <circle cx="58" cy="25" r="6" fill="#ffffff" stroke="rgba(0,0,0,0.14)" strokeWidth="1.5" />
    </svg>
  );
}
