"use client";

import { ArrowDown, ArrowRight, MapPin } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type * as T from "three";

import { cn } from "@/lib/utils";

export type TourStop = {
  monument: string;
  name: string;
  where: string;
  section: string;
  sectionLabel: string;
  blurb: string;
};

const Y = "#ffd400";
const PINK = "#ff2e93";
const ORANGE = "#ff5a1f";
const INK = "#0e0e0e";

/* ------------------------------------------------------------------------------------------ */
/* Scroll choreography: the auto drives between stops and dwells at each one.               */
/* ------------------------------------------------------------------------------------------ */

function plan(n: number) {
  const seg = 1 / (n + 0.6);
  const stopsT = Array.from({ length: n }, (_, i) => (n === 1 ? 0.5 : 0.07 + (i * 0.86) / (n - 1)));
  const arrive = stopsT.map((_, i) => seg * (i + 0.55));
  const leave = stopsT.map((_, i) => seg * (i + 1));
  // Knots (scroll progress → road position): drive, dwell, drive, dwell, … then on to the end.
  const knots: [number, number][] = [[0, 0]];
  stopsT.forEach((t, i) => {
    knots.push([arrive[i], t], [leave[i], t]);
  });
  knots.push([1, 1]);
  const roadAt = (p: number) => {
    for (let i = 1; i < knots.length; i++) {
      const [p0, t0] = knots[i - 1];
      const [p1, t1] = knots[i];
      if (p <= p1) return p1 === p0 ? t1 : t0 + ((p - p0) / (p1 - p0)) * (t1 - t0);
    }
    return 1;
  };
  return { seg, stopsT, arrive, leave, roadAt };
}

/* ------------------------------------------------------------------------------------------ */
/* The component.                                                                             */
/* ------------------------------------------------------------------------------------------ */

/**
 * A 3D auto-rickshaw ride through Bombay at dusk. As you scroll through this section, the
 * auto drives a seaside road from Colaba to Goregaon, stopping at a landmark for each part of
 * the page (Gateway of India, CST, Marine Drive, the Sea Link, the venue, a chai tapri). Each
 * stop shows a card that jumps to its section; the station map jumps the auto to any stop.
 *
 * three.js is loaded only when this section nears the screen, the scene is built from simple
 * shapes in code (no model downloads), rendering pauses off-screen, and without WebGL the stops
 * are shown as a plain list.
 */
