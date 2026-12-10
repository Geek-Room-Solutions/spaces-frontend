import * as THREE from "three";

import { HAZE, ORANGE, PINK, Y, createKit, damp, seeded, smooth } from "./tour-kit";
import { buildLandmark, clearingsFor, type Landmark } from "./tour-landmarks";
import type { TourPlan, TourStop } from "./tour-plan";
import { LEAD, RIDE, ROAD_HALF, createRoute } from "./tour-route";
import { buildAuto, buildBus, buildTaxi } from "./tour-vehicles";
import { SUN_DIR, buildWorld } from "./tour-world";

/**
 * The auto tour's 3D scene: Bombay's seafront at dusk, from the Gateway of India to the
 * venue. This module (and three.js with it) is loaded only when the tour section nears the
 * screen. Rendering pauses off-screen, motion is eased per second rather than per frame so
 * it feels the same at any refresh rate, and resolution steps down on slow devices.
 *
 * Returns a function that tears everything down.
 */
export async function buildScene(
  canvas: HTMLCanvasElement,
  stops: TourStop[],
  choreo: TourPlan,
  progress: { current: number },
  onReady: () => void,
) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.innerWidth < 760;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !small,
    powerPreference: "high-performance",
  });
  const maxDpr = Math.min(small ? 1.5 : 2, window.devicePixelRatio || 1);
  let dpr = maxDpr;
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(HAZE, 0.0036);
  scene.background = new THREE.Color(HAZE);
  const camera = new THREE.PerspectiveCamera(small ? 60 : 48, 1, 0.3, 2200);

  // Painted signs use the page's poster fonts.
  await document.fonts.ready;
  const kit = createKit({
    display: pickFamily(".bh-display", "Impact, sans-serif"),
    mono: pickFamily(".bh-mono", "monospace"),
  });

  /* ---- World ---- */
  // Where each stop is along the road; the Sea Link (if on the tour) opens a bay there.
  const stopS = choreo.stopsT.map((t) => LEAD + t * RIDE);
  const bayIndex = stops.findIndex((s) => s.monument === "sealink");
  const road = createRoute(bayIndex >= 0 ? stopS[bayIndex] : null);

  const clearings = stops.flatMap((st, i) => clearingsFor(st.monument, road, stopS[i]));
  const world = buildWorld(kit, road, { small, clearings, still });
  scene.add(world.group);

  const landmarks: Landmark[] = stops.map((st, i) => {
    const l = buildLandmark(st.monument, kit, road, stopS[i]);
    scene.add(l.group);
    return l;
  });

  /* ---- Lights ---- */
  scene.add(new THREE.HemisphereLight("#b58ad0", "#2a1830", 1.35));
  const sunset = new THREE.DirectionalLight("#ff9a5c", 1.5);
  sunset.position.copy(SUN_DIR).multiplyScalar(100);
  scene.add(sunset);
  const fill = new THREE.DirectionalLight("#7f8cff", 0.35);
  fill.position.set(80, 40, 30);
  scene.add(fill);
  // A higher key light just for crisp shadows around the auto.
  const key = new THREE.DirectionalLight("#ffd2a6", 0.75);
  key.castShadow = !small;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -24;
  key.shadow.camera.right = 24;
  key.shadow.camera.top = 24;
  key.shadow.camera.bottom = -24;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 140;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  scene.add(key, key.target);

  /* ---- Vehicles ---- */
  const auto = buildAuto(kit);
  scene.add(auto.group);
  const L = road.length;
  const traffic = [
    { obj: buildTaxi(kit), s: L * 0.2, speed: 12 },
    { obj: buildBus(kit), s: L * 0.42, speed: 8 },
    { obj: buildTaxi(kit), s: L * 0.6, speed: 13 },
    { obj: buildTaxi(kit), s: L * 0.8, speed: 11 },
    { obj: buildTaxi(kit), s: L * 0.95, speed: 12.5 },
  ];
  traffic.forEach((v) => scene.add(v.obj));

  /* ---- Finale fireworks over the venue ---- */
  const venueAt = stops.findIndex((s) => s.monument === "venue");
  const fireworksAt =
    (landmarks[venueAt] ?? landmarks[landmarks.length - 1])?.focus.clone() ?? new THREE.Vector3();
  const fireworks = createFireworks(kit, fireworksAt);
  scene.add(fireworks.points);

  /* ---- Loop ---- */
  const pos = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const lane = new THREE.Vector3();
  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();
  const shotPos = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  let t = choreo.roadAt(progress.current);
  let finale = choreo.finaleAt(progress.current);
  let prevS = road.rideAt(t);
  let first = true;
  let visible = true;
  let frame = 0;
  let readied = false;
  const timer = new THREE.Timer();
  let slowFrames = 0;
  let sampled = 0;

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 62 : small ? 58 : 48;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const tick = (now: number) => {
    frame = 0;
    if (!visible || document.hidden) return;
    timer.update(now);
    const dt = Math.min(0.05, timer.getDelta() || 1 / 60);
    const time = timer.getElapsed();

    // Ride position and finale, eased toward the scroll.
    const target = choreo.roadAt(progress.current);
    t += (target - t) * (still || first ? 1 : damp(4.2, dt));
    const fTarget = choreo.finaleAt(progress.current);
    finale += (fTarget - finale) * (still || first ? 1 : damp(3, dt));
    const s = road.rideAt(t);
    const moved = s - prevS;
    prevS = s;

    // The auto keeps left, as in India.
    road.sample(s, pos, tan, side);
    lane.copy(pos).addScaledVector(side, -ROAD_HALF / 2);
    auto.group.position.copy(lane);
    auto.group.lookAt(tmp.copy(lane).add(tan));
    auto.spin(moved);
    auto.update(time, Math.abs(moved) / Math.max(dt, 1e-3) / 60);

    // Chase camera, swinging to each landmark's framing near a stop.
    desiredPos
      .copy(lane)
      .addScaledVector(tan, small ? -12 : -10.5)
      .addScaledVector(up, small ? 5.6 : 4.6)
      .addScaledVector(side, 1.3);
    desiredLook.copy(lane).addScaledVector(tan, 10).addScaledVector(up, 1.6);
    let w = 0;
    let best = -1;
    stopS.forEach((st, i) => {
      const k = 1 - smooth(0, 30, Math.abs(s - st));
      if (k > w) {
        w = k;
        best = i;
      }
    });
    if (best >= 0) {
      const l = landmarks[best];
      const extra = small ? 1.35 : 1;
      shotPos
        .copy(lane)
        .addScaledVector(side, l.shot.lateral * extra)
        .addScaledVector(tan, l.shot.along * extra)
        .addScaledVector(up, l.shot.height * extra);
      const k = smooth(0, 1, w);
      desiredPos.lerp(shotPos, k);
      desiredLook.lerp(l.focus, k);
    }
    // Finale: the camera cranes up over the city for the arrival.
    const fk = smooth(0.1, 0.9, finale);
    if (fk > 0) {
      shotPos
        .copy(lane)
        .addScaledVector(tan, -95)
        .addScaledVector(side, -85)
        .addScaledVector(up, 42);
      desiredPos.lerp(shotPos, fk);
      // Portrait screens keep the venue and its fireworks centred.
      tmp.copy(fireworksAt).lerp(lane, camera.aspect < 1 ? 0.1 : 0.35);
      tmp.y = 34;
      desiredLook.lerp(tmp, fk);
    }
    if (first || still) {
      camPos.copy(desiredPos);
      camLook.copy(desiredLook);
    } else {
      camPos.lerp(desiredPos, damp(4.5, dt));
      camLook.lerp(desiredLook, damp(5.5, dt));
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    // Shadow light follows the auto.
    key.position.copy(lane).add(tmp.set(-30, 60, -18));
    key.target.position.copy(lane);

    // Oncoming traffic.
    traffic.forEach((v) => {
      if (!still) v.s = (((v.s - v.speed * dt) % L) + L) % L;
      road.sample(v.s, tmp, shotPos, side);
      v.obj.position.copy(tmp).addScaledVector(side, ROAD_HALF / 2);
      v.obj.lookAt(tmp.copy(v.obj.position).sub(shotPos));
      v.obj.visible = v.obj.position.distanceTo(camera.position) > 12;
    });

    world.update(still ? 0 : time, still ? 0 : dt, camera);
    if (!still) {
      landmarks.forEach((l) => l.update?.(time, dt));
      fireworks.update(dt, finale > 0.35);
    }

    renderer.render(scene, camera);
    first = false;
    if (!readied) {
      readied = true;
      onReady();
    }

    // Step resolution down if frames are slow (after a short warm-up).
    sampled++;
    if (sampled > 90) {
      slowFrames = dt > 1 / 40 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 45 && dpr > 1) {
        dpr = Math.max(1, dpr - 0.25);
        renderer.setPixelRatio(dpr);
        resize();
        slowFrames = 0;
      }
    }
    frame = requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !frame) frame = requestAnimationFrame(tick);
  });
  io.observe(canvas);
  const onVis = () => {
    if (!document.hidden && visible && !frame) frame = requestAnimationFrame(tick);
  };
  document.addEventListener("visibilitychange", onVis);
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    kit.dispose();
    renderer.dispose();
  };
}

