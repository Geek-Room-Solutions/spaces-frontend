import { countryName } from "@/lib/countries";
import { MAP_HEIGHT, MAP_WIDTH, worldShapes } from "@/lib/console/world-map";
import { formatNumber } from "@/lib/utils";

/** Five shades of the accent, lightest to strongest. */
const SHADES = [0.18, 0.32, 0.5, 0.7, 0.92];

/**
 * Registrations by country as a shaded world map. Server-rendered SVG: no map library reaches the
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
  // Square-root scale so one big country doesn't wash everyone else out.
  const shade = (n: number) =>
    SHADES[Math.min(SHADES.length - 1, Math.floor(Math.sqrt(n / max) * SHADES.length))]!;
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
              fillOpacity={n ? shade(n) : 1}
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
          Fewer
          <span className="flex">
            {SHADES.map((o) => (
              <span
                key={o}
                className="bg-orange h-2 w-6 first:rounded-l last:rounded-r"
                style={{ opacity: o }}
              />
            ))}
          </span>
          More
          <span className="ml-auto">Hover a country for its count</span>
        </figcaption>
      ) : null}
    </figure>
  );
}

/** Ranked countries with a share bar; the event's own country can be marked. */
export function CountryList({
  counts,
  total,
  home,
  limit = 10,
}: {
  counts: { code: string | null; value: number }[];
  total: number;
  home?: string | null;
  limit?: number;
}) {
  const known = counts.filter((c) => c.code);
  const unknown = counts.find((c) => !c.code)?.value ?? 0;
  if (!known.length)
    return (
      <p className="text-muted text-sm">
        No countries yet. New registrations ask for it, and existing builders can add it to their
        profile.
      </p>
    );
  const top = known[0]!.value;
  return (
    <div>
      <ol className="space-y-2.5">
        {known.slice(0, limit).map((c) => (
          <li key={c.code} className="text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-paper truncate">
                {countryName(c.code) ?? c.code}
                {c.code === home ? (
                  <span className="text-subtle ml-1.5 text-xs">event country</span>
                ) : null}
              </span>
              <span className="text-muted shrink-0 text-xs tabular-nums">
                {formatNumber(c.value)}
                <span className="text-subtle ml-1.5">
                  {total ? Math.round((c.value / total) * 100) : 0}%
                </span>
              </span>
            </div>
            <div className="bg-ink-3 mt-1 h-1 overflow-hidden rounded-full">
              <div
                className="bg-orange h-full rounded-full"
                style={{ width: `${(c.value / top) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ol>
      {known.length > limit || unknown ? (
        <p className="text-subtle mt-3 text-xs">
          {known.length > limit ? `+${known.length - limit} more countries. ` : ""}
          {unknown ? `${formatNumber(unknown)} haven't said where they're based.` : ""}
        </p>
      ) : null}
    </div>
  );
}
