import "server-only";

import { geoEqualEarth, geoPath } from "d3-geo";
import type { FeatureCollection, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-110m.json" with { type: "json" };

import { COUNTRIES } from "@/lib/countries";

/** Names the map data spells differently from our country list. */
const ALIASES: Record<string, string> = {
  "United States of America": "US",
  "Dem. Rep. Congo": "CD",
  "Dominican Rep.": "DO",
  "Central African Rep.": "CF",
  "Eq. Guinea": "GQ",
  eSwatini: "SZ",
  Turkey: "TR",
  "Solomon Is.": "SB",
  "Bosnia and Herz.": "BA",
  Macedonia: "MK",
  "S. Sudan": "SS",
};

const CODE_BY_NAME = new Map<string, string>([
  ...COUNTRIES.map(([code, name]) => [name, code] as [string, string]),
  ...Object.entries(ALIASES),
]);

export const MAP_WIDTH = 960;
export const MAP_HEIGHT = 470;

export type MapShape = {
  /** ISO alpha-2, or null for territories we don't track (Greenland, W. Sahara…). */
  code: string | null;
  name: string;
  d: string;
  /** Label point for bubbles, in map coordinates. */
  center: [number, number];
};

let cached: MapShape[] | null = null;

/** Country outlines as SVG paths (Equal Earth projection, Antarctica left out). Built once. */
export function worldShapes(): MapShape[] {
  if (cached) return cached;
  const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
  const all = feature(topo, topo.objects.countries) as FeatureCollection<
    Geometry,
    { name: string }
  >;
  const land = {
    ...all,
    features: all.features.filter((f) => f.properties.name !== "Antarctica"),
  };
  const projection = geoEqualEarth().fitSize([MAP_WIDTH, MAP_HEIGHT], land);
  const path = geoPath(projection);
  cached = land.features.map((f) => {
    const [x, y] = path.centroid(f);
    return {
      code: CODE_BY_NAME.get(f.properties.name) ?? null,
      name: f.properties.name,
      d: path(f) ?? "",
      center: [Math.round(x * 10) / 10, Math.round(y * 10) / 10],
    };
  });
  return cached;
}
