"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type MarqueeProps = {
  /** `<li>` items for one pass of the loop. */
  children: ReactNode;
  /** Seconds for one pass. */
  duration?: number;
  reverse?: boolean;
  /** Space between items and between passes (any CSS length). */
  gap?: string;
  /** Fade the ends into the background. */
  fade?: boolean;
  className?: string;
  listClassName?: string;
};

/**
 * Endless horizontal ticker that never shows a gap. It renders as many copies of the items as
 * the width needs (ultra-wide screens and zoomed-out pages need more than two) and moves by
 * exactly one copy, so the loop is seamless. Extra copies are hidden from assistive tech.
 */
export function Marquee({
  children,
  duration = 50,
  reverse,
  gap = "3rem",
  fade = true,
  className,
  listClassName,
}: MarqueeProps) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLUListElement>(null);
  const [copies, setCopies] = useState(2);
  const [shift, setShift] = useState<number | null>(null);

  useEffect(() => {
    const frame = box.current;
    const set = first.current;
    if (!frame || !set) return;
    const measure = () => {
      const setWidth = set.offsetWidth;
      if (!setWidth) return;
      setShift(setWidth);
      setCopies(Math.max(2, Math.ceil(frame.offsetWidth / setWidth) + 1));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(set);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={box}
      className={cn(
        "group/marquee flex overflow-hidden",
        fade && "[mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]",
        className,
      )}
    >
      <div
        className="flex w-max shrink-0 animate-[marquee-pass_var(--marquee-duration)_linear_infinite] group-hover/marquee:[animation-play-state:paused]"
        style={
          {
            "--marquee-duration": `${duration}s`,
            "--marquee-shift": shift ? `${shift}px` : "50%",
            animationDirection: reverse ? "reverse" : undefined,
          } as CSSProperties
        }
      >
        {Array.from({ length: copies }, (_, i) => (
          <ul
            key={i}
            ref={i === 0 ? first : undefined}
            aria-hidden={i > 0 || undefined}
            inert={i > 0}
            className={cn("flex shrink-0 items-center", listClassName)}
            style={{ gap, paddingRight: gap }}
          >
            {children}
          </ul>
        ))}
      </div>
    </div>
  );
}