/** The resolved font family of the first element matching `selector`, for canvas signs. */
function pickFamily(selector: string, fallback: string) {
  const el = document.querySelector(selector);
  return el ? getComputedStyle(el).fontFamily : fallback;
}

/** Bursts of poster-coloured fireworks, recycled from a fixed pool of particles. */
function createFireworks(kit: ReturnType<typeof createKit>, centre: THREE.Vector3) {
  const BURSTS = 6;
  const PER = 110;
  const LIFE = 2.4;
  const rand = seeded(4);
  const palette = [Y, PINK, ORANGE, "#ffffff", Y, PINK].map((c) => new THREE.Color(c));
  const n = BURSTS * PER;
  const positions = new Float32Array(n * 3);
  const colors = new Float32Array(n * 3);
  const velocity = new Float32Array(n * 3);
  // Each burst waits `delay` seconds, then explodes and fades over LIFE seconds.
  const bursts = Array.from({ length: BURSTS }, (_, i) => ({
    delay: i * 0.45,
    age: 0,
    live: false,
    origin: new THREE.Vector3(),
    color: palette[i % palette.length],
  }));
  const geometry = kit.keep(new THREE.BufferGeometry());
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(
    geometry,
    kit.keep(
      new THREE.PointsMaterial({
        size: 1.6,
        map: kit.glowTexture(),
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    ),
  );
  points.frustumCulled = false;
  points.visible = false;

  const launch = (b: (typeof bursts)[number], i: number) => {
    b.age = 0;
    b.live = true;
    b.origin.set(centre.x + (rand() - 0.5) * 60, 50 + rand() * 30, centre.z + (rand() - 0.5) * 60);
    b.color = palette[Math.floor(rand() * palette.length)];
    const speed = 9 + rand() * 6;
    for (let k = 0; k < PER; k++) {
      const u = rand() * 2 - 1;
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      const j = (i * PER + k) * 3;
      velocity[j] = r * Math.cos(a) * speed;
      velocity[j + 1] = u * speed;
      velocity[j + 2] = r * Math.sin(a) * speed;
    }
  };

  return {
    points,
    update(dt: number, on: boolean) {
      if (!on && bursts.every((b) => !b.live)) {
        points.visible = false;
        bursts.forEach((b, i) => (b.delay = i * 0.45));
        return;
      }
      points.visible = true;
      bursts.forEach((b, i) => {
        if (!b.live) {
          b.delay -= dt;
          if (on && b.delay <= 0) launch(b, i);
        } else {
          b.age += dt;
          if (b.age > LIFE) {
            b.live = false;
            b.delay = rand() * 0.6;
          }
        }
        const alive = b.live;
        const spread = (1 - Math.exp(-1.6 * b.age)) / 1.6;
        const fade = alive ? Math.pow(1 - b.age / LIFE, 1.4) : 0;
        for (let k = 0; k < PER; k++) {
          const j = (i * PER + k) * 3;
          positions[j] = b.origin.x + velocity[j] * spread;
          positions[j + 1] = b.origin.y + velocity[j + 1] * spread - 2.4 * b.age * b.age;
          positions[j + 2] = b.origin.z + velocity[j + 2] * spread;
          const twinkle = 0.7 + 0.3 * Math.sin(b.age * 30 + k);
          colors[j] = b.color.r * fade * twinkle;
          colors[j + 1] = b.color.g * fade * twinkle;
          colors[j + 2] = b.color.b * fade * twinkle;
        }
      });
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
    },
  };
}
