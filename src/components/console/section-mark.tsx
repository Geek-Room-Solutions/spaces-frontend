"use client";

import { usePathname } from "next/navigation";

import { CONSOLE_NAV } from "@/components/console/sidebar";

/** The console section a pathname belongs to: its sidebar item and group. */
function useSection() {
  const pathname = usePathname();
  const m = pathname.match(/^\/organizer\/[^/]+\/events\/[^/]+\/?(.*)$/);
  if (!m) return null;
  const sub = m[1]!.replace(/\/$/, "");
  let best: { group: string; item: (typeof CONSOLE_NAV)[number]["items"][number] } | null = null;
  for (const g of CONSOLE_NAV)
    for (const item of g.items) {
      const hit =
        item.path === "" ? sub === "" : sub === item.path || sub.startsWith(`${item.path}/`);
      if (hit && (!best || item.path.length > best.item.path.length))
        best = { group: g.group, item };
    }
  return best;
}

/** The section's icon in an accent tile, beside the page title. */
export function SectionIcon() {
  const s = useSection();
  if (!s) return null;
  const { Icon } = s.item;
  return (
    <span
      aria-hidden="true"
      className="bg-orange-soft text-orange ring-orange/15 hidden size-12 shrink-0 place-items-center rounded-2xl ring-1 sm:grid"
    >
      <Icon className="size-6" strokeWidth={1.75} />
    </span>
  );
}

/** "Manage", "Content"… above the page title. */
export function SectionGroup() {
  const s = useSection();
  if (!s) return null;
  return (
    <p className="text-orange text-[11px] font-semibold tracking-[0.14em] uppercase">
      {s.group || "Overview"}
    </p>
  );
}
