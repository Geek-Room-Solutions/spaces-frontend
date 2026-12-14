"use client";

import { useEffect, useRef, useState } from "react";
import type * as T from "three";

import { cn } from "@/lib/utils";

import { PATHS } from "./fagi-mark";

type Three = typeof import("three");

/**
 * The Future AGI Hacks hero in 3D: Future AGI's star as a chrome object at the centre of a
 * slowly turning spiral galaxy, five glowing agent nodes orbiting it on tilted rings with light
 * trails, data packets streaming between the agents and the star, and pulse rings. It follows
 * the pointer a little and drifts as you scroll away.
 *
 * Flicker-free: the canvas stays transparent until its first frame is drawn, then fades in
 * once. three.js and its add-ons load only on this page; rendering pauses off-screen; with no
 * WebGL the `fallback` is shown instead.
 */
export function HeroScene({
  className,
  fallback,
}: {
  className?: string;
  fallback?: React.ReactNode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      const [THREE, svg, composer, render, bloom, output, room] = await Promise.all([
        import("three"),
        import("three/examples/jsm/loaders/SVGLoader.js"),
        import("three/examples/jsm/postprocessing/EffectComposer.js"),
        import("three/examples/jsm/postprocessing/RenderPass.js"),
        import("three/examples/jsm/postprocessing/UnrealBloomPass.js"),
        import("three/examples/jsm/postprocessing/OutputPass.js"),
        import("three/examples/jsm/environments/RoomEnvironment.js"),
      ]);
      if (cancelled || !canvasRef.current) return;
      try {
        dispose = build(
          THREE,
          {
            SVGLoader: svg.SVGLoader,
            EffectComposer: composer.EffectComposer,
            RenderPass: render.RenderPass,
            UnrealBloomPass: bloom.UnrealBloomPass,
            OutputPass: output.OutputPass,
            RoomEnvironment: room.RoomEnvironment,
          },
          canvasRef.current,
          () => !cancelled && setReady(true),
        );
      } catch {
        setFailed(true);
      }
    })().catch(() => setFailed(true));
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  if (failed) return <>{fallback}</>;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(
        "block size-full transition-opacity duration-1000 ease-out",
        ready ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
}

type Addons = {
  SVGLoader: typeof import("three/examples/jsm/loaders/SVGLoader.js").SVGLoader;
  EffectComposer: typeof import("three/examples/jsm/postprocessing/EffectComposer.js").EffectComposer;
  RenderPass: typeof import("three/examples/jsm/postprocessing/RenderPass.js").RenderPass;
  UnrealBloomPass: typeof import("three/examples/jsm/postprocessing/UnrealBloomPass.js").UnrealBloomPass;
  OutputPass: typeof import("three/examples/jsm/postprocessing/OutputPass.js").OutputPass;
  RoomEnvironment: typeof import("three/examples/jsm/environments/RoomEnvironment.js").RoomEnvironment;
};

const NODE_COLORS = ["#a78bfa", "#818cf8", "#22c55e", "#c084fc", "#f0abfc"];

