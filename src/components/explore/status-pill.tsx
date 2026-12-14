import type { EventBadge } from "@/lib/programs";
import { cn } from "@/lib/utils";

/** The status badge on event cards, over the banner. */
export function StatusPill({ badge }: { badge: EventBadge }) {
  const dot = badge.tone === "open" || badge.tone === "live";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold backdrop-blur-md",
        badge.tone === "open" && "bg-teal text-white",
        badge.tone === "live" && "bg-orange text-white",
        badge.tone === "upcoming" && "bg-white/85 text-black",
        (badge.tone === "closed" || badge.tone === "ended") && "bg-black/55 text-white",
      )}
    >
      {dot ? <span className="size-1.5 animate-pulse rounded-full bg-white" /> : null}
      {badge.label}
    </span>
  );
}
