import { cn } from "@/lib/utils";

/** Track for an Apple-style segmented control; scrolls sideways on small screens. */
export const segmentTrack =
  "bg-ink-3/80 flex w-full max-w-full min-w-0 [scrollbar-width:none] gap-0.5 overflow-x-auto rounded-full p-1 sm:w-auto [&::-webkit-scrollbar]:hidden";

export function segmentItem(active: boolean) {
  return cn(
    "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium tracking-tight whitespace-nowrap transition-[background-color,color,box-shadow] duration-300",
    active
      ? "bg-ink-2 text-paper shadow-[0_1px_2px_rgb(0_0_0/0.08),0_4px_12px_-4px_rgb(0_0_0/0.18)]"
      : "text-muted hover:text-paper",
  );
}

/** Small count next to a segment label. */
export function SegmentCount({ value, active }: { value: number; active: boolean }) {
  return (
    <span
      className={cn(
        "min-w-5 rounded-full px-1.5 text-center text-[11px] leading-[18px] tabular-nums",
        active ? "bg-orange-soft text-orange" : "bg-ink-4/70 text-subtle",
      )}
    >
      {value}
    </span>
  );
}
