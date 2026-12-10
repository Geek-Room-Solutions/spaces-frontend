import * as THREE from "three";

import { INK, PINK, Y, type Kit } from "./tour-kit";

/**
 * The tour's vehicles, all facing +z: Mumbai's kaali-peeli auto-rickshaw (the hero), Premier
 * Padmini taxis and a red BEST double-decker for the oncoming lane.
 */

/** Side profile (z forward, y up) of the auto's black tub, extruded across its width. */
function tubShape() {
  const s = new THREE.Shape();
  s.moveTo(-1.45, 0.42);
  s.lineTo(1.15, 0.42);
  s.quadraticCurveTo(1.66, 0.48, 1.68, 0.95);
  s.quadraticCurveTo(1.66, 1.32, 1.36, 1.42);
  s.lineTo(1.12, 1.42);
  s.lineTo(1.05, 0.98);
  s.lineTo(-0.35, 0.98);
  s.lineTo(-0.5, 1.48);
  s.lineTo(-1.45, 1.55);
  s.closePath();
  return s;
}

export function buildAuto(kit: Kit) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const black = kit.phong("#18181b", { shininess: 90, specular: "#555" });
  const yellow = kit.phong(Y, { shininess: 40, specular: "#3a3000" });
  const chrome = kit.phong("#c9c6c0", { shininess: 120 });
  const seat = kit.lambert("#3a2418");

  const tubGeo = kit.geo("auto-tub", () => {
    const g = new THREE.ExtrudeGeometry(tubShape(), {
      depth: 1.5,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
      curveSegments: 10,
    });
    g.rotateY(-Math.PI / 2); // profile x → +z (forward); extruded across the width
    g.translate(0.75, 0, 0);
    return g;
  });
  body.add(kit.mesh(tubGeo, black));

  // Pink pinstripe and the yellow lower band, as hand-painted on Mumbai's autos.
  const stripe = kit.mesh(kit.box(1.64, 0.08, 2.5), kit.basic(PINK));
  stripe.position.set(0, 1.18, -0.1);
  const band = kit.mesh(kit.box(1.63, 0.12, 2.7), yellow);
  band.position.set(0, 0.58, -0.05);
  body.add(stripe, band);

  // Canopy: an arched hood over the cab, closed at the back with a small rear window.
  const hoodGeo = kit.geo("auto-hood", () => {
    const s = new THREE.Shape();
    s.moveTo(-0.86, 0);
    s.lineTo(-0.86, 0.32);
    s.quadraticCurveTo(-0.84, 0.82, 0, 0.88);
    s.quadraticCurveTo(0.84, 0.82, 0.86, 0.32);
    s.lineTo(0.86, 0);
    s.lineTo(0.8, 0);
    s.lineTo(0.8, 0.3);
    s.quadraticCurveTo(0.78, 0.76, 0, 0.82);
    s.quadraticCurveTo(-0.78, 0.76, -0.8, 0.3);
    s.lineTo(-0.8, 0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 2.45, bevelEnabled: false, curveSegments: 14 });
    g.translate(0, 0, -1.3);
    return g;
  });
  const hood = kit.mesh(hoodGeo, yellow);
  hood.position.set(0, 1.62, 0);
  body.add(hood);
  const backPanelGeo = kit.geo("auto-back", () => {
    const s = new THREE.Shape();
    s.moveTo(-0.86, 0);
    s.lineTo(-0.86, 0.32);
    s.quadraticCurveTo(-0.84, 0.82, 0, 0.88);
    s.quadraticCurveTo(0.84, 0.82, 0.86, 0.32);
    s.lineTo(0.86, 0);
    s.closePath();
    const win = new THREE.Path();
    win.moveTo(-0.4, 0.25);
    win.lineTo(0.4, 0.25);
    win.lineTo(0.36, 0.58);
    win.lineTo(-0.36, 0.58);
    win.closePath();
    s.holes.push(win);
    return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 14 });
  });
  const backPanel = kit.mesh(backPanelGeo, yellow);
  backPanel.position.set(0, 1.62, -1.32);
  const backLower = kit.mesh(kit.box(1.72, 0.12, 0.08), yellow);
  backLower.position.set(0, 1.58, -1.3);
  body.add(backPanel, backLower);

  // Windscreen frame and glass, roof pillars.
  const frame = kit.mesh(kit.box(1.5, 0.06, 0.06), black);
  frame.position.set(0, 2.38, 1.15);
  const glass = new THREE.Mesh(
    kit.box(1.42, 0.86, 0.03),
    kit.basic("#9fd8ff", { transparent: true, opacity: 0.28 }),
  );
  glass.position.set(0, 1.92, 1.2);
  glass.rotation.x = -0.12;
  body.add(frame, glass);
  for (const [x, z] of [
    [-0.8, 1.15],
    [0.8, 1.15],
    [-0.83, -1.28],
    [0.83, -1.28],
  ]) {
    const pillar = kit.mesh(kit.box(0.06, 0.86, 0.06), black);
    pillar.position.set(x, 1.98, z);
    body.add(pillar);
  }

  // Driver in khaki, handlebar, passenger bench and the fare meter.
  const khaki = kit.lambert("#a88a55");
  const torso = kit.mesh(kit.box(0.5, 0.62, 0.32), khaki);
  torso.position.set(0, 1.42, 0.55);
  const headM = kit.mesh(kit.sphere(0.16, 10, 8), kit.lambert("#7a4b30"));
  headM.position.set(0, 1.92, 0.58);
  const hair = kit.mesh(kit.sphere(0.165, 10, 6), kit.lambert("#141010"));
  hair.position.set(0, 1.97, 0.55);
  hair.scale.set(1, 0.6, 1);
  const bar = kit.mesh(kit.box(0.9, 0.05, 0.05), chrome);
  bar.position.set(0, 1.5, 0.98);
  const bench = kit.mesh(kit.box(1.4, 0.18, 0.55), seat);
  bench.position.set(0, 1.1, -0.85);
  const benchBack = kit.mesh(kit.box(1.4, 0.55, 0.12), seat);
  benchBack.position.set(0, 1.42, -1.12);
  const meter = kit.mesh(kit.box(0.22, 0.2, 0.12), kit.lambert("#202024"));
  meter.position.set(-0.68, 1.55, 1.0);
  const meterFace = new THREE.Mesh(kit.box(0.16, 0.08, 0.01), kit.basic("#ff4b2b"));
  meterFace.position.set(-0.68, 1.57, 1.065);
  body.add(torso, headM, hair, bar, bench, benchBack, meter, meterFace);

  // Lights: the single round headlight on the nose, tail lamps, and a pool of light ahead.
  const lampRing = kit.mesh(kit.cylinder(0.17, 0.17, 0.08, 16), chrome);
  lampRing.rotation.x = Math.PI / 2;
  lampRing.position.set(0, 1.18, 1.69);
  const headlight = new THREE.Mesh(
    kit.geo("auto-lamp", () => new THREE.CircleGeometry(0.14, 16)),
    kit.basic("#fff6d8"),
  );
  headlight.position.set(0, 1.18, 1.74);
  body.add(lampRing, headlight);
  for (const x of [-0.62, 0.62]) {
    const tail = new THREE.Mesh(kit.box(0.2, 0.12, 0.04), kit.basic("#ff2b3b"));
    tail.position.set(x, 1.12, -1.5);
    body.add(tail);
  }
  const plate = kit.sign("MH 01 BH 27", 0.82, 0.24, { bg: "#fff3c4", fg: INK, px: 80 });
  plate.position.set(0, 0.78, -1.52);
  plate.rotation.y = Math.PI;
  body.add(plate);
  const beam = new THREE.Mesh(kit.plane(5, 12), kit.glow("#fff0c0", 0.55));
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.1, 7.5);
  const beamGlow = new THREE.Mesh(kit.plane(1.1, 1.1), kit.glow("#fff4d6", 0.9));
  beamGlow.position.set(0, 1.18, 1.78);
  const tailGlow = new THREE.Mesh(kit.plane(2.2, 0.9), kit.glow("#ff2b3b", 0.45));
  tailGlow.position.set(0, 1.12, -1.56);
  group.add(beam);
  body.add(beamGlow, tailGlow);

  // Wheels: one at the front under a mudguard, two at the back.
  const tyre = kit.geo("auto-tyre", () =>
    new THREE.CylinderGeometry(0.38, 0.38, 0.24, 20).rotateZ(Math.PI / 2),
  );
  const hub = kit.geo("auto-hub", () =>
    new THREE.CylinderGeometry(0.17, 0.17, 0.26, 10).rotateZ(Math.PI / 2),
  );
  const wheels: THREE.Object3D[] = [];
  for (const [x, z] of [
    [0, 1.25],
    [-0.82, -0.9],
    [0.82, -0.9],
  ]) {
    const w = new THREE.Group();
    const spoke = kit.mesh(kit.box(0.27, 0.6, 0.06), chrome);
    w.add(kit.mesh(tyre, kit.lambert("#0c0c0c")), kit.mesh(hub, chrome), spoke);
    w.position.set(x, 0.38, z);
    group.add(w);
    wheels.push(w);
  }
  const guard = kit.mesh(
    kit.geo("auto-guard", () =>
      new THREE.CylinderGeometry(0.46, 0.46, 0.3, 16, 1, true, -Math.PI / 2, Math.PI).rotateZ(
        Math.PI / 2,
      ),
    ),
    black,
  );
  guard.position.set(0, 0.42, 1.25);
  body.add(guard);

  // Soft contact shadow, for when real shadows are off (phones).
  const blob = new THREE.Mesh(
    kit.geo("auto-blob", () => new THREE.CircleGeometry(1.6, 24)),
    kit.basic("#000", { transparent: true, opacity: 0.4, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.07;
  blob.scale.set(0.62, 1.15, 1);
  group.add(blob);
  // The body sways as one piece, so its static parts can share a few draw calls.
  kit.bake(body);

  return {
    group,
    spin(distance: number) {
      wheels.forEach((w) => (w.rotation.x += distance / 0.38));
    },
    update(time: number, speed: number) {
      body.rotation.z = Math.sin(time * 9) * Math.min(0.025, speed * 0.2);
      body.position.y = Math.abs(Math.sin(time * 13)) * Math.min(0.025, speed * 0.3);
    },
  };
}

/** A Premier Padmini kaali-peeli: black body, yellow roof, roof sign; faces +z. */
export function buildTaxi(kit: Kit) {
  const g = new THREE.Group();
  const black = kit.phong("#121214", { shininess: 80 });
  const yellow = kit.phong(Y, { shininess: 40 });
  const lowerGeo = kit.geo("taxi-lower", () => {
    const s = new THREE.Shape();
    s.moveTo(-1.95, 0.35);
    s.lineTo(1.85, 0.35);
    s.quadraticCurveTo(2.02, 0.4, 2.0, 0.75);
    s.lineTo(1.95, 1.05);
    s.lineTo(-1.9, 1.08);
    s.quadraticCurveTo(-2.0, 0.9, -1.95, 0.35);
    const e = new THREE.ExtrudeGeometry(s, {
      depth: 1.62,
      bevelEnabled: true,
      bevelSize: 0.06,
      bevelThickness: 0.06,
      bevelSegments: 2,
    });
    e.rotateY(-Math.PI / 2);
    e.translate(0.81, 0, 0);
    return e;
  });
  const cabin = kit.geo("taxi-cabin", () => {
    const s = new THREE.Shape();
    s.moveTo(-1.15, 0);
    s.lineTo(0.95, 0);
    s.lineTo(0.55, 0.62);
    s.lineTo(-0.95, 0.62);
    s.closePath();
    const e = new THREE.ExtrudeGeometry(s, {
      depth: 1.44,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 1,
    });
    e.rotateY(-Math.PI / 2);
    e.translate(0.72, 1.08, -0.15);
    return e;
  });
  g.add(kit.mesh(lowerGeo, black), kit.mesh(cabin, yellow));
  const glass = kit.mesh(kit.box(1.46, 0.42, 1.6), kit.basic("#1d2230"));
  glass.position.set(0, 1.38, -0.2);
  const signBox = kit.mesh(kit.box(0.7, 0.2, 0.3), yellow);
  signBox.position.set(0, 1.84, -0.3);
  g.add(glass, signBox);
  for (const x of [-0.55, 0.55]) {
    const h = new THREE.Mesh(kit.sphere(0.11, 10, 8), kit.basic("#fff4d6"));
    h.position.set(x, 0.82, 2.02);
    const t = new THREE.Mesh(kit.box(0.24, 0.12, 0.04), kit.basic("#ff2b3b"));
    t.position.set(x, 0.85, -1.98);
    g.add(h, t);
  }
  const beam = new THREE.Mesh(kit.plane(4, 9), kit.glow("#fff0c0", 0.4));
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.1, 6.2);
  g.add(beam);
  const tyre = kit.geo("taxi-tyre", () =>
    new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14).rotateZ(Math.PI / 2),
  );
  for (const [x, z] of [
    [-0.78, 1.25],
    [0.78, 1.25],
    [-0.78, -1.25],
    [0.78, -1.25],
  ]) {
    const w = kit.mesh(tyre, kit.lambert("#080808"));
    w.position.set(x, 0.34, z);
    g.add(w);
  }
  kit.bake(g);
  return g;
}

