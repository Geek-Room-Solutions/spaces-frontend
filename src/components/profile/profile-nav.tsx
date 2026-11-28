"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type ProfileNavItem = { id: string; label: string };

/** Section links that follow the reader: vertical in the sidebar, a scrolling pill bar on phones. */
export function ProfileNav({
  items,
  orientation = "vertical",
  className,
}: {
  items: ProfileNavItem[];
  orientation?: "vertical" | "horizontal";
  className?: string;
}) {
  const [active, setActive] = useState<string | undefined>(items[0]?.id);

  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));
    // The active section is the last one whose top has passed the upper third of the screen.
    const pick = () => {
      const line = window.innerHeight / 3;
      let current = sections[0]?.id;
      for (const el of sections) if (el.getBoundingClientRect().top <= line) current = el.id;
      const atEnd = window.innerHeight + window.scrollY >= document.body.scrollHeight - 4;
      setActive(atEnd ? sections.at(-1)?.id : current);
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => {
      window.removeEventListener("scroll", pick);
      window.removeEventListener("resize", pick);
    };
  }, [items]);

  const vertical = orientation === "vertical";
  const ref = useRef<HTMLElement>(null);

  // Keep the active pill visible in the scrolling bar without moving the page.
  useEffect(() => {
    const nav = ref.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current="location"]');
    if (vertical || !nav || !link) return;
    const target = link.offsetLeft - (nav.clientWidth - link.clientWidth) / 2;
    nav.scrollTo({ left: target, behavior: "smooth" });
  }, [active, vertical]);

  return (
    <nav
      ref={ref}
      aria-label="Profile sections"
      className={cn(
        vertical
          ? "flex flex-col gap-0.5"
          : "glass flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-full p-1",
        className,
      )}
    >
      {items.map((item) => {
        const on = item.id === active;
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            aria-current={on ? "location" : undefined}
            className={cn(
              "text-sm font-medium whitespace-nowrap transition-colors",
              vertical ? "relative rounded-xl px-3.5 py-2" : "shrink-0 rounded-full px-3.5 py-1.5",
              on
                ? vertical
                  ? "bg-ink-3 text-paper"
                  : "bg-paper text-ink"
                : "text-muted hover:text-paper hover:bg-ink-3/60",
            )}
          >
            {vertical && on ? (
              <span className="bg-orange absolute top-2 bottom-2 left-0 w-[3px] rounded-full" />
            ) : null}
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
