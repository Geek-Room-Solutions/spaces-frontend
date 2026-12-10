import * as THREE from "three";

import { smooth } from "./tour-kit";

/**
 * The road the auto drives, north from Colaba with the Arabian Sea on its left (west) and the
 * city on its right, as on Bombay's western seafront. Positions are in metres along the road
 * (`s`); the scroll ride covers `LEAD`…`LEAD + RIDE`, with road before and after it so the
 * camera never looks past the end of the world.
 *
 * When the tour includes the Sea Link, the land opens into a bay there and the road climbs
 * onto the bridge deck, so the bridge joins two shores instead of floating in the sea.
 */

export const ROAD_HALF = 3.6;
/** Lateral offset of the sea wall (negative = west, the sea side). */
export const COAST = -9;
/** Lateral offset of the Western line's tracks, on the city side. */
export const TRACK = 44;
export const LEAD = 60;
export const RIDE = 430;

/** Half the bay's width along the road, the deck height and its approach ramps. */
export const BAY_HALF = 34;
export const DECK_Y = 4.6;
const DECK_FLAT = 30;
const RAMP = 28;

export type Frame = { pos: THREE.Vector3; tan: THREE.Vector3; side: THREE.Vector3 };
export type Route = ReturnType<typeof createRoute>;

const CONTROL: [number, number][] = [
  [0, 140],
  [1, 80],
  [0, 30],
  [3, -10],
  [8, -55],
  [1, -105],
  [6, -150],
  [-3, -200],
  [-8, -245],
  [1, -295],
  [-1, -340],
  [5, -390],
  [0, -440],
  [-4, -490],
  [2, -550],
  [0, -620],
  [-3, -700],
];

/** Builds the road; `bay` is the Sea Link's position along it, if the tour stops there. */
export function createRoute(bay: number | null) {
  const curve = new THREE.CatmullRomCurve3(
    CONTROL.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    "centripetal",
  );
  const length = curve.getLength();
  const n = Math.ceil(length);
  const step = length / n;
  const pts = curve.getSpacedPoints(n);
  const xs = Float32Array.from(pts, (p) => p.x);
  const zs = Float32Array.from(pts, (p) => p.z);

  /** Road height: 0 on land, rising onto the bridge deck over the bay. */
  const elevation = (s: number) => {
    if (bay === null) return 0;
    const d = Math.abs(s - bay);
    return DECK_Y * (1 - smooth(DECK_FLAT, DECK_FLAT + RAMP, d));
  };
  /** True where the road crosses open water. */
  const overWater = (s: number) => bay !== null && Math.abs(s - bay) < BAY_HALF;
  /** True where the road is lifted off the ground (deck or ramps). */
  const raised = (s: number) => elevation(s) > 0.02;

  const up = new THREE.Vector3(0, 1, 0);

  /** Writes the road's centre, heading and right-hand side at `s` into the given vectors. */
  const sample = (s: number, pos: THREE.Vector3, tan: THREE.Vector3, side: THREE.Vector3) => {
    const c = Math.min(length, Math.max(0, s)) / step;
    const i = Math.min(n - 1, Math.floor(c));
    const f = c - i;
    const x = xs[i] + (xs[i + 1] - xs[i]) * f;
    const z = zs[i] + (zs[i + 1] - zs[i]) * f;
    pos.set(x, elevation(s), z);
    const dy = (elevation(s + 0.5) - elevation(s - 0.5)) / 1;
    tan.set(xs[i + 1] - xs[i], dy * step, zs[i + 1] - zs[i]).normalize();
    side.set(-tan.z, 0, tan.x).normalize(); // driver's right
    return pos;
  };

  const frame = (s: number): Frame => {
    const f = { pos: new THREE.Vector3(), tan: new THREE.Vector3(), side: new THREE.Vector3() };
    sample(s, f.pos, f.tan, f.side);
    return f;
  };

  /** A point beside the road: `lateral` metres to the right (negative = sea side). */
  const beside = (s: number, lateral: number, y = 0) => {
    const f = frame(s);
    return new THREE.Vector3(f.pos.x + f.side.x * lateral, y, f.pos.z + f.side.z * lateral);
  };

  /** The z range (south edge, north edge) the bay's water covers, if any. */
  const bayZ = () => {
    if (bay === null) return null;
    return { south: frame(bay - BAY_HALF).pos.z, north: frame(bay + BAY_HALF).pos.z };
  };

  return {
    length,
    bay,
    up,
    elevation,
    overWater,
    raised,
    sample,
    frame,
    beside,
    bayZ,
    /** Ride progress (0–1) to a position along the road. */
    rideAt: (t: number) => LEAD + t * RIDE,
  };
}

/**
 * A strip that follows the road between two edges, each given as (lateral offset, absolute
 * height) at every `s`. Used for the asphalt, kerbs, walls, the deck and the rails.
 */
export function ribbon(
  route: Route,
  s0: number,
  s1: number,
  edgeA: (s: number) => [number, number],
  edgeB: (s: number) => [number, number],
  opts: { step?: number; uvLength?: number } = {},
) {
  const step = opts.step ?? 2;
  const n = Math.max(1, Math.ceil((s1 - s0) / step));
  const verts: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const pos = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    route.sample(s, pos, tan, side);
    const [la, ya] = edgeA(s);
    const [lb, yb] = edgeB(s);
    verts.push(
      pos.x + side.x * la,
      ya,
      pos.z + side.z * la,
      pos.x + side.x * lb,
      yb,
      pos.z + side.z * lb,
    );
    const u = opts.uvLength ? (s - s0) / opts.uvLength : i / n;
    uvs.push(u, 0, u, 1);
    if (i < n) {
      const k = i * 2;
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Splits [0, length] into stretches on land and the stretch over the bay. */
export function stretches(route: Route) {
  if (route.bay === null) return { land: [[0, route.length]] as [number, number][], bay: null };
  const a = route.bay - BAY_HALF;
  const b = route.bay + BAY_HALF;
  return {
    land: [
      [0, a],
      [b, route.length],
    ] as [number, number][],
    bay: [a, b] as [number, number],
  };
}
