"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type Section = { key: string; id: string; label: string };

/**
 * Sticky section nav styled as mission-control keys. The letters are real shortcuts: press
 * one (outside a text field, without modifiers) to jump to its section. The section on screen
 * is highlighted as you scroll.
 */
export function MissionNav({ sections }: { sections: Section[] }) {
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
      className="glass-strong mx-auto flex w-fit max-w-full [scrollbar-width:none] gap-1 overflow-x-auto rounded-2xl p-1.5"
    >
      {sections.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          aria-keyshortcuts={s.key}
          className={cn(
            "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors duration-300",
            active === s.id
              ? "bg-white/[0.08] text-white"
              : "text-[#a1a1aa] hover:bg-white/[0.04] hover:text-white",
          )}
        >
          <kbd
            className={cn(
              "lp-mono grid size-5 place-items-center rounded-md border text-[10px]",
              active === s.id
                ? "border-[#8b5cf6] bg-[#8b5cf6] text-white"
                : "border-[#3f3f46] text-[#a1a1aa]",
            )}
          >
            {s.key}
          </kbd>
          {s.label}
        </a>
      ))}
    </nav>
  );
}
