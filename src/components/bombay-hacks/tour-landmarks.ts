import * as THREE from "three";

import { INK, ORANGE, PINK, Y, seeded, type Kit } from "./tour-kit";
import { COAST, DECK_Y, ROAD_HALF as W, type Route } from "./tour-route";
import type { Clearing } from "./tour-world";

/**
 * The tour's landmarks, one per stop, modelled on the real buildings: the Gateway of India
 * on its waterfront plaza with the Taj across the road, CST's Gothic domes and gables, Marine
 * Drive's Art Deco row and the Queen's Necklace across the bay, the Bandra–Worli Sea Link
 * (which the road itself crosses), the venue's towers and a cutting-chai tapri.
 *
 * Each builder returns its objects, where the camera should look from at the stop (in the
 * road's frame: metres to the right, metres ahead, metres up), and an optional animation.
 */

export type Shot = { lateral: number; along: number; height: number };
export type Landmark = {
  group: THREE.Object3D;
  /** What the camera looks at during the stop. */
  focus: THREE.Vector3;
  shot: Shot;
  update?: (time: number, dt: number) => void;
};

type Site = { lateral: number; along: number; clear: number };

/** Where each landmark stands relative to its stop, and how much room the city leaves it. */
const SITES: Record<string, Site[]> = {
  gateway: [
    { lateral: -32, along: 0, clear: 0 },
    { lateral: 36, along: 6, clear: 36 },
  ],
  cst: [{ lateral: 40, along: 0, clear: 46 }],
  marine: [
    { lateral: 20, along: -24, clear: 15 },
    { lateral: 20, along: 0, clear: 15 },
    { lateral: 20, along: 24, clear: 15 },
  ],
  sealink: [],
  venue: [{ lateral: 42, along: 0, clear: 44 }],
  tapri: [{ lateral: 9, along: 0, clear: 15 }],
};

/** How the camera frames each landmark at its stop, relative to the auto. */
const SHOTS: Record<string, Shot> = {
  gateway: { lateral: 5, along: -15, height: 4.2 },
  cst: { lateral: -7, along: -44, height: 9 },
  marine: { lateral: 2.5, along: -12, height: 3.4 },
  sealink: { lateral: -46, along: -40, height: 13 },
  // Ahead of the auto looking back, so the Sea Link's cables behind stay out of frame.
  venue: { lateral: -9, along: 26, height: 6 },
  tapri: { lateral: -1.2, along: -10, height: 2.8 },
};

/** Room the city and street furniture leave around a stop's landmark and its camera. */
export function clearingsFor(kind: string, route: Route, s: number): Clearing[] {
  const shot = SHOTS[kind] ?? SHOTS.tapri;
  const camera = route.beside(s + shot.along, shot.lateral - W / 2);
  const stop = route.beside(s, 0);
  const between = camera.clone().lerp(stop, 0.5);
  return [
    ...(SITES[kind] ?? SITES.tapri)
      .filter((site) => site.clear > 0)
      .map((site) => {
        const p = route.beside(s + site.along, site.lateral);
        return { x: p.x, z: p.z, r: site.clear };
      }),
    { x: stop.x, z: stop.z, r: 26, street: true },
    { x: camera.x, z: camera.z, r: 10, street: true },
    { x: between.x, z: between.z, r: 16, street: true },
  ];
}

export function buildLandmark(kind: string, kit: Kit, route: Route, s: number): Landmark {
  switch (kind) {
    case "gateway":
      return gateway(kit, route, s);
    case "cst":
      return cst(kit, route, s);
    case "marine":
      return marine(kit, route, s);
    case "sealink":
      return sealink(kit, route, s);
    case "venue":
      return venue(kit, route, s);
    default:
      return tapri(kit, route, s);
  }
}

/* ------------------------------------------------------------------------------------------ */
/* Helpers.                                                                                   */
/* ------------------------------------------------------------------------------------------ */

/** Stands `o` beside the road, its local +z facing the road. */
function face(o: THREE.Object3D, route: Route, s: number, lateral: number, along = 0) {
  const f = route.frame(s + along);
  const p = route.beside(s + along, lateral, 0);
  const sgn = Math.sign(lateral) || 1;
  o.position.copy(p);
  o.rotation.set(0, Math.atan2(-f.side.x * sgn, -f.side.z * sgn), 0);
  return o;
}

/** A square beam between two points. */
function beam(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, w: number, m: THREE.Material) {
  const len = a.distanceTo(b);
  const o = kit.mesh(kit.box(w, 1, w), m);
  o.scale.y = len;
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return o;
}

/** An onion dome with a finial, Indo-Saracenic style. */
function onion(kit: Kit, r: number, m: THREE.Material) {
  const pts = [
    [0, 0],
    [0.78, 0],
    [0.95, 0.3],
    [1.0, 0.65],
    [0.88, 1.05],
    [0.6, 1.45],
    [0.28, 1.8],
    [0.1, 2.0],
    [0, 2.2],
  ].map(([x, y]) => new THREE.Vector2(x * r, y * r));
  const g = new THREE.Group();
  g.add(
    kit.mesh(
      kit.geo(`onion:${r}`, () => new THREE.LatheGeometry(pts, 16)),
      m,
    ),
  );
  const finial = kit.mesh(kit.cylinder(0.03 * r + 0.02, 0.05 * r + 0.03, 0.7 * r, 6), m);
  finial.position.y = 2.45 * r;
  g.add(finial);
  return g;
}

/** A pointed (Gothic) arch outline, for window panes and openings. */
function pointedArch(w: number, h: number) {
  const s = new THREE.Shape();
  const spring = h - w * 0.75;
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, spring);
  s.quadraticCurveTo(w / 2, spring + w * 0.55, 0, h);
  s.quadraticCurveTo(-w / 2, spring + w * 0.55, -w / 2, spring);
  s.closePath();
  return s;
}

