"use client";

import { Moon, Sun } from "lucide-react";
import { flushSync } from "react-dom";

import { THEME_COLOR, THEME_STORAGE_KEY, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

function apply(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Private mode: the choice just won't persist.
  }
}

/**
 * Light/dark switch. Where View Transitions exist, the new theme spreads as a circle from the
 * button; otherwise (or with reduced motion) it swaps instantly. Icons swap through CSS so the
 * server render never mismatches the saved theme.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const next: Theme = document.documentElement.classList.contains("dark") ? "light" : "dark";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!document.startViewTransition || reduce) {
      apply(next);
      return;
    }

    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    const transition = document.startViewTransition(() => flushSync(() => apply(next)));
    transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        {
          duration: 650,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      className={cn(
        "text-paper hover:bg-ink-3/80 relative grid size-9 place-items-center overflow-hidden rounded-full transition-colors",
        className,
      )}
    >
      <Sun className="size-[17px] transition-all duration-500 ease-[var(--ease-spring)] dark:translate-y-6 dark:rotate-90 dark:opacity-0" />
      <Moon className="absolute size-[17px] -translate-y-6 -rotate-90 opacity-0 transition-all duration-500 ease-[var(--ease-spring)] dark:translate-y-0 dark:rotate-0 dark:opacity-100" />
    </button>
  );
}
