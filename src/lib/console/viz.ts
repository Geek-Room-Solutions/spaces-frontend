/** One slice of a part-to-whole chart (see Donut in components/console/viz). */
export type Slice = { label: string; value: number; color?: string };

/**
 * Keeps the biggest `max - 1` slices and folds the rest into "Other", so a chart never needs
 * more colours than the palette has. Plain function: safe on the server and the client.
 */
export function foldSlices(slices: Slice[], max = 5): Slice[] {
  const sorted = [...slices].sort((a, b) => b.value - a.value);
  if (sorted.length <= max) return sorted;
  const rest = sorted.slice(max - 1).reduce((n, s) => n + s.value, 0);
  return [...sorted.slice(0, max - 1), { label: "Other", value: rest, color: "var(--viz-muted)" }];
}