/** A block with a pointed arch through it, extruded front to back. Faces +z. */
function archBlock(
  kit: Kit,
  w: number,
  h: number,
  d: number,
  aw: number,
  ah: number,
  holes: THREE.Path[] = [],
) {
  const s = new THREE.Shape();
  const spring = ah - aw * 0.62;
  s.moveTo(-w / 2, 0);
  s.lineTo(-aw / 2, 0);
  s.lineTo(-aw / 2, spring);
  s.quadraticCurveTo(-aw / 2, spring + aw * 0.5, 0, ah);
  s.quadraticCurveTo(aw / 2, spring + aw * 0.5, aw / 2, spring);
  s.lineTo(aw / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  s.closePath();
  s.holes.push(...holes);
  const g = kit.keep(
    new THREE.ExtrudeGeometry(s, {
      depth: d,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.12,
      bevelSegments: 1,
      curveSegments: 10,
    }),
  );
  g.translate(0, 0, -d / 2);
  return g;
}

function archHole(cx: number, y: number, w: number, h: number) {
  const p = new THREE.Path();
  const spring = y + h - w * 0.7;
  p.moveTo(cx - w / 2, y);
  p.lineTo(cx - w / 2, spring);
  p.quadraticCurveTo(cx - w / 2, spring + w * 0.55, cx, y + h);
  p.quadraticCurveTo(cx + w / 2, spring + w * 0.55, cx + w / 2, spring);
  p.lineTo(cx + w / 2, y);
  p.closePath();
  return p;
}

/** Coloured floodlight washing up a wall: an additive glow fading toward the top. */
function wash(kit: Kit, w: number, h: number, color: string, opacity = 0.35) {
  const g = kit.geo(`wash:${w}:${h}`, () => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0));
  const mesh = new THREE.Mesh(g, kit.wash(color, opacity));
  mesh.userData.dynamic = true;
  return mesh;
}

/* ------------------------------------------------------------------------------------------ */
/* Gateway of India, with the Taj Mahal Palace across the road.                              */
/* ------------------------------------------------------------------------------------------ */

