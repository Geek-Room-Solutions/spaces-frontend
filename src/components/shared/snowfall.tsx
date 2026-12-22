"use client";

import { useEffect, useRef } from "react";

/**
 * Winter edition: light snow falling over every page until the end of January 2027 (IST).
 * Checked in the visitor's browser, so it stops by itself without a deploy. Off for people
 * who ask for reduced motion, paused in background tabs, and never in the way of a click.
 */
export const SNOW_ENDS_AT = Date.parse("2027-01-31T23:59:59+05:30");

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

    const flakes = Array.from({ length: Math.round(Math.min(90, w / 16)) }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.8 + Math.random() * 2.2,
      speed: 0.3 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
    }));

    const root = document.documentElement;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(50, now - last) / 16.7;
      last = now;
      ctx.clearRect(0, 0, w, h);
      // white on dark pages; a soft winter blue on light ones, where white would vanish
      const dark = root.classList.contains("dark") || root.dataset.theme === "dark";
      ctx.fillStyle = dark ? "rgba(255,255,255,0.8)" : "rgba(140,170,205,0.65)";
      ctx.beginPath();
      for (const f of flakes) {
        f.y += f.speed * f.r * 0.45 * dt;
        f.phase += 0.01 * dt;
        f.x += Math.sin(f.phase) * 0.35 * dt;
        if (f.y > h + 5) {
          f.y = -5;
          f.x = Math.random() * w;
        }
        if (f.x > w + 5) f.x = -5;
        if (f.x < -5) f.x = w + 5;
        ctx.moveTo(f.x + f.r, f.y);
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      }
      ctx.fill();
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
