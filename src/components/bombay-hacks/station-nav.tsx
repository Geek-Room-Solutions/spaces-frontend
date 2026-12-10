"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type Section = { key: string; id: string; label: string };

/**
 * Sticky section nav styled as local-train station boards. The letters are real shortcuts:
 * press one (outside a text field, without modifiers) to jump to its section. The section on
 * screen lights up as you scroll.
 */
export function StationNav({ sections }: { sections: Section[] }) {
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
      className="mx-auto flex w-fit max-w-full [scrollbar-width:none] gap-1 overflow-x-auto border-2 border-[#ffd400] bg-[#0e0e0e]/90 p-1 shadow-[4px_4px_0_#ff2e93] backdrop-blur-md"
    >
      {sections.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          aria-keyshortcuts={s.key}
          className={cn(
            "bh-mono flex shrink-0 items-center gap-2 px-3 py-2 text-[11.5px] transition-colors duration-200",
            active === s.id
              ? "bg-[#ffd400] text-[#0e0e0e]"
              : "text-[#fff8e1]/75 hover:bg-white/5 hover:text-[#ffd400]",
          )}
        >
          <span
            className={cn(
              "grid size-5 place-items-center rounded-full text-[10px] tracking-normal",
              active === s.id ? "bg-[#0e0e0e] text-[#ffd400]" : "bg-[#ff2e93] text-white",
            )}
          >
            {s.key}
          </span>
          {s.label}
        </a>
      ))}
    </nav>
  );
}