function gateway(kit: Kit, route: Route, s: number): Landmark {
  const root = new THREE.Group();
  const stone = kit.lambert("#f2c25a", { emissive: "#4a2e00" });
  const trim = kit.lambert("#d9a040", { emissive: "#362000" });
  const dome = kit.lambert("#ffd36a", { emissive: "#4a2e00" });

  // Apollo Bunder: the plaza runs from the sea wall out into the harbour.
  const plaza = new THREE.Group();
  const lateral = -32;
  const reach = Math.abs(lateral - COAST) + 1; // to the sea wall
  const deck = kit.mesh(kit.box(56, 3, reach + 26), kit.lambert("#5d5462"), false);
  deck.position.set(0, -1.28, (reach - 26) / 2);
  deck.receiveShadow = true;
  plaza.add(deck);
  const paving = kit.mesh(kit.box(54, 0.05, reach + 24), kit.lambert("#6e6472"), false);
  paving.position.set(0, 0.25, (reach - 26) / 2 + 0.2);
  paving.receiveShadow = true;
  plaza.add(paving);
  // Balustrade along the water.
  const rail = kit.lambert("#8b8090");
  const back = -26 + 1;
  for (const [x, z, w, d] of [
    [0, back, 54, 0.4],
    [-27, (back + reach) / 2, 0.4, reach - back],
    [27, (back + reach) / 2, 0.4, reach - back],
  ]) {
    const r = kit.mesh(kit.box(w, 1.1, d), rail);
    r.position.set(x, 0.8, z);
    plaza.add(r);
  }

  // The monument: a great central arch, the pier's niches and jharokhas, side halls, a
  // moulded cornice, crenellated parapet, four corner turrets and the low central dome.
  const g = new THREE.Group();
  const holes = [-6.2, 6.2].flatMap((x) => [archHole(x, 1.2, 2.2, 4.2), archHole(x, 8, 2.2, 4.4)]);
  g.add(kit.mesh(archBlock(kit, 17, 17, 10, 7.4, 14.6, holes), stone));
  const plinth = kit.mesh(kit.box(30, 0.9, 13), trim);
  plinth.position.y = 0.45;
  g.add(plinth);
  for (const y of [9.4, 15.4]) {
    const band = kit.mesh(kit.box(17.6, 0.35, 10.6), trim);
    band.position.y = y;
    g.add(band);
  }
  const cornice = kit.mesh(kit.box(18.4, 0.8, 11.2), trim);
  cornice.position.y = 17.3;
  g.add(cornice);
  for (let i = 0; i < 15; i++) {
    for (const z of [-5.3, 5.3]) {
      const m = kit.mesh(kit.box(0.55, 0.9, 0.4), stone);
      m.position.set(-8.4 + i * 1.2, 18.1, z);
      g.add(m);
    }
  }
  for (const x of [-7.2, 7.2]) {
    for (const z of [-3.8, 3.8]) {
      const turret = kit.mesh(kit.cylinder(1.25, 1.35, 4.6, 8), stone);
      turret.position.set(x, 19.9, z);
      const cap = kit.mesh(kit.cylinder(1.6, 1.6, 0.35, 8), trim);
      cap.position.set(x, 22.3, z);
      const d = onion(kit, 1.35, dome);
      d.position.set(x, 22.45, z);
      g.add(turret, cap, d);
    }
  }
  const drum = kit.mesh(kit.cylinder(3.6, 3.8, 1.6, 16), stone);
  drum.position.y = 18.5;
  const cupola = kit.mesh(
    kit.geo("gw-dome", () => new THREE.SphereGeometry(3.6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
    dome,
  );
  cupola.position.y = 19.3;
  cupola.scale.y = 0.7;
  g.add(drum, cupola);
  for (const x of [-11.6, 11.6]) {
    const wing = kit.mesh(archBlock(kit, 6.2, 10.5, 8, 3, 7.2), stone);
    wing.position.x = x;
    const wingTop = kit.mesh(kit.box(6.8, 0.6, 8.6), trim);
    wingTop.position.set(x, 10.8, 0);
    const chhatri = onion(kit, 0.95, dome);
    chhatri.position.set(x + Math.sign(x) * 2.2, 11.1, 3.2);
    const chhatri2 = onion(kit, 0.95, dome);
    chhatri2.position.set(x + Math.sign(x) * 2.2, 11.1, -3.2);
    g.add(wing, wingTop, chhatri, chhatri2);
  }
  const sign = kit.sign("</> GATEWAY TO CODE", 7.2, 0.95, { bg: INK, fg: Y, font: "mono" });
  sign.position.set(0, 16.3, 5.2);
  g.add(sign);
  kit.bake(g);

  // A blinking prompt hangs in the arch.
  const prompt = kit.sign(">_", 2.4, 1.3, { bg: "transparent", fg: Y, font: "mono" });
  prompt.position.set(0, 5.2, 0);
  prompt.userData.dynamic = true;
  g.add(prompt);
  // Night floodlights.
  for (const [x, c] of [
    [-6, Y],
    [0, ORANGE],
    [6, Y],
  ] as const) {
    const w = wash(kit, 7, 16, c, 0.22);
    w.position.set(x, 0.9, 5.4);
    g.add(w);
  }
  g.position.set(0, 0.25, -8);
  plaza.add(g);

  // Ferry launches bobbing at the jetty.
  const boats: THREE.Object3D[] = [];
  const rand = seeded(11);
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Group();
    const hull = kit.mesh(kit.box(2.6, 1.2, 9), kit.lambert(i % 2 ? "#e8e2d4" : "#2f5d8a"));
    const top = kit.mesh(kit.box(2.2, 1.6, 4.5), kit.lambert("#f1ece0"));
    top.position.set(0, 1.3, -0.8);
    const stripe = kit.mesh(kit.box(2.62, 0.25, 9.02), kit.basic(i % 2 ? PINK : Y));
    stripe.position.y = 0.35;
    const lamp = new THREE.Mesh(kit.sphere(0.18), kit.basic("#fff1c4"));
    lamp.position.set(0, 2.3, -0.8);
    b.add(hull, top, stripe, lamp);
    b.position.set(-22 + i * 11 + rand() * 3, -0.4, -34 - rand() * 10);
    b.rotation.y = (rand() - 0.5) * 0.8;
    plaza.add(b);
    boats.push(b);
  }
  face(plaza, route, s, lateral);
  root.add(plaza);

  // The Taj Mahal Palace, across the road: cream and stone with red domes.
  const taj = new THREE.Group();
  const tajWall = kit.facade("#d8c3a0", { cell: [3, 3.6], lit: 0.6, strength: 1.1 });
  const red = kit.lambert("#d84a2a", { emissive: "#2a0800" });
  const block = (w: number, h: number, d: number, x: number, z: number) => {
    const m = kit.mesh(kit.unitBlock(), tajWall);
    m.scale.set(w, h, d);
    m.position.set(x, 0, z);
    taj.add(m);
  };
  block(48, 22, 16, 0, 0);
  block(12, 26, 18, 0, 1);
  for (const x of [-21, 21]) block(8, 25, 17, x, 0.5);
  const tajDome = kit.mesh(
    kit.geo(
      "taj-dome",
      () => new THREE.SphereGeometry(5.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    ),
    red,
  );
  tajDome.position.y = 27.5;
  tajDome.scale.y = 1.15;
  const tajDrum = kit.mesh(kit.cylinder(5, 5.4, 2.4, 16), kit.lambert("#c9b38f"));
  tajDrum.position.y = 26.8;
  const spire = kit.mesh(kit.cylinder(0.08, 0.2, 2.6, 6), red);
  spire.position.y = 35;
  taj.add(tajDrum, tajDome, spire);
  for (const x of [-21, 21]) {
    for (const z of [-6, 7]) {
      const d = onion(kit, 1.5, red);
      d.position.set(x + (x > 0 ? 2.4 : -2.4), 25, z);
      taj.add(d);
    }
  }
  const roofs = kit.mesh(kit.box(48.4, 0.6, 16.4), kit.lambert("#8a5a40"));
  roofs.position.y = 22.2;
  taj.add(roofs);
  kit.bake(taj, false);
  face(taj, route, s, 36, 6);
  root.add(taj);

  let on = true;
  const focus = new THREE.Vector3();
  plaza.updateMatrixWorld(true);
  g.getWorldPosition(focus);
  focus.y = 11;
  return {
    group: root,
    focus,
    shot: SHOTS.gateway,
    update(time) {
      const next = Math.floor(time * 2) % 2 === 0;
      if (next !== on) {
        on = next;
        prompt.visible = on;
      }
      boats.forEach((b, i) => {
        b.position.y = -0.4 + Math.sin(time * 1.3 + i * 1.7) * 0.12;
        b.rotation.z = Math.sin(time * 1.1 + i) * 0.04;
      });
    },
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Chhatrapati Shivaji Maharaj Terminus.                                                      */
/* ------------------------------------------------------------------------------------------ */

function cst(kit: Kit, route: Route, s: number): Landmark {
  const g = new THREE.Group();
  const stone = kit.lambert("#dcb27a", { emissive: "#221404" });
  const band = kit.lambert("#efe0c2", { emissive: "#1a1408" });
  const slate = kit.lambert("#4b4e63");
  const domeMat = kit.lambert(ORANGE, { emissive: "#2a0c00", flatShading: true });
  const lit = kit.basic("#ffcf7a");
  const dark = kit.lambert("#24161c");
  const rand = seeded(5);

  /** A row-and-column panel of Gothic windows, some lit, facing +z. */
  const windows = (width: number, cols: number, rows: number[]) => {
    const panel = new THREE.Group();
    const pane = kit.geo("gothic-pane", () => new THREE.ShapeGeometry(pointedArch(1.3, 2.8)));
    for (let c = 0; c < cols; c++) {
      for (const y of rows) {
        const m = kit.mesh(pane, rand() < 0.62 ? lit : dark, false);
        m.position.set(cols === 1 ? 0 : (c / (cols - 1)) * width - width / 2, y, 0);
        panel.add(m);
      }
    }
    g.add(panel);
    return panel;
  };
  const gable = (w: number, h: number, d: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2, 0);
    sh.lineTo(w / 2, 0);
    sh.lineTo(0, h);
    sh.closePath();
    const geo = kit.keep(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }));
    geo.translate(0, 0, -d / 2);
    return geo;
  };

  // Central block with the great dome.
  const centre = kit.mesh(kit.box(22, 22, 18), stone);
  centre.position.set(0, 11, -8);
  g.add(centre);
  for (const y of [7.5, 15, 22]) {
    const b = kit.mesh(kit.box(22.6, 0.5, 18.6), band);
    b.position.set(0, y, -8);
    g.add(b);
  }
  windows(16, 7, [2.5, 10, 17]).position.set(0, 0, 1.03);
  const rose = new THREE.Mesh(
    kit.geo("rose", () => new THREE.CircleGeometry(2.1, 24)),
    kit.basic("#fff1c4"),
  );
  rose.position.set(0, 19.4, 1.05);
  const hand = new THREE.Mesh(kit.box(0.14, 1.5, 0.05), kit.basic(INK));
  hand.position.set(0.3, 19.7, 1.1);
  hand.rotation.z = -0.6;
  g.add(rose, hand);
  const frontGable = kit.mesh(gable(14, 6, 1.2), band);
  frontGable.position.set(0, 22, 0.6);
  g.add(frontGable);
  const drum = kit.mesh(kit.cylinder(6.6, 7, 4.5, 16), band);
  drum.position.set(0, 24.2, -8);
  const domePts = [
    [0, 0],
    [6.6, 0],
    [6.7, 2.2],
    [6.0, 5.2],
    [4.4, 8.0],
    [2.2, 10.2],
    [0.6, 11.4],
    [0, 11.8],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const dome = kit.mesh(
    kit.geo("cst-dome", () => new THREE.LatheGeometry(domePts, 8)),
    domeMat,
  );
  dome.position.set(0, 26.4, -8);
  g.add(drum, dome);
  // The statue of Progress on top, torch raised.
  const pedestal = kit.mesh(kit.cylinder(0.6, 0.8, 1.6, 8), band);
  pedestal.position.set(0, 38.9, -8);
  const figure = kit.mesh(kit.cylinder(0.25, 0.5, 2.2, 8), band);
  figure.position.set(0, 40.8, -8);
  const head = kit.mesh(kit.sphere(0.32, 8, 6), band);
  head.position.set(0, 42.1, -8);
  const arm = kit.mesh(kit.box(0.14, 1.4, 0.14), band);
  arm.position.set(0.35, 42.4, -8);
  arm.rotation.z = -0.3;
  g.add(pedestal, figure, head, arm);

  // Wings stretching forward around the forecourt, with gabled ends and slate roofs.
  for (const sx of [-1, 1]) {
    const wing = kit.mesh(kit.box(15, 17, 30), stone);
    wing.position.set(sx * 19, 8.5, -2);
    g.add(wing);
    for (const y of [7.5, 17]) {
      const b = kit.mesh(kit.box(15.5, 0.45, 30.5), band);
      b.position.set(sx * 19, y, -2);
      g.add(b);
    }
    const roof = kit.mesh(gable(15, 6, 30), slate);
    roof.position.set(sx * 19, 17.2, -2);
    const endGable = kit.mesh(gable(15, 7.5, 1.2), band);
    endGable.position.set(sx * 19, 17, 13.2);
    g.add(roof, endGable);
    windows(10, 5, [2.5, 10]).position.set(sx * 19, 0, 13.03);
    // The wings' inner walls face each other across the forecourt.
    const inner = windows(9, 4, [2.5, 10]);
    inner.position.set(sx * 11.47, 0, 7);
    inner.rotation.y = -sx * (Math.PI / 2);
    // Corner turrets with orange spires.
    for (const tz of [13, -17]) {
      for (const tx of [sx * 11.6, sx * 26.4]) {
        const t = kit.mesh(kit.cylinder(1.1, 1.25, 22, 8), stone);
        t.position.set(tx, 11, tz);
        const sp = kit.mesh(kit.cylinder(0.02, 1.5, 5.5, 8), domeMat);
        sp.position.set(tx, 24.7, tz);
        g.add(t, sp);
      }
    }
    // Pinnacles along the roof ridge.
    for (let i = 0; i < 5; i++) {
      const p = kit.mesh(kit.cylinder(0.02, 0.4, 2.2, 6), domeMat);
      p.position.set(sx * 19, 24, -14 + i * 6);
      g.add(p);
    }
  }
  // Forecourt.
  const court = kit.mesh(kit.box(52, 0.12, 30), kit.lambert("#6b6070"), false);
  court.position.set(0, 0.06, 12);
  court.receiveShadow = true;
  g.add(court);
  kit.bake(g);

  // Coloured night lighting, as CST is lit up after dark.
  for (const [x, z, w, c] of [
    [0, 1.3, 20, PINK],
    [-19, 13.3, 14, Y],
    [19, 13.3, 14, Y],
  ] as const) {
    const m = wash(kit, w, 24, c, 0.26);
    m.position.set(x, 0.2, z);
    g.add(m);
  }
  face(g, route, s, 40);
  const focus = g.position.clone();
  focus.y = 18;
  return { group: g, focus, shot: SHOTS.cst };
}

/* ------------------------------------------------------------------------------------------ */
/* Marine Drive and the Queen's Necklace.                                                     */
/* ------------------------------------------------------------------------------------------ */

const DECO = ["#e9dcc0", "#e8b48f", "#a9cdb8", "#e7a3b8", "#d9c9a3"];
const DECO_NAMES = ["SEA FACE", "SURYA MAHAL", "KISMET", "NAVJIVAN", "SAGAR"];

function marine(kit: Kit, route: Route, s: number): Landmark {
  const root = new THREE.Group();
  const rand = seeded(9);

  // The Art Deco row facing the sea.
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Group();
    const h = 15 + rand() * 6;
    const wall = kit.facade(DECO[i], { cell: [2.2, 3.2], lit: 0.55, strength: 1 });
    const body = kit.mesh(kit.unitBlock(), wall);
    body.scale.set(11, h, 12);
    b.add(body);
    // Rounded corner, eyebrow ledges and a stepped crown with a central fin.
    const corner = kit.mesh(kit.cylinder(2.2, 2.2, h, 16), kit.lambert(DECO[i]));
    corner.position.set(i % 2 ? 5.5 : -5.5, h / 2, 6);
    b.add(corner);
    for (let y = 3.2; y < h; y += 3.2) {
      const ledge = kit.mesh(kit.box(11.6, 0.18, 0.8), kit.lambert("#f6efe0"));
      ledge.position.set(0, y - 0.1, 6.3);
      b.add(ledge);
    }
    const crown = kit.mesh(kit.box(7, 1.6, 9), kit.lambert(DECO[i]));
    crown.position.set(0, h + 0.8, 0);
    const fin = kit.mesh(kit.box(1.2, 4.5, 1.2), kit.lambert("#f6efe0"));
    fin.position.set(0, h + 2.2, 5.2);
    b.add(crown, fin);
    const name = kit.sign(DECO_NAMES[i], 6, 0.9, {
      bg: "transparent",
      fg: i % 2 ? PINK : Y,
      font: "display",
    });
    name.position.set(0, h - 1.1, 6.05);
    b.add(name);
    face(b, route, s, 20, -24 + i * 12);
    kit.bake(b);
    root.add(b);
  }

  // The Queen's Necklace: a far shore of street lights curving round the bay to Malabar Hill.
  const f = route.frame(s);
  const toWorld = (lat: number, along: number, y: number) =>
    new THREE.Vector3(
      f.pos.x + f.side.x * lat + f.tan.x * along,
      y,
      f.pos.z + f.side.z * lat + f.tan.z * along,
    );
  const lamps: number[] = [];
  const cars: number[] = [];
  const carColor: number[] = [];
  const shore: THREE.Vector3[] = [];
  const cx = -60;
  const ca = 30;
  const R = 130;
  for (let a = 1.9; a <= 4.1; a += 0.01) {
    const lat = cx + Math.cos(a) * R;
    const along = ca + Math.sin(a) * R;
    const p = toWorld(lat, along, 1.6);
    lamps.push(p.x, p.y, p.z);
    shore.push(toWorld(cx + Math.cos(a) * (R + 14), ca + Math.sin(a) * (R + 14), 0));
  }
  const necklace = kit.glowPoints(lamps, "#ffcf6a", 6, { fog: false });
  root.add(necklace);
  // The far shore's buildings, and a hill at the north end.
  const mat = kit.facade("#4a4456", { lit: 0.5, strength: 1.2 });
  const far = new THREE.InstancedMesh(kit.unitBlock(), mat, Math.ceil(shore.length / 3));
  const o = new THREE.Object3D();
  let k = 0;
  for (let i = 0; i < shore.length && k < far.count; i += 3) {
    const p = shore[i];
    const hill = Math.max(0, 1 - i / (shore.length * 0.3));
    o.position.set(p.x, hill * 22, p.z);
    o.rotation.y = rand() * 3;
    o.scale.set(7 + rand() * 5, 6 + rand() * 14 + hill * 22, 7 + rand() * 5);
    o.updateMatrix();
    far.setMatrixAt(k++, o.matrix);
  }
  far.count = k;
  root.add(far);
  const hillPos = shore[Math.floor(shore.length * 0.08)];
  const hill = kit.mesh(
    kit.geo("hill", () => new THREE.SphereGeometry(60, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2)),
    kit.lambert("#1e1824"),
    false,
  );
  hill.position.set(hillPos.x, -4, hillPos.z);
  hill.scale.set(1, 0.42, 1);
  root.add(hill);
  // Cars streaming round the Necklace.
  const traffic = 40;
  for (let i = 0; i < traffic; i++) {
    cars.push(0, 0, 0);
    const c = new THREE.Color(i % 2 ? "#fff4d6" : "#ff3b3b");
    carColor.push(c.r, c.g, c.b);
  }
  const carPoints = kit.glowPoints(cars, carColor, 3.5, { fog: false });
  root.add(carPoints);
  const carAttr = carPoints.geometry.attributes.position as THREE.BufferAttribute;
  const n = lamps.length / 3;

  const focus = toWorld(-90, 40, 5);
  return {
    group: root,
    focus,
    shot: SHOTS.marine,
    update(time) {
      for (let i = 0; i < traffic; i++) {
        const dir = i % 2 ? 1 : -1;
        const u = (((i / traffic + dir * time * 0.012) % 1) + 1) % 1;
        const j = Math.floor(u * (n - 1));
        carAttr.setXYZ(i, lamps[j * 3], 0.8, lamps[j * 3 + 2]);
      }
      carAttr.needsUpdate = true;
    },
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Bandra–Worli Sea Link: the road itself crosses it.                                         */
/* ------------------------------------------------------------------------------------------ */

function sealink(kit: Kit, route: Route, s: number): Landmark {
  const g = new THREE.Group();
  const concrete = kit.lambert("#e7dfcf", { emissive: "#1d1812" });
  const pierMat = kit.lambert("#6a6372");
  const cableMat = kit.basic("#ffe28a");
  const E = W + 1.1;

  // Piers under the deck across the bay.
  for (let d = -30; d <= 30; d += 10) {
    if (Math.abs(d - 10) < 4 || Math.abs(d + 18) < 4) continue;
    const top = route.elevation(s + d) - 1.4;
    for (const lat of [-2.4, 2.4]) {
      const p = route.beside(s + d, lat, 0);
      const pier = kit.mesh(kit.cylinder(0.75, 0.9, top + 1.5, 10), pierMat);
      pier.position.set(p.x, (top - 1.5) / 2, p.z);
      g.add(pier);
    }
  }

  // Two inverted-Y towers with fans of stay cables to both deck edges.
  const cables: [THREE.Vector3, THREE.Vector3][] = [];
  const tower = (at: number, scale: number, stays: number) => {
    const f = route.frame(s + at);
    const deck = f.pos.y;
    const apex = deck + 24 * scale;
    const top = deck + 42 * scale;
    const footL = route.beside(s + at, -8.5, -0.8);
    const footR = route.beside(s + at, 8.5, -0.8);
    const apexP = route.beside(s + at, 0, apex);
    g.add(beam(kit, footL, apexP, 1.5, concrete), beam(kit, footR, apexP, 1.5, concrete));
    const mast = beam(kit, apexP, route.beside(s + at, 0, top), 1.3, concrete);
    const tie = beam(
      kit,
      route.beside(s + at, -6.6, deck - 1.6),
      route.beside(s + at, 6.6, deck - 1.6),
      1.1,
      concrete,
    );
    const foot = kit.mesh(kit.box(20, 2, 5), pierMat);
    foot.position.copy(route.beside(s + at, 0, -0.6));
    foot.rotation.y = Math.atan2(f.tan.x, f.tan.z);
    g.add(mast, tie, foot);
    for (let i = 0; i < stays; i++) {
      const anchor = route.beside(s + at, 0, apex + 3 + i * ((top - apex - 5) / stays));
      const reach = 6 + i * 3.6;
      for (const dir of [-1, 1]) {
        const ds = s + at + dir * reach;
        const deckY = route.elevation(ds) + 0.9;
        for (const lat of [-E + 0.2, E - 0.2]) cables.push([anchor, route.beside(ds, lat, deckY)]);
      }
    }
    return { top: route.beside(s + at, 0, top + 1), mid: route.beside(s + at, 0, apex) };
  };
  const main = tower(10, 1, 9);
  const second = tower(-20, 0.78, 6);

  const cableMesh = new THREE.InstancedMesh(kit.box(0.09, 1, 0.09), cableMat, cables.length);
  const o = new THREE.Object3D();
  const upV = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  cables.forEach(([a, b], i) => {
    dir.subVectors(b, a);
    o.position.copy(a).addScaledVector(dir, 0.5);
    o.scale.set(1, dir.length(), 1);
    o.quaternion.setFromUnitVectors(upV, dir.normalize());
    o.updateMatrix();
    cableMesh.setMatrixAt(i, o.matrix);
  });
  g.add(cableMesh);
  kit.bake(g);

  // Floodlights on the towers, aviation lights on top, and lamps along the deck.
  for (const t of [main, second]) {
    const w = wash(kit, 6, 36, "#ffd9a0", 0.16);
    w.position.set(t.mid.x, -0.6, t.mid.z);
    w.lookAt(route.beside(s, -60, -0.6));
    g.add(w);
  }
  g.add(
    kit.glowPoints(
      [main.top.x, main.top.y, main.top.z, second.top.x, second.top.y, second.top.z],
      "#ff2b3b",
      5,
      { fog: false },
    ),
  );
  const deckLights: number[] = [];
  for (let d = -58; d <= 58; d += 6) {
    for (const lat of [-E, E]) {
      const p = route.beside(s + d, lat, route.elevation(s + d) + 1.15);
      deckLights.push(p.x, p.y, p.z);
    }
  }
  g.add(kit.glowPoints(deckLights, "#fff1c4", 1.6, { fog: false, opacity: 0.9 }));

  const focus = main.mid.clone();
  focus.y = DECK_Y + 16;
  return { group: g, focus, shot: SHOTS.sealink };
}

/* ------------------------------------------------------------------------------------------ */
/* The venue: BLA Business Park, Goregaon East.                                               */
/* ------------------------------------------------------------------------------------------ */

function venue(kit: Kit, route: Route, s: number): Landmark {
  const g = new THREE.Group();
  const glass = kit.facade("#2a3a55", {
    cell: [1.8, 3.4],
    frame: [0.08, 0.14],
    lit: 0.62,
    glass: "#16223a",
    strength: 1.15,
  });
  const block = (
    w: number,
    h: number,
    d: number,
    x: number,
    z: number,
    m: THREE.Material = glass,
  ) => {
    const b = kit.mesh(kit.unitBlock(), m);
    b.scale.set(w, h, d);
    b.position.set(x, 0, z);
    g.add(b);
    return b;
  };
  block(18, 46, 16, -4, -6);
  block(14, 34, 14, 14, -10);
  block(42, 7, 26, 2, -4, kit.facade("#5a5466", { cell: [4, 3.5], lit: 0.85, strength: 1.3 }));
  for (const [w, d, x, z, y] of [
    [18.6, 16.6, -4, -6, 46],
    [14.6, 14.6, 14, -10, 34],
  ]) {
    const crown = kit.mesh(kit.box(w, 1, d), kit.lambert("#1b1b22"));
    crown.position.set(x, y + 0.5, z);
    const edge = new THREE.Mesh(kit.box(w + 0.1, 0.25, d + 0.1), kit.basic(Y));
    edge.position.set(x, y + 1.1, z);
    g.add(crown, edge);
  }
  // Lobby canopy and the driveway out to the gate.
  const canopy = kit.mesh(kit.box(14, 0.5, 6), kit.lambert("#1b1b22"));
  canopy.position.set(-4, 4.6, 11.5);
  const canopyGlow = new THREE.Mesh(kit.box(13.6, 0.08, 5.6), kit.basic("#fff1c4"));
  canopyGlow.position.set(-4, 4.32, 11.5);
  const drive = kit.mesh(kit.box(10, 0.08, 26), kit.lambert("#3b3742"), false);
  drive.position.set(-4, 0.05, 22);
  drive.receiveShadow = true;
  g.add(canopy, canopyGlow, drive);
  // The gate.
  for (const x of [-10, 2]) {
    const pillar = kit.mesh(kit.box(1.2, 6, 1.2), kit.lambert("#1b1b22"));
    pillar.position.set(x, 3, 32);
    g.add(pillar);
  }
  const gateSign = kit.sign("BLA BUSINESS PARK", 13, 1.6, { bg: INK, fg: Y, border: Y });
  gateSign.position.set(-4, 6.4, 32.7);
  const gateBeam = kit.mesh(kit.box(13.4, 1.8, 0.8), kit.lambert("#1b1b22"));
  gateBeam.position.set(-4, 6.4, 32.2);
  g.add(gateBeam, gateSign);
  // Rooftop sign.
  const roofSign = kit.sign("BOMBAY HACKS", 17, 3.8, { bg: Y, fg: INK, border: PINK });
  roofSign.position.set(-4, 50, 2.2);
  const frame = kit.mesh(kit.box(17.6, 4.4, 0.4), kit.lambert("#1b1b22"));
  frame.position.set(-4, 50, 1.9);
  const legs = kit.mesh(kit.box(12, 2.6, 0.3), kit.lambert("#1b1b22"));
  legs.position.set(-4, 47.6, 1.9);
  g.add(frame, legs, roofSign);
  kit.bake(g);

  // Bunting from the gate to the canopy, in poster colours.
  const flags = new THREE.Group();
  const flagGeo = kit.geo("flag", () => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.35, 0);
    sh.lineTo(0.35, 0);
    sh.lineTo(0, -0.7);
    sh.closePath();
    return new THREE.ShapeGeometry(sh);
  });
  const colours = [Y, PINK, ORANGE];
  for (const x of [-9.5, 1.5]) {
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const flag = new THREE.Mesh(flagGeo, kit.basic(colours[i % 3], { side: THREE.DoubleSide }));
      flag.position.set(x, 5.6 - Math.sin(t * Math.PI) * 0.9, 31.5 - t * 17);
      flag.rotation.y = Math.PI / 2;
      flags.add(flag);
    }
  }
  g.add(flags);

  // A bobbing map pin over the roof and two sweeping searchlights.
  const pin = new THREE.Group();
  const headM = kit.mesh(kit.sphere(1.7, 20, 14), kit.basic(PINK));
  const tip = kit.mesh(kit.cylinder(1.55, 0.05, 3.2, 20), kit.basic(PINK));
  tip.position.y = -2.2;
  const dot = kit.mesh(kit.sphere(0.7, 12, 8), kit.basic(Y));
  dot.position.z = 1.35;
  pin.add(headM, tip, dot);
  pin.position.set(-4, 58, -6);
  g.add(pin);
  const beamGeo = kit.geo("searchlight", () => {
    const c = new THREE.CylinderGeometry(3.5, 0.4, 70, 16, 1, true);
    c.translate(0, 35, 0);
    return c;
  });
  const beams = [PINK, Y].map((c, i) => {
    const b = new THREE.Mesh(beamGeo, kit.wash(c, 0.07, false));
    b.position.set(i ? 14 : -10, 35, i ? -10 : -12);
    g.add(b);
    return b;
  });
  face(g, route, s, 42);
  const focus = new THREE.Vector3();
  g.updateMatrixWorld(true);
  focus.copy(new THREE.Vector3(-4, 24, 0).applyMatrix4(g.matrixWorld));
  return {
    group: g,
    focus,
    shot: SHOTS.venue,
    update(time) {
      pin.position.y = 58 + Math.sin(time * 2.2) * 0.9;
      pin.rotation.y = time * 1.2;
      beams.forEach((b, i) => {
        b.rotation.set(Math.sin(time * 0.4 + i * 2) * 0.45, 0, Math.cos(time * 0.33 + i) * 0.45);
      });
    },
  };
}