export function AutoTour({ stops }: { stops: TourStop[] }) {
  const outer = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progress = useRef(0);
  const [p, setP] = useState(0);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [noGl, setNoGl] = useState(false);
  const choreo = useMemo(() => plan(stops.length), [stops.length]);

  // Scroll progress through the section.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = outer.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const v = Math.min(1, Math.max(0, -r.top / span));
      progress.current = v;
      setP(v);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Load three.js only when the section is about to be seen.
  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), {
      rootMargin: "800px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near || !canvasRef.current) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      const THREE = await import("three");
      if (cancelled || !canvasRef.current) return;
      try {
        dispose = await buildScene(THREE, canvasRef.current, stops, choreo, progress, () =>
          setReady(true),
        );
      } catch {
        setNoGl(true);
      }
    })();
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [near, stops, choreo]);

  const jumpToStop = useCallback(
    (i: number) => {
      const el = outer.current;
      if (!el) return;
      const target = choreo.arrive[i] + (choreo.leave[i] - choreo.arrive[i]) * 0.35;
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: top + target * (el.offsetHeight - window.innerHeight),
        behavior: "smooth",
      });
    },
    [choreo],
  );

  const goToSection = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Which stop the auto is at (or heading to), for the overlay.
  let at = -1;
  choreo.arrive.forEach((a, i) => {
    if (p >= a - choreo.seg * 0.12 && p <= choreo.leave[i] + choreo.seg * 0.04) at = i;
  });
  let passed = -1;
  choreo.arrive.forEach((a, i) => {
    if (p >= a - choreo.seg * 0.12) passed = i;
  });
  const intro = p < choreo.arrive[0] - choreo.seg * 0.25;
  const done = p > choreo.leave[stops.length - 1] + choreo.seg * 0.2;
  const km = choreo.roadAt(p) * 32;
  const fare = Math.round(26 + Math.max(0, km - 1.5) * 17);

  if (noGl) {
    return (
      <section id="auto-tour" className="py-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <p className="bh-mono text-[11px] text-[#ff2e93]">Auto tour</p>
          <ol className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stops.map((s, i) => (
              <li key={s.section} className="bh-card p-6">
                <p className="bh-mono text-[10px] text-[#ff2e93]">
                  Stop {String(i + 1).padStart(2, "0")} · {s.sectionLabel}
                </p>
                <p className="bh-display mt-2 text-[1.8rem] text-[#ffd400]">{s.name}</p>
                <p className="text-muted mt-2 text-sm">{s.blurb}</p>
                <button
                  type="button"
                  onClick={() => goToSection(s.section)}
                  className="bh-mono mt-4 inline-flex items-center gap-2 text-[11px] text-[#ffd400]"
                >
                  {s.sectionLabel} <ArrowRight className="size-3.5" />
                </button>
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  return (
    <section
      id="auto-tour"
      ref={outer}
      aria-label="A 3D auto-rickshaw tour of Bombay and of this page"
      className="relative"
      style={{ height: `${(stops.length + 1.6) * 100}svh` }}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden border-y-4 border-[#ffd400] bg-[#120a1c]">
        <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-hidden="true" />
        {!ready ? (
          <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(70%_60%_at_50%_80%,rgb(255_90_31/0.35),transparent_70%)]">
            <p className="bh-mono animate-pulse text-[12px] text-[#ffd400]">Calling an auto…</p>
          </div>
        ) : null}

        {/* Top bar: what this is, and the stop. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent px-4 pt-24 pb-10 sm:px-8 sm:pt-28">
          <div className="mx-auto flex max-w-[1240px] items-start justify-between gap-4">
            <div>
              <p className="bh-mono text-[11px] text-[#ff2e93]">
                The auto tour · Colaba → Goregaon
              </p>
              <p className="bh-display mt-2 text-[clamp(1.8rem,4vw,3rem)] text-[#ffd400]">
                {at >= 0 ? stops[at].name : done ? "Pahunch gaye!" : "Hop in, bhidu."}
              </p>
            </div>
            {/* Auto meter. */}
            <div className="bh-led hidden shrink-0 rounded-md px-4 py-2 text-right sm:block">
              <p className="bh-mono bh-led-text text-[10px]">Meter</p>
              <p className="bh-mono bh-led-text text-[18px] tracking-[0.1em] tabular-nums">
                {km.toFixed(1)} km · ₹{fare}
              </p>
            </div>
          </div>
        </div>

        {/* Intro hint. */}
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-28 text-center transition-opacity duration-500 sm:bottom-24",
            intro ? "opacity-100" : "opacity-0",
          )}
        >
          <p className="text-lg font-semibold text-[#fff8e1] drop-shadow">
            Scroll to ride through Bombay. Every landmark opens a part of the page.
          </p>
          <ArrowDown className="mx-auto mt-3 size-6 animate-bounce text-[#ffd400]" />
        </div>

        {/* Station map (desktop). */}
        <ol className="absolute top-1/2 right-6 hidden -translate-y-1/2 lg:block">
          <span
            aria-hidden="true"
            className="absolute top-3 bottom-3 left-[9px] w-[3px] bg-[#ffd400]/25"
          />
          {stops.map((s, i) => (
            <li key={s.section} className="relative">
              <button
                type="button"
                onClick={() => jumpToStop(i)}
                className="group flex items-center gap-3 py-2 text-left"
                aria-current={at === i ? "step" : undefined}
              >
                <span
                  className={cn(
                    "relative z-10 size-[21px] shrink-0 rounded-full border-[3px] transition-colors",
                    at === i
                      ? "bh-stop-live border-[#ff2e93] bg-[#ffd400]"
                      : i <= passed
                        ? "border-[#0e0e0e] bg-[#ffd400]"
                        : "border-[#ffd400] bg-[#120a1c]",
                  )}
                />
                <span
                  className={cn(
                    "bh-mono rounded-sm px-2 py-1 text-[10.5px] transition-colors",
                    at === i
                      ? "bg-[#ffd400] text-[#0e0e0e]"
                      : "bg-black/50 text-[#fff8e1]/80 group-hover:text-[#ffd400]",
                  )}
                >
                  {s.name}
                </span>
              </button>
            </li>
          ))}
        </ol>

        {/* Stop dots (phones). */}
        <div className="absolute top-[11.5rem] left-1/2 flex -translate-x-1/2 gap-2 sm:top-[13rem] lg:hidden">
          {stops.map((s, i) => (
            <button
              key={s.section}
              type="button"
              onClick={() => jumpToStop(i)}
              aria-label={`Drive to ${s.name}`}
              className={cn(
                "size-3 rounded-full border-2 border-[#ffd400]",
                at === i ? "bg-[#ff2e93]" : i <= passed ? "bg-[#ffd400]" : "bg-transparent",
              )}
            />
          ))}
        </div>

        {/* Stop card. */}
        {stops.map((s, i) => (
          <div
            key={s.section}
            className={cn(
              "absolute inset-x-4 bottom-[96px] transition-[opacity,transform] duration-500 sm:inset-x-auto sm:bottom-10 sm:left-8 sm:w-[420px]",
              at === i
                ? "translate-y-0 opacity-100"
                : "pointer-events-none translate-y-6 opacity-0",
            )}
          >
            <div className="border-2 border-[#ffd400] bg-[#0e0e0e]/92 p-5 shadow-[6px_6px_0_#ff2e93] backdrop-blur-md sm:p-6">
              <p className="bh-mono text-[10.5px] text-[#ff2e93]">
                Stop {String(i + 1).padStart(2, "0")} · {s.sectionLabel}
              </p>
              <p className="bh-display mt-2 text-[2rem] text-[#ffd400]">{s.name}</p>
              <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-[#fff8e1]/60">
                <MapPin className="size-3.5" /> {s.where}
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-[#fff8e1]/85">{s.blurb}</p>
              <button
                type="button"
                onClick={() => goToSection(s.section)}
                tabIndex={at === i ? 0 : -1}
                className="bh-mono mt-5 inline-flex items-center gap-2 bg-[#ffd400] px-4 py-2.5 text-[11px] text-[#0e0e0e] shadow-[3px_3px_0_#ff2e93] transition-transform hover:-translate-y-0.5"
              >
                Explore {s.sectionLabel} <ArrowRight className="size-3.5" />
              </button>
            </div>
          </div>
        ))}

        {/* End. */}
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-24 text-center transition-opacity duration-500",
            done ? "opacity-100" : "opacity-0",
          )}
        >
          <p className="text-lg font-semibold text-[#fff8e1]">
            Ride complete. Keep scrolling to explore every stop.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Scene.                                                                                     */
/* ------------------------------------------------------------------------------------------ */

type Three = typeof import("three");

async function buildScene(
  THREE: Three,
  canvas: HTMLCanvasElement,
  stops: TourStop[],
  choreo: ReturnType<typeof plan>,
  progress: { current: number },
  onReady: () => void,
) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.innerWidth < 760;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(small ? 1.5 : 1.75, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const fogColor = new THREE.Color("#3a1430");
  scene.fog = new THREE.Fog(fogColor, 45, 210);
  scene.background = skyTexture(THREE);

  const camera = new THREE.PerspectiveCamera(small ? 62 : 50, 1, 0.1, 900);

  // Fonts for painted signs.
  await document.fonts.ready;
  const displayFamily = pickFamily(".bh-display", "Impact, sans-serif");
  const monoFamily = pickFamily(".bh-mono", "monospace");

  const disposables: { dispose: () => void }[] = [];
  const keep = <D extends { dispose: () => void }>(d: D) => (disposables.push(d), d);
  const mats = new Map<string, T.Material>();
  const lambert = (color: string, extra: Record<string, unknown> = {}) => {
    const key = color + JSON.stringify(extra);
    let m = mats.get(key);
    if (!m) {
      m = keep(new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra }));
      mats.set(key, m);
    }
    return m;
  };
  const basic = (color: string, extra: Record<string, unknown> = {}) =>
    keep(new THREE.MeshBasicMaterial({ color, ...extra }));
  const box = (w: number, h: number, d: number) => keep(new THREE.BoxGeometry(w, h, d));
  const mesh = (g: T.BufferGeometry, m: T.Material, shadow = true) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = shadow;
    o.receiveShadow = shadow;
    return o;
  };
  const label = (
    text: string,
    opts: { w: number; h: number; bg: string; fg: string; font: string; size: number },
  ) => {
    const c = document.createElement("canvas");
    c.width = opts.w;
    c.height = opts.h;
    const g = c.getContext("2d")!;
    if (opts.bg !== "transparent") {
      g.fillStyle = opts.bg;
      g.fillRect(0, 0, c.width, c.height);
    }
    g.fillStyle = opts.fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `${opts.size}px ${opts.font}`;
    g.fillText(text, c.width / 2, c.height / 2 + opts.size * 0.04);
    const t = keep(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  /* ---- Lights ---- */
  scene.add(new THREE.HemisphereLight("#ffc29a", "#1a0f24", 1.25));
  const sun = new THREE.DirectionalLight("#ffd2a6", 1.6);
  sun.castShadow = !small;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.camera.far = 120;
  scene.add(sun, sun.target);

  /* ---- Road ---- */
  const curve = new THREE.CatmullRomCurve3(
    [
      [0, 0, 30],
      [2, 0, 0],
      [7, 0, -40],
      [-3, 0, -85],
      [6, 0, -130],
      [-2, 0, -175],
      [-7, 0, -215],
      [3, 0, -260],
      [0, 0, -305],
      [4, 0, -340],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  const length = curve.getLength();
  const up = new THREE.Vector3(0, 1, 0);
  const frameAt = (t: number) => {
    const pos = curve.getPointAt(Math.min(1, Math.max(0, t)));
    const tan = curve.getTangentAt(Math.min(1, Math.max(0, t))).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize(); // driver's right
    return { pos, tan, side };
  };

  const ribbon = (offsetA: number, offsetB: number, y: number, material: T.Material) => {
    const n = 500;
    const verts: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= n; i++) {
      const { pos, side } = frameAt(i / n);
      const a = pos.clone().addScaledVector(side, offsetA);
      const b = pos.clone().addScaledVector(side, offsetB);
      verts.push(a.x, y, a.z, b.x, y, b.z);
      if (i < n) {
        const k = i * 2;
        index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const m = mesh(g, material, false);
    m.receiveShadow = true;
    return m;
  };
  const W = 3.6;
  scene.add(ribbon(-W - 1.6, W + 1.6, 0.01, lambert("#2c2a2f")));
  scene.add(ribbon(-W, W, 0.03, lambert("#1d1c20")));
  scene.add(ribbon(-W, -W + 0.18, 0.04, basic(Y)));
  scene.add(ribbon(W - 0.18, W, 0.04, basic(Y)));

  // Centre dashes.
  {
    const count = Math.floor(length / 4);
    const dashes = new THREE.InstancedMesh(box(0.16, 0.02, 1.8), basic("#f5f0dc"), count);
    const m4 = new THREE.Matrix4();
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const { pos, tan } = frameAt(i / count);
      o.position.set(pos.x, 0.05, pos.z);
      o.lookAt(pos.clone().add(tan));
      o.updateMatrix();
      m4.copy(o.matrix);
      dashes.setMatrixAt(i, m4);
    }
    scene.add(dashes);
  }

  // Ground (city side) and the Arabian Sea (left side).
  const ground = mesh(keep(new THREE.PlaneGeometry(260, 460)), lambert("#1b1520"), false);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(-16 + 130, -0.02, -150);
  ground.receiveShadow = true;
  scene.add(ground);
  const seaMat = keep(
    new THREE.MeshLambertMaterial({ color: "#123547", emissive: "#0b2230", flatShading: true }),
  );
  const seaGeo = keep(new THREE.PlaneGeometry(600, 460, 60, 46));
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(-16 - 300, -0.6, -150);
  scene.add(sea);
  const seaBase = Float32Array.from(seaGeo.attributes.position.array as Float32Array);
  const seawall = mesh(box(1.2, 1.4, 460), lambert("#4a4450"));
  seawall.position.set(-16, -0.1, -150);
  scene.add(seawall);

  /* ---- Street lamps ---- */
  {
    const every = 16;
    const count = Math.floor(length / every) * 2;
    const poles = new THREE.InstancedMesh(box(0.14, 4.4, 0.14), lambert("#2a2730"), count);
    const bulbs = new THREE.InstancedMesh(
      keep(new THREE.SphereGeometry(0.13, 8, 6)),
      basic("#ffc96a"),
      count,
    );
    const o = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < count / 2; i++) {
      const { pos, side } = frameAt((i + 0.5) / (count / 2));
      for (const s of [-1, 1]) {
        const at = pos.clone().addScaledVector(side, s * (W + 1.2));
        o.position.set(at.x, 2.2, at.z);
        o.rotation.set(0, 0, 0);
        o.updateMatrix();
        poles.setMatrixAt(k, o.matrix);
        o.position.set(at.x - side.x * s * 0.5, 4.4, at.z - side.z * s * 0.5);
        o.updateMatrix();
        bulbs.setMatrixAt(k, o.matrix);
        k++;
      }
    }
    scene.add(poles, bulbs);
  }

  /* ---- Skyline (city side) ---- */
  {
    const tex = windowsTexture(THREE);
    keep(tex);
    const mat = keep(
      new THREE.MeshLambertMaterial({
        color: "#1a1420",
        emissive: "#ffcf6a",
        emissiveMap: tex,
        emissiveIntensity: 0.9,
      }),
    );
    // Where the landmarks stand (same placement as below), so the skyline leaves them room.
    const clear = stops.map((st, i) => {
      const f = frameAt(choreo.stopsT[i]);
      const pl =
        st.monument === "venue" || st.monument === "cst" || st.monument === "tapri" ? 1 : -1;
      return f.pos.clone().addScaledVector(f.side, pl * 20);
    });
    const count = small ? 70 : 130;
    const towers = new THREE.InstancedMesh(box(1, 1, 1), mat, count);
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const z = 40 - Math.random() * 420;
      const x = 34 + Math.random() * 90;
      if (clear.some((c) => Math.hypot(c.x - x, c.z - z) < 26)) {
        o.scale.set(0, 0, 0);
        o.updateMatrix();
        towers.setMatrixAt(i, o.matrix);
        continue;
      }
      const h = 8 + Math.random() ** 1.6 * 46;
      const w = 5 + Math.random() * 8;
      o.position.set(x, h / 2, z);
      o.scale.set(w, h, w);
      o.rotation.y = Math.random() * 0.4;
      o.updateMatrix();
      towers.setMatrixAt(i, o.matrix);
    }
    scene.add(towers);
  }

  /* ---- Sun on the horizon ---- */
  const sunDisc = new THREE.Mesh(
    keep(new THREE.CircleGeometry(34, 48)),
    basic(ORANGE, { fog: false }),
  );
  sunDisc.position.set(-60, 26, -520);
  scene.add(sunDisc);

  /* ---- The auto-rickshaw ---- */
  const auto = buildAuto(THREE, { lambert, basic, box, mesh, keep, label, displayFamily });
  scene.add(auto.group);

  /* ---- Traffic: kaali-peeli taxis and a BEST bus on the other lane ---- */
  const traffic = [
    { obj: buildTaxi(THREE, { lambert, basic, box, mesh }), t: 0.18, speed: 0.012 },
    { obj: buildTaxi(THREE, { lambert, basic, box, mesh }), t: 0.52, speed: 0.01 },
    { obj: buildBus(THREE, { lambert, basic, box, mesh }), t: 0.78, speed: 0.007 },
    { obj: buildTaxi(THREE, { lambert, basic, box, mesh }), t: 0.95, speed: 0.011 },
  ];
  traffic.forEach((v) => scene.add(v.obj));

  /* ---- Landmarks ---- */
  const kit = { lambert, basic, box, mesh, keep, label, displayFamily, monoFamily };
  const placements: Record<string, { side: number; dist: number; height: number }> = {
    gateway: { side: -1, dist: 20, height: 16 },
    cst: { side: 1, dist: 21, height: 17 },
    marine: { side: -1, dist: 10, height: 6 },
    sealink: { side: -1, dist: 30, height: 30 },
    venue: { side: 1, dist: 20, height: 28 },
    tapri: { side: 1, dist: 9.5, height: 6 },
  };
  const landmarks: { pos: T.Vector3; height: number; update?: (time: number) => void }[] = [];
  stops.forEach((s, i) => {
    const place = placements[s.monument] ?? { side: 1, dist: 18, height: 12 };
    const { pos, side } = frameAt(choreo.stopsT[i]);
    const built = buildLandmark(THREE, s.monument, kit);
    const at = pos.clone().addScaledVector(side, place.side * place.dist);
    built.group.position.set(at.x, 0, at.z);
    built.group.lookAt(pos.x, 0, pos.z);
    scene.add(built.group);
    landmarks.push({ pos: at, height: place.height, update: built.update });
  });

  /* ---- Kites ---- */
  const kites: { obj: T.Object3D; base: T.Vector3; phase: number }[] = [];
  {
    const shape = new THREE.Shape();
    shape.moveTo(0, 1.4);
    shape.lineTo(1, 0);
    shape.lineTo(0, -1.6);
    shape.lineTo(-1, 0);
    shape.closePath();
    const g = keep(new THREE.ShapeGeometry(shape));
    const colors = [PINK, ORANGE, Y, PINK, "#2ec4ff", ORANGE, PINK];
    colors.forEach((c, i) => {
      const t = (i + 0.5) / colors.length;
      const { pos, side } = frameAt(t);
      const base = pos.clone().addScaledVector(side, (i % 2 ? 1 : -1) * (12 + (i % 3) * 6));
      base.y = 16 + (i % 4) * 4;
      const kite = new THREE.Group();
      kite.add(new THREE.Mesh(g, basic(c, { side: THREE.DoubleSide })));
      const tail = new THREE.Mesh(box(0.08, 3, 0.08), basic(c));
      tail.position.y = -3;
      kite.add(tail);
      kite.position.copy(base);
      scene.add(kite);
      kites.push({ obj: kite, base, phase: i * 1.3 });
    });
  }

  /* ---- Loop ---- */
  let t = choreo.roadAt(progress.current);
  let prevT = t;
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  let first = true;
  let visible = true;
  let frame = 0;
  const timer = new THREE.Timer();

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const tick = () => {
    frame = 0;
    if (!visible || document.hidden) return;
    timer.update();
    const time = timer.getElapsed();
    const target = choreo.roadAt(progress.current);
    t += (target - t) * (still ? 1 : 0.075);
    const moved = (t - prevT) * length;
    prevT = t;

    // Drive on the left, as in India.
    const { pos, tan, side } = frameAt(t);
    const lane = pos.clone().addScaledVector(side, -1.6);
    auto.group.position.set(
      lane.x,
      Math.abs(moved) > 0.002 && !still ? Math.sin(time * 26) * 0.03 : 0,
      lane.z,
    );
    auto.group.lookAt(lane.clone().add(tan));
    auto.spin(moved);
    auto.update(time, Math.abs(moved));

    // Camera: chase behind, swinging to frame the landmark at a stop.
    let w = 0;
    let focus = null as T.Vector3 | null;
    let focusH = 0;
    choreo.stopsT.forEach((st, i) => {
      const d = Math.abs(t - st);
      const k = 1 - smooth(0, 0.045, d);
      if (k > w) {
        w = k;
        focus = landmarks[i]?.pos ?? null;
        focusH = landmarks[i]?.height ?? 10;
      }
    });
    const back = small ? 12 : 10;
    const desiredPos = lane
      .clone()
      .addScaledVector(tan, -back)
      .addScaledVector(up, small ? 6 : 5)
      .addScaledVector(side, 1.5);
    const desiredLook = lane.clone().addScaledVector(tan, 9).addScaledVector(up, 1.4);
    if (focus) {
      const f: T.Vector3 = focus;
      const away = lane.clone().sub(f).setY(0).normalize();
      const view = lane
        .clone()
        .addScaledVector(away, (small ? 9 : 7) + focusH * 0.3)
        .addScaledVector(tan, -6 - focusH * 0.25)
        .addScaledVector(up, 4 + focusH * 0.15);
      desiredPos.lerp(view, w * 0.85);
      desiredLook.lerp(f.clone().addScaledVector(up, focusH * 0.42), w * 0.75);
    }
    if (first || still) {
      camPos.copy(desiredPos);
      camLook.copy(desiredLook);
      first = false;
    } else {
      camPos.lerp(desiredPos, 0.06);
      camLook.lerp(desiredLook, 0.08);
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    // Sun light follows the auto so its shadow stays crisp.
    sun.position.copy(lane).add(new THREE.Vector3(-14, 22, -10));
    sun.target.position.copy(lane);
    sunDisc.lookAt(camera.position);

    // Traffic on the other lane.
    traffic.forEach((v) => {
      if (!still) v.t = (v.t - v.speed * 0.016 + 1) % 1;
      const f = frameAt(v.t);
      const p2 = f.pos.clone().addScaledVector(f.side, 1.6);
      v.obj.position.set(p2.x, 0, p2.z);
      v.obj.lookAt(p2.clone().sub(f.tan));
      v.obj.visible = w < 0.3 && v.obj.position.distanceTo(camera.position) > 14;
    });

    // Waves, kites, landmark details.
    if (!still) {
      const arr = seaGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 2] =
          seaBase[i + 2] +
          Math.sin(seaBase[i] * 0.08 + time * 1.2) * 0.35 +
          Math.cos(seaBase[i + 1] * 0.06 + time) * 0.25;
      }
      seaGeo.attributes.position.needsUpdate = true;
      kites.forEach((k) => {
        k.obj.position.set(
          k.base.x + Math.sin(time * 0.7 + k.phase) * 1.6,
          k.base.y + Math.sin(time * 1.1 + k.phase) * 1.2,
          k.base.z,
        );
        k.obj.rotation.set(
          0,
          Math.sin(time * 0.5 + k.phase) * 0.6,
          Math.sin(time * 1.3 + k.phase) * 0.25,
        );
      });
      landmarks.forEach((l) => l.update?.(time));
    }

    renderer.render(scene, camera);
    if (first === false) onReadyOnce();
    frame = requestAnimationFrame(tick);
  };

  let readied = false;
  const onReadyOnce = () => {
    if (readied) return;
    readied = true;
    onReady();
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
    disposables.forEach((d) => d.dispose());
    (scene.background as T.Texture | null)?.dispose();
    renderer.dispose();
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Helpers and models.                                                                        */
/* ------------------------------------------------------------------------------------------ */

function smooth(a: number, b: number, x: number) {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

/** The resolved font family of the first element matching `selector`, for canvas signs. */
function pickFamily(selector: string, fallback: string) {
  const el = document.querySelector(selector);
  return el ? getComputedStyle(el).fontFamily : fallback;
}

function skyTexture(THREE: Three) {
  const c = document.createElement("canvas");
  c.width = 8;
  c.height = 512;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#0d0820");
  grad.addColorStop(0.42, "#2a1238");
  grad.addColorStop(0.62, "#7a1f4a");
  grad.addColorStop(0.74, "#ff5a1f");
  grad.addColorStop(0.8, "#3a1430");
  grad.addColorStop(1, "#160c1c");
  g.fillStyle = grad;
  g.fillRect(0, 0, 8, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function windowsTexture(THREE: Three) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 10) {
    for (let x = 4; x < 64; x += 10) {
      if (Math.random() < 0.32) {
        g.fillStyle = Math.random() < 0.8 ? "#ffcf6a" : "#ff8fc3";
        g.fillRect(x, y, 5, 6);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Kit = {
  lambert: (color: string, extra?: Record<string, unknown>) => T.Material;
  basic: (color: string, extra?: Record<string, unknown>) => T.Material;
  box: (w: number, h: number, d: number) => T.BufferGeometry;
  mesh: (g: T.BufferGeometry, m: T.Material, shadow?: boolean) => T.Mesh;
};
type FullKit = Kit & {
  keep: <D extends { dispose: () => void }>(d: D) => D;
  label: (
    text: string,
    opts: { w: number; h: number; bg: string; fg: string; font: string; size: number },
  ) => T.Texture;
  displayFamily: string;
  monoFamily?: string;
};

/** Mumbai's kaali-peeli auto: black body, yellow canopy, three wheels; faces +z. */
function buildAuto(THREE: Three, k: FullKit) {
  const { lambert, basic, box, mesh, keep, label } = k;
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const black = lambert("#1f1f22");
  const yellow = lambert(Y);

  const chassis = mesh(box(1.7, 0.3, 2.9), black);
  chassis.position.set(0, 0.55, 0);
  const rear = mesh(box(1.7, 0.9, 1.5), black);
  rear.position.set(0, 1.05, -0.6);
  const front = mesh(box(1.3, 0.9, 1.0), black);
  front.position.set(0, 1.05, 0.95);
  const nose = mesh(box(0.7, 0.75, 0.5), black);
  nose.position.set(0, 0.95, 1.6);
  const stripe = mesh(box(1.72, 0.12, 2.6), basic(PINK));
  stripe.position.set(0, 1.12, -0.05);
  body.add(chassis, rear, front, nose, stripe);

  // Canopy: half-cylinder roof along the length.
  const roofGeo = keep(
    new THREE.CylinderGeometry(0.9, 0.9, 2.95, 20, 1, false, Math.PI / 2, Math.PI),
  );
  roofGeo.rotateX(Math.PI / 2); // axis along the auto, arc on top
  const roof = mesh(roofGeo, yellow);
  roof.scale.set(1, 0.5, 1);
  roof.position.set(0, 2.05, -0.05);
  const roofEdge = mesh(box(1.8, 0.12, 2.95), yellow);
  roofEdge.position.set(0, 2.02, -0.05);
  body.add(roof, roofEdge);
  for (const [x, z] of [
    [-0.78, 1.3],
    [0.78, 1.3],
    [-0.8, -1.3],
    [0.8, -1.3],
  ]) {
    const pillar = mesh(box(0.08, 0.9, 0.08), black);
    pillar.position.set(x, 1.55, z);
    body.add(pillar);
  }
  const glass = new THREE.Mesh(
    box(1.3, 0.6, 0.04),
    basic("#9fd8ff", { transparent: true, opacity: 0.55 }),
  );
  glass.position.set(0, 1.72, 1.36);
  glass.rotation.x = -0.18;
  body.add(glass);

  const headlight = new THREE.Mesh(keep(new THREE.SphereGeometry(0.14, 12, 8)), basic("#fff3c4"));
  headlight.position.set(0, 1.25, 1.88);
  body.add(headlight);

  for (const x of [-0.7, 0.7]) {
    const tail = new THREE.Mesh(box(0.22, 0.14, 0.04), basic("#ff2b3b"));
    tail.position.set(x, 1.15, -1.38);
    body.add(tail);
  }
  const guard = mesh(box(0.5, 0.12, 0.9), yellow);
  guard.position.set(0, 0.86, 1.3);
  body.add(guard);

  // Number plate at the back.
  const plate = new THREE.Mesh(
    box(0.9, 0.28, 0.02),
    keep(
      new THREE.MeshBasicMaterial({
        map: label("MH 01 BH 27", {
          w: 256,
          h: 80,
          bg: "#fff3c4",
          fg: INK,
          font: k.displayFamily,
          size: 54,
        }),
      }),
    ),
  );
  plate.position.set(0, 0.85, -1.37);
  plate.rotation.y = Math.PI;
  body.add(plate);

  // Wheels.
  const tyre = keep(new THREE.CylinderGeometry(0.4, 0.4, 0.28, 18));
  const hub = keep(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 10));
  const wheels: T.Object3D[] = [];
  for (const [x, z] of [
    [0, 1.3],
    [-0.88, -0.85],
    [0.88, -0.85],
  ]) {
    const w = new THREE.Group();
    const t = mesh(tyre, lambert("#0a0a0a"));
    t.rotation.z = Math.PI / 2;
    const h = mesh(hub, yellow);
    h.rotation.z = Math.PI / 2;
    const spoke = mesh(box(0.31, 0.62, 0.08), yellow);
    w.add(t, h, spoke);
    w.position.set(x, 0.4, z);
    group.add(w);
    wheels.push(w);
  }

  // Soft contact shadow.
  const blob = new THREE.Mesh(
    keep(new THREE.CircleGeometry(1.6, 24)),
    basic("#000", { transparent: true, opacity: 0.35, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.06;
  blob.scale.set(0.8, 1.3, 1);
  group.add(blob);

  return {
    group,
    spin(distance: number) {
      wheels.forEach((w) => (w.rotation.x += distance / 0.4));
    },
    update(time: number, speed: number) {
      body.rotation.z = Math.sin(time * 9) * Math.min(0.03, speed * 0.2);
    },
  };
}

/** A Premier Padmini kaali-peeli taxi; faces +z. */
function buildTaxi(THREE: Three, k: Kit) {
  const g = new THREE.Group();
  const lower = k.mesh(k.box(1.7, 0.7, 3.8), k.lambert("#111"));
  lower.position.y = 0.75;
  const upper = k.mesh(k.box(1.5, 0.65, 2.1), k.lambert(Y));
  upper.position.set(0, 1.4, -0.2);
  const sign = k.mesh(k.box(0.7, 0.25, 0.3), k.lambert(Y));
  sign.position.set(0, 1.85, -0.2);
  const lights = new THREE.Mesh(k.box(1.4, 0.16, 0.05), k.basic("#fff3c4"));
  lights.position.set(0, 0.85, 1.92);
  g.add(lower, upper, sign, lights);
  for (const [x, z] of [
    [-0.85, 1.2],
    [0.85, 1.2],
    [-0.85, -1.2],
    [0.85, -1.2],
  ]) {
    const w = k.mesh(k.box(0.25, 0.7, 0.7), k.lambert("#050505"));
    w.position.set(x, 0.35, z);
    g.add(w);
  }
  return g;
}

/** A red BEST double-decker; faces +z. */
function buildBus(THREE: Three, k: Kit) {
  const g = new THREE.Group();
  const body = k.mesh(k.box(2.5, 4.2, 9), k.lambert("#d21f26"));
  body.position.y = 2.45;
  const band = k.mesh(k.box(2.52, 0.3, 9.02), k.lambert("#f3e6c4"));
  band.position.y = 2.5;
  g.add(body, band);
  for (const y of [1.7, 3.55]) {
    for (const s of [-1, 1]) {
      const win = new THREE.Mesh(k.box(0.02, 0.8, 8), k.basic("#ffdf8a"));
      win.position.set(s * 1.26, y, 0);
      g.add(win);
    }
  }
  return g;
}

function buildLandmark(
  THREE: Three,
  kind: string,
  k: FullKit,
): { group: T.Group; update?: (time: number) => void } {
  switch (kind) {
    case "gateway":
      return gateway(THREE, k);
    case "cst":
      return cst(THREE, k);
    case "marine":
      return marine(THREE, k);
    case "sealink":
      return sealink(THREE, k);
    case "venue":
      return venue(THREE, k);
    default:
      return tapri(THREE, k);
  }
}

function onionDome(THREE: Three, k: FullKit, scale: number, color = Y) {
  const pts = [
    [0, 0],
    [1.15, 0],
    [1.35, 0.45],
    [1.3, 1.1],
    [0.95, 1.8],
    [0.45, 2.45],
    [0.12, 2.95],
    [0, 3.4],
  ].map(([x, y]) => new THREE.Vector2(x * scale, y * scale));
  const dome = k.mesh(k.keep(new THREE.LatheGeometry(pts, 16)), k.lambert(color));
  const finial = k.mesh(k.box(0.08 * scale, 0.9 * scale, 0.08 * scale), k.lambert(color));
  finial.position.y = 3.7 * scale;
  const g = new THREE.Group();
  g.add(dome, finial);
  return g;
}

/** Gateway of India, in poster yellow, on its jetty. Faces +z (the road). */
function gateway(THREE: Three, k: FullKit) {
  const g = new THREE.Group();
  const jetty = k.mesh(k.box(22, 1.2, 12), k.lambert("#3d3843"));
  jetty.position.y = -0.2;
  g.add(jetty);

  const shape = new THREE.Shape();
  shape.moveTo(-7.5, 0);
  shape.lineTo(-2.6, 0);
  shape.lineTo(-2.6, 5.2);
  shape.quadraticCurveTo(-2.6, 7.6, 0, 8.4);
  shape.quadraticCurveTo(2.6, 7.6, 2.6, 5.2);
  shape.lineTo(2.6, 0);
  shape.lineTo(7.5, 0);
  shape.lineTo(7.5, 9.5);
  shape.lineTo(-7.5, 9.5);
  shape.closePath();
  for (const cx of [-5.2, 5.2]) {
    const hole = new THREE.Path();
    hole.moveTo(cx - 0.9, 0.9);
    hole.lineTo(cx - 0.9, 2.6);
    hole.quadraticCurveTo(cx, 3.6, cx + 0.9, 2.6);
    hole.lineTo(cx + 0.9, 0.9);
    hole.closePath();
    shape.holes.push(hole);
    const jali = new THREE.Path();
    jali.moveTo(cx - 1, 4.6);
    jali.lineTo(cx - 1, 6.6);
    jali.quadraticCurveTo(cx, 7.8, cx + 1, 6.6);
    jali.lineTo(cx + 1, 4.6);
    jali.closePath();
    shape.holes.push(jali);
  }
  const geo = k.keep(new THREE.ExtrudeGeometry(shape, { depth: 3.4, bevelEnabled: false }));
  geo.translate(0, 0.4, -1.7);
  g.add(k.mesh(geo, k.lambert(Y)));

  const cornice = k.mesh(k.box(16.4, 0.7, 4.2), k.lambert(Y));
  cornice.position.y = 10.2;
  const attic = k.mesh(k.box(7.4, 2.8, 3.4), k.lambert(Y));
  attic.position.y = 11.9;
  g.add(cornice, attic);
  for (const x of [-6.1, 6.1]) {
    const tower = k.mesh(k.box(2.8, 4.4, 3.4), k.lambert(Y));
    tower.position.set(x, 12.6, 0);
    const d = onionDome(THREE, k, 1.15);
    d.position.set(x, 14.8, 0);
    g.add(tower, d);
  }
  for (const x of [-2.4, 2.4]) {
    const d = onionDome(THREE, k, 0.7);
    d.position.set(x, 13.3, 0);
    g.add(d);
  }
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 1.3),
    k.keep(
      new THREE.MeshBasicMaterial({
        map: k.label("</> GATEWAY TO CODE", {
          w: 640,
          h: 130,
          bg: INK,
          fg: Y,
          font: k.monoFamily ?? "monospace",
          size: 50,
        }),
      }),
    ),
  );
  sign.position.set(0, 11.9, 1.72);
  const prompt = new THREE.Mesh(
    new THREE.PlaneGeometry(3, 1.5),
    k.keep(
      new THREE.MeshBasicMaterial({
        map: k.label(">_", {
          w: 256,
          h: 128,
          bg: "transparent",
          fg: Y,
          font: k.monoFamily ?? "monospace",
          size: 96,
        }),
        transparent: true,
      }),
    ),
  );
  prompt.position.set(0, 3.2, 0);
  g.add(sign, prompt);
  let on = true;
  return {
    group: g,
    update(time: number) {
      const next = Math.floor(time * 2) % 2 === 0;
      if (next !== on) {
        on = next;
        prompt.visible = on;
      }
    },
  };
}

/** Chhatrapati Shivaji Terminus: sandstone front, orange central dome, turrets. */
function cst(THREE: Three, k: FullKit) {
  const g = new THREE.Group();
  const stone = k.lambert("#f0bd4d");
  const body = k.mesh(k.box(22, 7, 7), stone);
  body.position.y = 3.5;
  g.add(body);
  const windows = new THREE.InstancedMesh(k.box(0.8, 1.7, 0.1), k.lambert("#1c1015"), 40);
  const o = new THREE.Object3D();
  let n = 0;
  for (const y of [2, 5]) {
    for (let x = -9.6; x <= 9.6; x += 1.95) {
      if (Math.abs(x) < 3) continue;
      o.position.set(x, y, 3.52);
      o.updateMatrix();
      windows.setMatrixAt(n++, o.matrix);
    }
  }
  windows.count = n;
  g.add(windows);
  const centre = k.mesh(k.box(6.5, 5, 7.2), stone);
  centre.position.y = 9.5;
  const dome = k.mesh(
    k.keep(new THREE.SphereGeometry(3.4, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    k.lambert(ORANGE),
  );
  dome.position.y = 12;
  const spire = k.mesh(k.keep(new THREE.ConeGeometry(0.5, 3.4, 10)), k.lambert(ORANGE));
  spire.position.y = 17;
  const clock = new THREE.Mesh(k.keep(new THREE.CircleGeometry(1.2, 24)), k.basic("#fff3c4"));
  clock.position.set(0, 9.6, 3.62);
  const hands = new THREE.Mesh(k.box(0.12, 0.9, 0.02), k.basic(INK));
  hands.position.set(0, 9.85, 3.64);
  g.add(centre, dome, spire, clock, hands);
  for (const x of [-10.4, 10.4]) {
    for (const z of [-3, 3]) {
      const turret = k.mesh(k.keep(new THREE.CylinderGeometry(0.8, 0.9, 9.5, 10)), stone);
      turret.position.set(x, 4.75, z);
      const cap = k.mesh(k.keep(new THREE.ConeGeometry(1.05, 2.4, 10)), k.lambert(ORANGE));
      cap.position.set(x, 10.7, z);
      g.add(turret, cap);
    }
  }
  return { group: g };
}

/** Marine Drive: the Queen's Necklace of lights along a curved sea wall, with palms. */
function marine(THREE: Three, k: FullKit) {
  const g = new THREE.Group();
  const n = 22;
  const R = 34;
  const bulbs: T.Mesh[] = [];
  const glowMat = k.basic("#ffe08a");
  for (let i = 0; i < n; i++) {
    const a = -0.85 + (i / (n - 1)) * 1.7;
    const x = Math.sin(a) * R;
    const z = (Math.cos(a) - 1) * R * 0.55 - 2;
    const pole = k.mesh(k.box(0.12, 4.6, 0.12), k.lambert("#2a2730"));
    pole.position.set(x, 2.3, z);
    const bulb = new THREE.Mesh(k.keep(new THREE.SphereGeometry(0.26, 12, 8)), glowMat);
    bulb.position.set(x, 4.8, z);
    const halo = new THREE.Mesh(
      k.keep(new THREE.SphereGeometry(0.55, 12, 8)),
      k.basic("#ffd36a", { transparent: true, opacity: 0.18, depthWrite: false }),
    );
    halo.position.copy(bulb.position);
    const wall = k.mesh(k.box(3.3, 0.9, 0.6), k.lambert("#5a5262"));
    wall.position.set(x, 0.45, z - 0.8);
    wall.rotation.y = -a;
    g.add(pole, bulb, halo, wall);
    bulbs.push(halo);
  }
  for (const x of [-9, 3, 14]) {
    const trunk = k.mesh(
      k.keep(new THREE.CylinderGeometry(0.22, 0.34, 6.5, 7)),
      k.lambert("#5b3a22"),
    );
    trunk.position.set(x, 3.25, 2);
    trunk.rotation.z = 0.08;
    g.add(trunk);
    for (let j = 0; j < 6; j++) {
      const leaf = k.mesh(k.keep(new THREE.ConeGeometry(0.5, 3.4, 4)), k.lambert("#1f7a45"));
      leaf.position.set(x + 0.25, 6.6, 2);
      leaf.rotation.set(Math.PI / 2.3, (j / 6) * Math.PI * 2, 0, "YXZ");
      leaf.translateY(1.4);
      g.add(leaf);
    }
  }
  return {
    group: g,
    update(time: number) {
      bulbs.forEach((b, i) => {
        (b.material as T.MeshBasicMaterial).opacity = 0.14 + Math.sin(time * 2 + i * 0.4) * 0.06;
      });
    },
  };
}

/** Bandra–Worli Sea Link: cable-stayed pylons with yellow cable fans over the bay. */
function sealink(THREE: Three, k: FullKit) {
  const g = new THREE.Group();
  const deckY = 6;
  const deck = k.mesh(k.box(110, 0.8, 5), k.lambert("#2d2b33"));
  deck.position.set(0, deckY, 0);
  const edge = new THREE.Mesh(k.box(110, 0.15, 0.15), k.basic(Y));
  edge.position.set(0, deckY + 0.45, 2.5);
  g.add(deck, edge);
  for (let x = -50; x <= 50; x += 12) {
    const pier = k.mesh(
      k.keep(new THREE.CylinderGeometry(0.7, 0.9, deckY + 1, 8)),
      k.lambert("#5a5466"),
    );
    pier.position.set(x, (deckY - 1) / 2, 0);
    g.add(pier);
  }
  const pylonMat = k.lambert("#ece3cf");
  const cable: number[] = [];
  for (const px of [-16, 16]) {
    for (const s of [-1, 1]) {
      const leg = k.mesh(k.box(0.9, 24, 0.9), pylonMat);
      leg.position.set(px, deckY + 10.5, s * 1.7);
      leg.rotation.x = -s * 0.1;
      g.add(leg);
    }
    const mast = k.mesh(k.box(0.8, 7, 0.8), pylonMat);
    mast.position.set(px, deckY + 25.5, 0);
    g.add(mast);
    for (let i = 0; i < 9; i++) {
      const top = deckY + 21 + i * 0.7;
      for (const dir of [-1, 1]) {
        cable.push(px, top, 0, px + dir * (4 + i * 2.6), deckY + 0.4, 0);
      }
    }
  }
  const cg = k.keep(new THREE.BufferGeometry());
  cg.setAttribute("position", new THREE.Float32BufferAttribute(cable, 3));
  g.add(new THREE.LineSegments(cg, k.keep(new THREE.LineBasicMaterial({ color: Y }))));
  const lights = new THREE.InstancedMesh(
    k.keep(new THREE.SphereGeometry(0.18, 6, 4)),
    k.basic("#fff3c4"),
    28,
  );
  const o = new THREE.Object3D();
  for (let i = 0; i < 28; i++) {
    o.position.set(-54 + i * 4, deckY + 0.7, -2.6);
    o.updateMatrix();
    lights.setMatrixAt(i, o.matrix);
  }
  g.add(lights);
  return { group: g };
}

/** The venue: a glass tower in Goregaon East with a Bombay Hacks sign and a bobbing pin. */
function venue(THREE: Three, k: FullKit) {
  const g = new THREE.Group();
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#101a2a";
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 6; y < 256; y += 14) {
    for (let x = 6; x < 128; x += 14) {
      ctx.fillStyle = Math.random() < 0.55 ? "#ffd86b" : "#1d2c44";
      ctx.fillRect(x, y, 9, 9);
    }
  }
  const tex = k.keep(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  const glass = k.keep(
    new THREE.MeshLambertMaterial({
      map: tex,
      emissive: "#ffffff",
      emissiveMap: tex,
      emissiveIntensity: 0.55,
    }),
  );
  const tower = k.mesh(k.box(10, 26, 10), glass);
  tower.position.y = 13;
  const annex = k.mesh(k.box(8, 15, 8), glass);
  annex.position.set(10, 7.5, -2);
  const roof = k.mesh(k.box(10.6, 0.8, 10.6), k.lambert("#222"));
  roof.position.y = 26.4;
  g.add(tower, annex, roof);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 2.4),
    k.keep(
      new THREE.MeshBasicMaterial({
        map: k.label("BOMBAY HACKS", {
          w: 800,
          h: 190,
          bg: Y,
          fg: INK,
          font: k.displayFamily,
          size: 150,
        }),
      }),
    ),
  );
  sign.position.set(0, 28.4, 0);
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 1.1),
    k.keep(
      new THREE.MeshBasicMaterial({
        map: k.label("BLA BUSINESS PARK", {
          w: 700,
          h: 110,
          bg: INK,
          fg: Y,
          font: k.displayFamily,
          size: 80,
        }),
      }),
    ),
  );
  plaque.position.set(0, 2.2, 5.02);
  g.add(sign, plaque);
  const pin = new THREE.Group();
  const head = k.mesh(k.keep(new THREE.SphereGeometry(1.4, 18, 12)), k.basic(PINK));
  const tip = k.mesh(k.keep(new THREE.ConeGeometry(1.25, 2.6, 18)), k.basic(PINK));
  tip.rotation.x = Math.PI;
  tip.position.y = -1.9;
  const dot = k.mesh(k.keep(new THREE.SphereGeometry(0.55, 12, 8)), k.basic(Y));
  dot.position.z = 1.1;
  pin.add(head, tip, dot);
  pin.position.y = 34;
  g.add(pin);
  g.scale.setScalar(0.75);
  return {
    group: g,
    update(time: number) {
      pin.position.y = 34 + Math.sin(time * 2.2) * 0.8;
      pin.rotation.y = time * 1.2;
    },
  };
}

/** A cutting-chai tapri with a striped awning, a giant glass of chai and rising steam. */
function tapri(THREE: Three, k: FullKit) {
  const g = new THREE.Group();
  const wood = k.lambert("#6e3d1f");
  const counter = k.mesh(k.box(5, 1.4, 2), wood);
  counter.position.set(0, 0.7, 0);
  const back = k.mesh(k.box(5, 3.4, 0.4), wood);
  back.position.set(0, 1.7, -1.4);
  g.add(counter, back);
  for (const x of [-2.4, 2.4]) {
    const pole = k.mesh(k.box(0.14, 3.6, 0.14), k.lambert("#2a2730"));
    pole.position.set(x, 1.8, 1.2);
    g.add(pole);
  }
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? PINK : Y;
    ctx.fillRect(i * 32, 0, 32, 64);
  }
  const stripes = k.keep(new THREE.CanvasTexture(c));
  stripes.colorSpace = THREE.SRGBColorSpace;
  const awning = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 2.8),
    k.keep(new THREE.MeshLambertMaterial({ map: stripes, side: THREE.DoubleSide })),
  );
  awning.position.set(0, 3.7, 0.2);
  awning.rotation.x = -1.1;
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.9),
    k.keep(
      new THREE.MeshBasicMaterial({
        map: k.label("CUTTING CHAI", {
          w: 512,
          h: 144,
          bg: INK,
          fg: Y,
          font: k.displayFamily,
          size: 104,
        }),
      }),
    ),
  );
  board.position.set(0, 4.6, 1.05);
  g.add(awning, board);

  // Giant glass of chai.
  const glassPts = [
    [0, 0],
    [0.9, 0],
    [1.3, 3.2],
    [1.34, 3.2],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.Mesh(
    k.keep(new THREE.LatheGeometry(glassPts, 20)),
    k.basic("#ffffff", {
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const teaPts = [
    [0, 0.05],
    [0.86, 0.05],
    [1.13, 2.1],
    [0, 2.1],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const tea = k.mesh(k.keep(new THREE.LatheGeometry(teaPts, 20)), k.lambert("#c46a1d"));
  const cup = new THREE.Group();
  cup.add(tea, glass);
  cup.position.set(4.4, 0, 1.2);
  g.add(cup);
  const steam: T.Mesh[] = [];
  const steamMat = k.basic("#ffffff", { transparent: true, opacity: 0.35, depthWrite: false });
  for (let i = 0; i < 7; i++) {
    const puff = new THREE.Mesh(k.keep(new THREE.SphereGeometry(0.35, 8, 6)), steamMat);
    puff.position.set(4.4, 3.4 + i * 0.5, 1.2);
    g.add(puff);
    steam.push(puff);
  }
  g.scale.setScalar(1.5);
  return {
    group: g,
    update(time: number) {
      steam.forEach((s, i) => {
        const f = (time * 0.45 + i / steam.length) % 1;
        s.position.set(4.4 + Math.sin(f * 6 + i) * 0.35, 3.4 + f * 3.4, 1.2);
        s.scale.setScalar(0.6 + f * 1.1);
      });
    },
  };
}
