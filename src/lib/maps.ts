import "server-only";

import { geoEqualEarth, geoMercator, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import detailed from "world-atlas/countries-50m.json" with { type: "json" };
import coarse from "world-atlas/countries-110m.json" with { type: "json" };

/**
 * SVG map data for the marketing pages, computed on the server so the browser only receives
 * path strings and points (no map library or atlas in the bundle).
 */

type Countries = FeatureCollection<Geometry, { name: string }>;

function countries(topo: unknown): Countries {
  const t = topo as Topology<{ countries: GeometryCollection<{ name: string }> }>;
  return feature(t, t.objects.countries) as Countries;
}

export type IndiaMap = {
  width: number;
  height: number;
  outline: string;
  points: { x: number; y: number }[];
};

/** India's outline with the given [lon, lat] points projected onto it. */
export function indiaMap(
  coords: readonly (readonly [number, number])[],
  width = 420,
  height = 480,
): IndiaMap {
  const all = countries(detailed);
  const india = all.features.find((f) => f.properties.name === "India") as Feature<Geometry>;
  const projection = geoMercator().fitSize([width, height], india);
  const path = geoPath(projection);
  return {
    width,
    height,
    outline: path(india) ?? "",
    points: coords.map(([lon, lat]) => {
      const [x, y] = projection([lon, lat]) ?? [0, 0];
      return { x, y };
    }),
  };
}

export type WorldMap = {
  width: number;
  height: number;
  countries: string[];
  points: { x: number; y: number }[];
};

/** World outlines (no Antarctica) with the given [lon, lat] points projected onto them. */
export function worldMap(
  coords: readonly (readonly [number, number])[],
  width = 720,
  height = 360,
): WorldMap {
  const all = countries(coarse);
  const land = { ...all, features: all.features.filter((f) => f.properties.name !== "Antarctica") };
  const projection = geoEqualEarth().fitSize([width, height], land);
  const path = geoPath(projection);
  return {
    width,
    height,
    countries: land.features.map((f) => path(f) ?? "").filter(Boolean),
    points: coords.map(([lon, lat]) => {
      const [x, y] = projection([lon, lat]) ?? [0, 0];
      return { x, y };
    }),
  };
}
