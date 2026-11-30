"use client";

import { Moon, Sun } from "lucide-react";

import { CONSOLE_THEME_COOKIE } from "@/lib/console-theme";

/**
 * Light/dark switch for the organizer console. Swaps the class on the console wrapper at once
 * and remembers the choice in a cookie, so the next page renders in it with no flash.
 */
export function ConsoleThemeToggle() {
  const toggle = () => {
    const root = document.querySelector<HTMLElement>("[data-console]");
    if (!root) return;
    const next = root.classList.contains("dark") ? "light" : "dark";
    root.classList.toggle("dark", next === "dark");
    root.classList.toggle("light", next === "light");
    document.cookie = `${CONSOLE_THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between light and dark"
      title="Light / dark"
      className="text-muted hover:text-paper hover:bg-ink-3 grid size-9 place-items-center rounded-xl transition-colors"
    >
      {/* Icons follow the wrapper's class through CSS, so nothing re-renders. */}
      <Sun className="size-[18px] in-[.light]:hidden" />
      <Moon className="hidden size-[18px] in-[.light]:block" />
    </button>
  );
}
