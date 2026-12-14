"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type Section = { key: string; id: string; label: string };

/**
 * Sticky section nav in graftcode.com's `[K]EY` style. The letters are real shortcuts: press
 * one (outside a text field, without modifiers) to jump to its section. The current section is
 * highlighted as you scroll.
 */
export function ShortcutNav({ sections }: { sections: Section[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const hit = sections.find((s) => s.key.toLowerCase() === e.key.toLowerCase());
      const el = hit && document.getElementById(hit.id);
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sections]);

  useEffect(() => {
    const els = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [sections]);

  return (
    <nav
      aria-label="Sections"
      className="glass-strong mx-auto flex w-fit max-w-full [scrollbar-width:none] gap-1 overflow-x-auto rounded-full p-1.5"
    >
      {sections.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          aria-keyshortcuts={s.key}
          className={cn(
            "graft-mono flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[11.5px] uppercase transition-colors duration-300",
            active === s.id
              ? "graft-gradient-bg text-white"
              : "text-muted hover:text-paper hover:bg-white/5",
          )}
        >
          <span className={active === s.id ? "text-white/70" : "text-orange"}>[{s.key}]</span>
          {s.label}
        </a>
      ))}
    </nav>
  );
}