/* ------------------------------------------------------------------------------------------ */
/* The chai tapri.                                                                            */
/* ------------------------------------------------------------------------------------------ */

function tapri(kit: Kit, route: Route, s: number): Landmark {
  const g = new THREE.Group();
  const wood = kit.lambert("#7a4524");
  const tin = kit.lambert("#5f8496");

  const stall = kit.mesh(kit.box(4.6, 2.7, 2.2), tin);
  stall.position.set(0, 1.35, -0.6);
  const counter = kit.mesh(kit.box(4.8, 1.1, 0.8), wood);
  counter.position.set(0, 0.55, 0.9);
  const top = kit.mesh(kit.box(5, 0.08, 1), kit.lambert("#a8774a"));
  top.position.set(0, 1.12, 0.9);
  g.add(stall, counter, top);
  // Blue tarpaulin awning on bamboo poles.
  const tarp = kit.mesh(kit.box(6, 0.06, 3.6), kit.lambert("#2f6fb3", { side: THREE.DoubleSide }));
  tarp.position.set(0, 3.15, 1.2);
  tarp.rotation.x = 0.18;
  g.add(tarp);
  for (const x of [-2.9, 2.9]) {
    const pole = kit.mesh(kit.cylinder(0.06, 0.06, 2.9, 6), kit.lambert("#c7a46a"));
    pole.position.set(x, 1.45, 2.8);
    g.add(pole);
  }
  // Menu board and the shop sign.
  const sign = kit.sign("CUTTING CHAI", 4.6, 0.9, { bg: INK, fg: Y, border: PINK });
  sign.position.set(0, 3.55, 3.02);
  sign.rotation.x = 0.18;
  const menu = kit.sign("CHAI ₹15 · VADA PAV ₹20", 3.6, 0.55, { bg: Y, fg: INK, font: "mono" });
  menu.position.set(0, 2.2, 0.52);
  g.add(sign, menu);
  // Stove, kettle and the glasses on the counter.
  const stove = kit.mesh(kit.cylinder(0.35, 0.4, 0.3, 10), kit.lambert("#222"));
  stove.position.set(-1.4, 1.3, 0.9);
  const kettle = kit.mesh(kit.cylinder(0.28, 0.34, 0.5, 12), kit.phong("#b9b4ad"));
  kettle.position.set(-1.4, 1.7, 0.9);
  g.add(stove, kettle);
  for (let i = 0; i < 6; i++) {
    const glassM = kit.mesh(kit.cylinder(0.08, 0.06, 0.18, 8), kit.lambert("#c46a1d"));
    glassM.position.set(0.2 + i * 0.25, 1.25, 1.0);
    g.add(glassM);
  }
  // Plastic stools and a bench for the regulars.
  for (const [x, z] of [
    [-2, 3.6],
    [-0.8, 4.1],
    [1.8, 3.8],
  ]) {
    const stool = kit.mesh(kit.cylinder(0.3, 0.24, 0.55, 10), kit.lambert("#d42a2a"));
    stool.position.set(x, 0.27, z);
    g.add(stool);
  }
  const bench = kit.mesh(kit.box(2.4, 0.12, 0.5), wood);
  bench.position.set(3.6, 0.5, 2.4);
  g.add(bench);
  // A giant glass of chai on the roof, as a sign.
  const giant = new THREE.Group();
  const teaPts = [
    [0, 0],
    [0.55, 0],
    [0.8, 1.9],
    [0, 1.9],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  giant.add(
    kit.mesh(
      kit.geo("tea", () => new THREE.LatheGeometry(teaPts, 20)),
      kit.lambert("#c46a1d", { emissive: "#3a1500" }),
    ),
  );
  giant.position.set(1.4, 2.75, -0.6);
  g.add(giant);
  kit.bake(g);

  const glassShell = new THREE.Mesh(
    kit.geo(
      "glass-shell",
      () =>
        new THREE.LatheGeometry(
          [
            [0, 0],
            [0.58, 0],
            [0.86, 2.3],
            [0.88, 2.3],
          ].map(([x, y]) => new THREE.Vector2(x, y)),
          20,
        ),
    ),
    kit.basic("#ffffff", {
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  glassShell.position.set(1.4, 2.75, -0.6);
  g.add(glassShell);

  // String lights along the awning, a bare bulb, the stove's flame and rising steam.
  const bulbs: number[] = [];
  for (let i = 0; i <= 12; i++) {
    const x = -2.9 + (i / 12) * 5.8;
    bulbs.push(x, 2.95 - Math.sin((i / 12) * Math.PI) * 0.25, 2.95);
  }
  g.add(kit.glowPoints(bulbs, "#ffd36a", 0.9, { fog: false }));
  const pool = new THREE.Mesh(kit.plane(9, 7), kit.glow("#ffb04a", 0.6));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.25, 2.2);
  const flame = new THREE.Mesh(kit.plane(0.6, 0.6), kit.glow("#ff7a1f", 1));
  flame.position.set(-1.4, 1.48, 1.3);
  g.add(pool, flame);
  const steam: THREE.Mesh[] = [];
  const steamMat = kit.basic("#ffffff", { transparent: true, opacity: 0.28, depthWrite: false });
  for (let i = 0; i < 8; i++) {
    const puff = new THREE.Mesh(kit.sphere(0.22, 8, 6), steamMat);
    g.add(puff);
    steam.push(puff);
  }
  face(g, route, s, 9);
  const focus = g.position.clone();
  focus.y = 2.4;
  return {
    group: g,
    focus,
    shot: SHOTS.tapri,
    update(time) {
      flame.scale.setScalar(0.85 + Math.sin(time * 23) * 0.12 + Math.sin(time * 7) * 0.08);
      steam.forEach((p, i) => {
        const f = (time * 0.4 + i / steam.length) % 1;
        const src = i % 2 ? [-1.4, 2.0, 0.9] : [1.4, 4.9, -0.6];
        p.position.set(src[0] + Math.sin(f * 6 + i) * 0.25, src[1] + f * 2.6, src[2]);
        p.scale.setScalar(0.5 + f * 1.6);
      });
    },
  };
}
