import { countryName } from "@/lib/countries";
import { MAP_HEIGHT, MAP_WIDTH, worldShapes } from "@/lib/console/world-map";
import { formatNumber } from "@/lib/utils";

/** One shade for every country with builders: the map shows reach, not which market is biggest. */
const SHADE = 0.45;

/**
 * Registrations by country as a world map, every country with builders in the same colour. Server-rendered SVG: no map library reaches the
 * browser. `focus` outlines a country-specific event's country.
 */
export function WorldMap({
  counts,
  focus,
}: {
  counts: { code: string | null; value: number }[];
  focus?: string | null;
}) {
  const byCode = new Map(counts.filter((c) => c.code).map((c) => [c.code!, c.value]));
  const max = Math.max(0, ...byCode.values());
  const shapes = worldShapes();
  const focused = focus ? shapes.filter((s) => s.code === focus) : [];

  return (
    <figure>
      <svg
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        role="img"
        aria-label={
          max
            ? `World map of registrations across ${byCode.size} ${byCode.size === 1 ? "country" : "countries"}`
            : "World map, no registrations with a country yet"
        }
        className="h-auto w-full"
      >
        {shapes.map((s, i) => {
          const n = s.code ? (byCode.get(s.code) ?? 0) : 0;
          const label = countryName(s.code) ?? s.name;
          return (
            <path
              key={`${s.name}-${i}`}
              d={s.d}
              className={n ? "fill-orange stroke-ink-2" : "fill-ink-3 stroke-ink-2"}
              fillOpacity={n ? SHADE : 1}
              strokeWidth={0.5}
            >
              <title>{n ? `${label}: ${formatNumber(n)}` : label}</title>
            </path>
          );
        })}
        {focused.map((s) => (
          <path
            key={`focus-${s.name}`}
            d={s.d}
            className="stroke-paper pointer-events-none fill-none"
            strokeWidth={1.25}
          />
        ))}
      </svg>
      {max ? (
        <figcaption className="text-subtle mt-3 flex items-center gap-2 text-xs">
          <span className="bg-orange h-2 w-6 rounded" style={{ opacity: SHADE }} />
          Countries with builders
          <span className="ml-auto">Hover a country for its count</span>
        </figcaption>
      ) : null}
    </figure>
  );
}

/** A country's flag emoji from its ISO code (systems without flag emoji show the letters). */
const flag = (code: string) =>
  /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(...[...code].map((ch) => 0x1f1a5 + ch.charCodeAt(0)))
    : "";

/**
 * Countries ranked: the leaders with a share bar, the rest collapsed behind "Show all" as a
 * compact two-column table. The event's own country can be marked.
 */
export function CountryList({
  counts,
  total,
  home,
  limit = 5,
}: {
  counts: { code: string | null; value: number }[];
  total: number;
  home?: string | null;
  limit?: number;
}) {
  const known = counts.filter((c): c is { code: string; value: number } => !!c.code);
  const unknown = counts.find((c) => !c.code)?.value ?? 0;
  if (!known.length)
    return (
      <p className="text-muted text-sm">
        No countries yet. New registrations ask for it, and existing builders can add it to their
        profile.
      </p>
    );
  const top = known[0]!.value;
  const pct = (n: number) => `${total ? Math.round((n / total) * 100) : 0}%`;
  const name = (c: { code: string }) => (
    <span className="text-paper flex min-w-0 items-center gap-2">
      <span aria-hidden="true" className="w-5 shrink-0 text-center text-[15px] leading-none">
        {flag(c.code)}
      </span>
      <span className="truncate" title={countryName(c.code) ?? c.code}>
        {countryName(c.code) ?? c.code}
      </span>
      {c.code === home ? <span className="text-subtle shrink-0 text-xs">event country</span> : null}
    </span>
  );
  const rest = known.slice(limit);
  return (
    <div>
      <p className="text-subtle mb-3 text-xs">
        {formatNumber(known.length)} {known.length === 1 ? "country" : "countries"}
      </p>
      <ol className="space-y-3">
        {known.slice(0, limit).map((c, i) => (
          <li key={c.code} className="text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2">
                <span className="text-subtle w-4 shrink-0 text-right font-mono text-[11px]">
                  {i + 1}
                </span>
                {name(c)}
              </span>
              <span className="text-muted shrink-0 text-xs tabular-nums">
                {formatNumber(c.value)}
                <span className="text-subtle ml-1.5 inline-block w-8 text-right">
                  {pct(c.value)}
                </span>
              </span>
            </div>
            <div className="bg-ink-3 mt-1.5 ml-6 h-1.5 overflow-hidden rounded-full">
              <div
                className="bg-orange h-full rounded-full"
                style={{ width: `${(c.value / top) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ol>
      {rest.length ? (
        <details className="group mt-4">
          <summary className="border-line text-paper hover:bg-ink-3 flex cursor-pointer list-none items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium select-none print:hidden [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Show all {known.length} countries</span>
            <span className="hidden group-open:inline">Show top {limit} only</span>
            <span
              aria-hidden="true"
              className="text-subtle transition-transform group-open:rotate-180"
            >
              ▾
            </span>
          </summary>
          <ol
            start={limit + 1}
            className="border-line mt-3 grid grid-cols-1 gap-x-6 border-t pt-3 sm:grid-cols-2 print:grid-cols-2"
          >
            {rest.map((c) => (
              <li
                key={c.code}
                className="border-line flex items-center justify-between gap-3 border-b py-1.5 text-[13px]"
              >
                {name(c)}
                <span className="text-muted shrink-0 text-xs tabular-nums">
                  {formatNumber(c.value)}
                  <span className="text-subtle ml-1.5 inline-block w-8 text-right">
                    {pct(c.value)}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </details>
      ) : null}
      {unknown ? (
        <p className="text-subtle mt-3 text-xs">
          {formatNumber(unknown)} haven&apos;t said where they&apos;re based.
        </p>
      ) : null}
    </div>
  );
}
