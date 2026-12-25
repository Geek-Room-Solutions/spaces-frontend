"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import type { DashboardTab } from "@/lib/api/registrations";
import { cn } from "@/lib/utils";

import { DASHBOARD_TABS } from "./tabs";

/**
 * Glass tab bar for the program dashboard, the same island as the program page's section nav.
 * Each tab is its own URL; the active one stays scrolled into view on narrow screens.
 */
export function DashboardTabs({ slug, active }: { slug: string; active: DashboardTab }) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const box = list.current;
    const el = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !el) return;
    box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2 });
  }, [active]);

  return (
    <nav aria-label="Dashboard sections" className="w-full">
      <ol
        ref={list}
        className="glass-strong flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-[22px] p-1.5 [&::-webkit-scrollbar]:hidden"
      >
        {DASHBOARD_TABS.map(({ id, label, Icon }) => (
          <li key={id} className="shrink-0">
            <Link
              href={`/dashboard/${slug}?tab=${id}`}
              prefetch={false}
              scroll={false}
              aria-current={active === id ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-2xl px-4 py-2.5 text-[15px] font-medium tracking-tight whitespace-nowrap transition-colors duration-300",
                active === id
                  ? "bg-paper text-ink shadow-sm"
                  : "text-paper/80 hover:bg-ink-3/70 hover:text-paper",
              )}
            >
              <Icon className="size-4 shrink-0" />
              {label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
