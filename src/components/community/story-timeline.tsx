"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { milestones } from "@/content/story";

/**
 * The story so far as a horizontal strip: drag, swipe or use the arrows; a progress line fills
 * as you go. Snap points keep each milestone card whole.
 */
export function StoryTimeline() {
  const track = useRef<HTMLOListElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setProgress(max > 0 ? el.scrollLeft / max : 0);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const nudge = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.8, 640), behavior: "smooth" });
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div className="bg-line-strong relative h-[3px] flex-1 overflow-hidden rounded-full">
          <div
            className="bg-orange absolute inset-y-0 left-0 rounded-full"
            style={{ width: `${Math.max(6, progress * 100)}%` }}
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => nudge(-1)}
            aria-label="Earlier"
            className="surface grid size-10 place-items-center rounded-full"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => nudge(1)}
            aria-label="Later"
            className="surface grid size-10 place-items-center rounded-full"
          >
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
      <ol
        ref={track}
        className="mt-6 flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto scroll-smooth pb-4 [&::-webkit-scrollbar]:hidden"
      >
        {milestones.map((m, i) => (
          <li key={m.when + m.title} className="w-[78%] shrink-0 snap-start sm:w-[300px]">
            <article className="group surface h-full overflow-hidden rounded-[24px]">
              <div className="bg-ink-3 relative aspect-[16/10] overflow-hidden">
                <Image
                  src={m.image}
                  alt={m.title}
                  fill
                  sizes="300px"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                />
                <span className="absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-1 font-mono text-[11px] text-white backdrop-blur-md">
                  {String(i + 1).padStart(2, "0")} · {m.when}
                </span>
              </div>
              <div className="p-5">
                <p className="text-paper text-[17px] font-semibold tracking-tight">{m.title}</p>
                <p className="text-muted mt-1 text-[14px] leading-relaxed">{m.text}</p>
              </div>
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
