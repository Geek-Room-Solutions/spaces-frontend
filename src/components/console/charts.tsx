/** Percentage ring, flat SVG. */
export function Ring({ value, label }: { value: number; label: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <svg
      viewBox="0 0 64 64"
      className="size-16 -rotate-90"
      role="img"
      aria-label={`${label}: ${pct}%`}
    >
      <circle cx="32" cy="32" r={r} fill="none" stroke="var(--color-ink-4)" strokeWidth="8" />
      {pct > 0 ? (
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="var(--color-orange)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * c} ${c}`}
        />
      ) : null}
    </svg>
  );
}

/** Daily bars with a few date labels underneath. */
export function BarSeries({ data }: { data: { day: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div>
      <div className="flex h-40 items-end gap-1" role="img" aria-label="Registrations per day">
        {data.map((d) => (
          <div key={d.day} className="group relative flex-1">
            <div
              className="bg-orange/80 group-hover:bg-orange min-h-[2px] rounded-t-sm transition-colors"
              style={{ height: `${(d.value / max) * 160}px` }}
            />
            <span className="bg-paper text-ink pointer-events-none absolute -top-8 left-1/2 hidden -translate-x-1/2 rounded px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap group-hover:block">
              {d.day.slice(5)} · {d.value}
            </span>
          </div>
        ))}
      </div>
      <div className="text-subtle mt-2 flex justify-between font-mono text-[10px]">
        <span>{data[0]?.day.slice(5)}</span>
        <span>{data[Math.floor(data.length / 2)]?.day.slice(5)}</span>
        <span>{data.at(-1)?.day.slice(5)}</span>
      </div>
    </div>
  );
}

/** Horizontal bars for categorical breakdowns. */
export function HBars({
  rows,
  empty = "No data yet",
}: {
  rows: { key: string; value: number }[];
  empty?: string;
}) {
  if (!rows.length) return <p className="text-subtle text-sm">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-paper truncate capitalize">{r.key}</span>
            <span className="text-subtle font-mono text-xs">{r.value}</span>
          </div>
          <div className="bg-ink-3 mt-1.5 h-1.5 overflow-hidden rounded-full">
            <div
              className="bg-orange h-full rounded-full"
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Funnel bars. Each step shows its share of `base` (e.g. registered builders), since later
 * steps aren't strict subsets of each other (solo builders skip teams, winners may not
 * have been shortlisted).
 */
export function Funnel({
  steps,
  base,
}: {
  steps: { label: string; value: number }[];
  /** Index of the step percentages are relative to. */
  base: number;
}) {
  const top = Math.max(1, ...steps.map((s) => s.value));
  const of = steps[base]?.value ?? 0;
  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => {
        const rate = i > base && of ? Math.round((s.value / of) * 100) : null;
        return (
          <li key={s.label} className="grid grid-cols-[9rem_1fr_4rem] items-center gap-3 text-sm">
            <span className="text-muted truncate">{s.label}</span>
            <span className="bg-ink-3 relative h-7 overflow-hidden rounded-lg">
              <span
                className="bg-orange/80 absolute inset-y-0 left-0 rounded-lg"
                style={{ width: `${Math.max(1, (s.value / top) * 100)}%` }}
              />
              <span className="text-paper relative px-2.5 font-mono text-xs leading-7">
                {s.value.toLocaleString("en-IN")}
              </span>
            </span>
            <span className="text-subtle text-right font-mono text-[11px]">
              {rate === null ? "" : `${rate}%`}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