function build(THREE: Three, A: Addons, canvas: HTMLCanvasElement, onReady: () => void) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.innerWidth < 900;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(small ? 1.5 : 1.75, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0a0b");
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new A.RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const disposables: { dispose: () => void }[] = [envTex, pmrem];
  const keep = <D extends { dispose: () => void }>(d: D) => (disposables.push(d), d);

  // Everything orbits this group, which sits right of centre on wide screens.
  const world = new THREE.Group();
  scene.add(world);

  /* ---- Galaxy ---- */
  const galaxy = (() => {
    const count = small ? 2600 : 6500;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = ["#ffffff", "#c4b5fd", "#a78bfa", "#818cf8", "#f0abfc"].map(
      (c) => new THREE.Color(c),
    );
    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 0.6) * 38 + 3;
      const arm = (i % 3) * ((Math.PI * 2) / 3);
      const twist = r * 0.28;
      const spread = (Math.random() - 0.5) * (2.6 + r * 0.06);
      const a = arm + twist + spread * 0.12;
      pos[i * 3] = Math.cos(a) * r + (Math.random() - 0.5) * 1.6;
      pos[i * 3 + 1] = (Math.random() - 0.5) * (1.2 + 6 / r);
      pos[i * 3 + 2] = Math.sin(a) * r + (Math.random() - 0.5) * 1.6;
      const c = palette[Math.floor(Math.random() * palette.length)]
        .clone()
        .multiplyScalar(0.45 + Math.random() * 0.6);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const m = keep(
      new THREE.PointsMaterial({
        size: 0.13,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const pts = new THREE.Points(g, m);
    pts.rotation.x = -0.42;
    world.add(pts);
    return pts;
  })();

  // Far dust.
  {
    const count = small ? 700 : 1500;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(90 + Math.random() * 120);
      pos.set([v.x, v.y, v.z], i * 3);
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    scene.add(
      new THREE.Points(
        g,
        keep(
          new THREE.PointsMaterial({
            size: 0.5,
            color: "#d4d4d8",
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
          }),
        ),
      ),
    );
  }

  /* ---- The star ---- */
  const star = new THREE.Group();
  {
    const svgText = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 47 47">${PATHS.map((p) => `<path d="${p.d}"/>`).join("")}</svg>`;
    const data = new A.SVGLoader().parse(svgText);
    const chrome = keep(
      new THREE.MeshStandardMaterial({
        color: "#f4f4f5",
        metalness: 1,
        roughness: 0.18,
        envMapIntensity: 1.4,
      }),
    );
    const edge = keep(
      new THREE.MeshStandardMaterial({
        color: "#c4b5fd",
        metalness: 0.9,
        roughness: 0.3,
        emissive: "#6d28d9",
        emissiveIntensity: 0.35,
      }),
    );
    for (const path of data.paths) {
      for (const shape of path.toShapes()) {
        const geo = keep(
          new THREE.ExtrudeGeometry(shape, {
            depth: 5,
            bevelEnabled: true,
            bevelThickness: 0.9,
            bevelSize: 0.6,
            bevelSegments: 3,
            curveSegments: 10,
          }),
        );
        star.add(new THREE.Mesh(geo, [chrome, edge]));
      }
    }
    // Centre it, flip SVG's y-down, and scale to ~6 units.
    const box = new THREE.Box3().setFromObject(star);
    const centre = box.getCenter(new THREE.Vector3());
    star.children.forEach((c) => c.position.sub(centre));
    star.scale.set(0.13, -0.13, 0.13);
  }
  const starHolder = new THREE.Group();
  starHolder.add(star);
  world.add(starHolder);

  // Glow behind the star.
  const glowTex = keep(
    radialTexture(THREE, ["rgba(167,139,250,0.9)", "rgba(109,40,217,0.35)", "rgba(109,40,217,0)"]),
  );
  const glow = new THREE.Sprite(
    keep(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  glow.scale.setScalar(14);
  world.add(glow);

  // Pulse rings from the core.
  const pulses: T.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      keep(new THREE.RingGeometry(0.98, 1, 96)),
      keep(
        new THREE.MeshBasicMaterial({
          color: "#a78bfa",
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    ring.rotation.x = -Math.PI / 2 + 0.42;
    world.add(ring);
    pulses.push(ring);
  }

  /* ---- Orbits, agent nodes and their trails ---- */
  const lights = new THREE.Group();
  world.add(lights);
  type Orbit = {
    group: T.Group;
    radius: number;
    speed: number;
    phase: number;
    node: T.Mesh;
    trail: T.Line;
    history: T.Vector3[];
    color: T.Color;
  };
  const orbits: Orbit[] = [];
  const TRAIL = 40;
  [
    { r: 7.5, tiltX: 0.25, tiltZ: 0.15, speed: 0.42 },
    { r: 9.2, tiltX: -0.55, tiltZ: 0.4, speed: -0.3 },
    { r: 10.8, tiltX: 1.05, tiltZ: -0.25, speed: 0.24 },
    { r: 12.4, tiltX: -1.2, tiltZ: -0.6, speed: -0.18 },
    { r: 14, tiltX: 0.6, tiltZ: 0.9, speed: 0.14 },
  ].forEach((o, i) => {
    const group = new THREE.Group();
    group.rotation.set(o.tiltX, 0, o.tiltZ);
    const color = new THREE.Color(NODE_COLORS[i]);
    const ring = new THREE.Mesh(
      keep(new THREE.TorusGeometry(o.r, 0.018, 6, 180)),
      keep(
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false }),
      ),
    );
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    const node = new THREE.Mesh(
      keep(new THREE.SphereGeometry(0.32, 20, 14)),
      keep(new THREE.MeshBasicMaterial({ color })),
    );
    const halo = new THREE.Sprite(
      keep(
        new THREE.SpriteMaterial({
          map: glowTex,
          color,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    halo.scale.setScalar(2.6);
    node.add(halo);
    group.add(node);
    const tg = keep(new THREE.BufferGeometry());
    tg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
    const tc = new Float32Array(TRAIL * 3);
    for (let k = 0; k < TRAIL; k++) {
      const f = 1 - k / TRAIL;
      tc.set([color.r * f, color.g * f, color.b * f], k * 3);
    }
    tg.setAttribute("color", new THREE.BufferAttribute(tc, 3));
    const trail = new THREE.Line(
      tg,
      keep(
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    lights.add(trail);
    world.add(group);
    orbits.push({
      group,
      radius: o.r,
      speed: o.speed,
      phase: i * 1.3,
      node,
      trail,
      history: [],
      color,
    });
  });

  // Data packets between agents and the core.
  type Packet = { mesh: T.Sprite; from: number; t: number; speed: number; inward: boolean };
  const packets: Packet[] = [];
  for (let i = 0; i < (small ? 10 : 22); i++) {
    const s = new THREE.Sprite(
      keep(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: "#e9d5ff",
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    s.scale.setScalar(0.9);
    world.add(s);
    packets.push({
      mesh: s,
      from: i % 5,
      t: Math.random(),
      speed: 0.25 + Math.random() * 0.35,
      inward: i % 2 === 0,
    });
  }

  /* ---- Post-processing: bloom for the glow ---- */
  const composer = new A.EffectComposer(renderer);
  composer.addPass(new A.RenderPass(scene, camera));
  const bloomPass = new A.UnrealBloomPass(
    new THREE.Vector2(256, 256),
    small ? 0.55 : 0.7,
    0.55,
    0.28,
  );
  composer.addPass(bloomPass);
  composer.addPass(new A.OutputPass());

  /* ---- Layout ---- */
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloomPass.resolution.set(w / 2, h / 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const wide = w >= 1024;
    world.position.set(wide ? 9 : 0, 0, 0);
    world.scale.setScalar(wide ? 1 : 0.9);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  // Pointer parallax.
  const pointer = new THREE.Vector2();
  const onPointer = (e: PointerEvent) => {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  /* ---- Loop ---- */
  const timer = new THREE.Timer();
  const camTarget = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  let frame = 0;
  let visible = true;
  let first = true;

  const nodeWorld = (o: Orbit, time: number, out: T.Vector3) => {
    const a = o.phase + time * o.speed;
    o.node.position.set(Math.cos(a) * o.radius, 0, Math.sin(a) * o.radius);
    o.group.updateMatrixWorld();
    return out.copy(o.node.position).applyMatrix4(o.group.matrix);
  };

  const tick = () => {
    frame = 0;
    if (!visible || document.hidden) return;
    timer.update();
    const time = still ? 4 : timer.getElapsed();
    const scrolled = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));

    galaxy.rotation.y = time * 0.035;
    starHolder.rotation.y = Math.sin(time * 0.45) * 0.55 + pointer.x * 0.35;
    starHolder.rotation.x = Math.sin(time * 0.3) * 0.12 - pointer.y * 0.2;
    starHolder.position.y = Math.sin(time * 0.9) * 0.25;
    glow.material.opacity = 0.55 + Math.sin(time * 1.6) * 0.12;

    pulses.forEach((p, i) => {
      const f = (((time * 0.33 + i / pulses.length) % 1) + 1) % 1;
      p.scale.setScalar(3 + f * 15);
      (p.material as T.MeshBasicMaterial).opacity = (1 - f) * 0.5;
    });

    for (const o of orbits) {
      const wpos = nodeWorld(o, time, tmp);
      o.history.unshift(wpos.clone());
      if (o.history.length > TRAIL) o.history.pop();
      const arr = o.trail.geometry.attributes.position.array as Float32Array;
      for (let k = 0; k < TRAIL; k++) {
        const v = o.history[Math.min(k, o.history.length - 1)];
        arr[k * 3] = v.x;
        arr[k * 3 + 1] = v.y;
        arr[k * 3 + 2] = v.z;
      }
      o.trail.geometry.attributes.position.needsUpdate = true;
    }

    for (const p of packets) {
      p.t += (still ? 0 : 0.016) * p.speed;
      if (p.t >= 1) {
        p.t = 0;
        p.from = Math.floor(Math.random() * orbits.length);
        p.inward = !p.inward;
      }
      const nodePos = orbits[p.from].history[0] ?? tmp.set(0, 0, 0);
      const f = p.inward ? p.t : 1 - p.t;
      // A gentle arc between the node and the core.
      const lift = Math.sin(f * Math.PI) * 1.6;
      p.mesh.position.set(nodePos.x * (1 - f), nodePos.y * (1 - f) + lift, nodePos.z * (1 - f));
      (p.mesh.material as T.SpriteMaterial).opacity = Math.sin(f * Math.PI);
    }

    camTarget.set(pointer.x * 2.2, -pointer.y * 1.4 + 3 + scrolled * 6, 34 - scrolled * 6);
    if (first || still) camera.position.copy(camTarget);
    else camera.position.lerp(camTarget, 0.05);
    camera.lookAt(world.position.x * 0.55, world.position.y * 0.55 + scrolled * 2, 0);

    composer.render();
    if (first) {
      first = false;
      onReady();
    }
    if (!still) frame = requestAnimationFrame(tick);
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
    window.removeEventListener("pointermove", onPointer);
    document.removeEventListener("visibilitychange", onVis);
    disposables.forEach((d) => d.dispose());
    composer.dispose();
    renderer.dispose();
  };
}

function radialTexture(THREE: Three, stops: [string, string, string]) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(0.35, stops[1]);
  grad.addColorStop(1, stops[2]);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
