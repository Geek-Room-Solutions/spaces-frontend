"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

/** Positions are fractions of the canvas, so a resize rescales the sky instead of reshuffling it. */
type Star = { x: number; y: number; z: number; r: number; tw: number; violet: boolean };
type Meteor = { x: number; y: number; vx: number; vy: number; life: number };

/**
 * Deep-space backdrop after Future AGI's artwork: stars at three depths drift slowly and
 * twinkle, a few glow violet, and now and then a shooting star crosses. Pauses off-screen and
 * in hidden tabs; draws one still frame for reduced motion.
 */
export function Starfield({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    let stars: Star[] = [];
    const meteors: Meteor[] = [];
    let frame = 0;
    let visible = true;
    let t = 0;

    const layout = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Created once: later resizes (fonts arriving, the window changing) keep the same stars.
      if (stars.length) return;
      const count = Math.min(420, Math.round((w * h) / 4200));
      stars = Array.from({ length: count }, () => {
        const z = Math.random();
        return {
          x: Math.random(),
          y: Math.random(),
          z,
          r: 0.4 + z * 1.3,
          tw: Math.random() * Math.PI * 2,
          violet: Math.random() < 0.12,
        };
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const a = 0.25 + s.z * 0.55 + Math.sin(t * (0.8 + s.z) + s.tw) * 0.25;
        ctx.fillStyle = s.violet ? `rgba(167,139,250,${a})` : `rgba(244,244,245,${a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.z > 0.92) {
          // Brightest stars get a small cross flare.
          ctx.strokeStyle = s.violet
            ? `rgba(167,139,250,${a * 0.5})`
            : `rgba(255,255,255,${a * 0.4})`;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(s.x * w - 4, s.y * h);
          ctx.lineTo(s.x * w + 4, s.y * h);
          ctx.moveTo(s.x * w, s.y * h - 4);
          ctx.lineTo(s.x * w, s.y * h + 4);
          ctx.stroke();
        }
      }
      for (const m of meteors) {
        const tail = 70;
        const g = ctx.createLinearGradient(
          m.x,
          m.y,
          m.x - m.vx * tail * 0.12,
          m.y - m.vy * tail * 0.12,
        );
        g.addColorStop(0, `rgba(237,233,254,${m.life})`);
        g.addColorStop(1, "rgba(139,92,246,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * tail * 0.12, m.y - m.vy * tail * 0.12);
        ctx.stroke();
      }
    };

    const tick = () => {
      frame = 0;
      if (!visible || document.hidden) return;
      t += 0.016;
      for (const s of stars) {
        s.x -= (0.04 + s.z * 0.12) / w;
        if (s.x < -0.01) s.x = 1.01;
      }
      if (Math.random() < 0.006 && meteors.length < 2) {
        meteors.push({
          x: w * (0.3 + Math.random() * 0.7),
          y: -10,
          vx: -6 - Math.random() * 3,
          vy: 3 + Math.random() * 2,
          life: 1,
        });
      }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life -= 0.012;
        if (m.life <= 0 || m.x < -100 || m.y > h + 100) meteors.splice(i, 1);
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
