"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Horizontal, snap-scrolling row of cards with arrow buttons. */
export function EventSlider({
  children,
  label,
  arrows = true,
}: {
  children: ReactNode;
  label: string;
  arrows?: boolean;
}) {
  const track = useRef<HTMLUListElement>(null);
  const scroll = (dir: 1 | -1) =>
    track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <div className="relative">
      <div className={cn("absolute -top-11 right-0 hidden gap-2", arrows && "sm:flex")}>
        {([-1, 1] as const).map((dir) => (
          <button
            key={dir}
            type="button"
            onClick={() => scroll(dir)}
            aria-label={dir === 1 ? "Next events" : "Previous events"}
            className="border-line-strong text-muted hover:text-paper hover:border-paper grid size-8 place-items-center rounded-full border transition-colors"
          >
            {dir === 1 ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          </button>
        ))}
      </div>
      <ul
        ref={track}
        aria-label={label}
        className="flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto pb-2 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
    </div>
  );
}
