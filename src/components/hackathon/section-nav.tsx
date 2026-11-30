"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type SectionLink = { id: string; label: string };

/**
 * Glass tab bar (the page makes it sticky under the navbar island). Highlights the section in
 * view and keeps the active tab scrolled into sight on narrow screens.
 */
export function SectionNav({ sections }: { sections: SectionLink[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      // Active = last main-column section whose top has scrolled past the sticky bars.
      let current = sections[0]?.id;
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.closest("aside") === null && el.getBoundingClientRect().top <= 200)
          current = s.id;
      }
      const atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 4;
      setActive(atBottom ? sections[sections.length - 1]?.id : current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [sections]);

  // Keep the active tab in view when the bar scrolls sideways on phones.
  useEffect(() => {
    const box = list.current;
    const el = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!box || !el) return;
    box.scrollTo({
      left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2,
      behavior: "smooth",
    });
  }, [active]);

  return (
    <nav aria-label="Program sections" className="w-full">
      <ol
        ref={list}
        className="glass-strong flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-[22px] p-1.5 lg:flex-wrap lg:gap-0.5 lg:overflow-visible [&::-webkit-scrollbar]:hidden"
      >
        {sections.map((s) => (
          <li key={s.id} className="shrink-0">
            <a
              href={`#${s.id}`}
              aria-current={active === s.id ? "true" : undefined}
              className={cn(
                "block rounded-2xl px-4 py-2.5 text-[15px] font-medium tracking-tight whitespace-nowrap transition-colors duration-300 sm:px-5 lg:px-3.5 xl:px-4",
                active === s.id
                  ? "bg-paper text-ink shadow-sm"
                  : "text-paper/80 hover:bg-ink-3/70 hover:text-paper",
              )}
            >
              {s.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