/** A red BEST double-decker with lit decks; faces +z. */
export function buildBus(kit: Kit) {
  const g = new THREE.Group();
  const red = kit.phong("#c8202a", { shininess: 50 });
  const body = kit.mesh(kit.box(2.5, 4.1, 10), red);
  body.position.y = 2.4;
  const band = kit.mesh(kit.box(2.52, 0.28, 10.02), kit.lambert("#f3e6c4"));
  band.position.y = 2.45;
  const roof = kit.mesh(kit.box(2.4, 0.15, 9.8), kit.lambert("#e8dcc0"));
  roof.position.y = 4.5;
  g.add(body, band, roof);
  const win = kit.basic("#ffe3a0");
  for (const y of [1.7, 3.5]) {
    for (const x of [-1.26, 1.26]) {
      const w = new THREE.Mesh(kit.box(0.02, 0.85, 8.6), win);
      w.position.set(x, y, -0.2);
      g.add(w);
    }
    const front = new THREE.Mesh(kit.box(2.2, 0.85, 0.02), win);
    front.position.set(0, y, 5.01);
    g.add(front);
  }
  const route = kit.sign("BEST · 123 COLABA", 2, 0.35, {
    bg: INK,
    fg: "#ffb000",
    font: "mono",
    px: 64,
  });
  route.position.set(0, 4.15, 5.02);
  g.add(route);
  for (const x of [-0.85, 0.85]) {
    const h = new THREE.Mesh(kit.sphere(0.13, 10, 8), kit.basic("#fff4d6"));
    h.position.set(x, 0.8, 5.02);
    g.add(h);
  }
  const tyre = kit.geo("bus-tyre", () =>
    new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14).rotateZ(Math.PI / 2),
  );
  for (const [x, z] of [
    [-1.1, 3.3],
    [1.1, 3.3],
    [-1.1, -3.3],
    [1.1, -3.3],
  ]) {
    const w = kit.mesh(tyre, kit.lambert("#080808"));
    w.position.set(x, 0.5, z);
    g.add(w);
  }
  const beam = new THREE.Mesh(kit.plane(4.5, 10), kit.glow("#fff0c0", 0.4));
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.1, 9.8);
  g.add(beam);
  kit.bake(g);
  return g;
}
