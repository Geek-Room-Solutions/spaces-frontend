import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Shared building blocks for the auto tour's 3D scene: the poster palette, cached materials
 * and geometries (all disposed together), canvas-painted signs, glow sprites, and the
 * procedural facade shader that lights the city's windows without any image downloads.
 */

export const Y = "#ffd400";
export const PINK = "#ff2e93";
export const ORANGE = "#ff5a1f";
export const INK = "#0e0e0e";
export const CREAM = "#fff8e1";

/** Dusk haze: the fog and the sky's horizon share it, so distance melts into the skyline. */
export const HAZE = "#3a1838";

type Disposable = { dispose: () => void };
type Extra = Record<string, unknown>;

export type FacadeOptions = {
  /** Window grid cell in metres: [width, floor height]. */
  cell?: [number, number];
  /** Wall margin around each window, as a fraction of the cell. */
  frame?: [number, number];
  /** Share of windows lit, 0–1 (varied per building around this value). */
  lit?: number;
  /** Unlit glass colour. */
  glass?: string;
  /** Brightness of lit windows. */
  strength?: number;
};

export type Kit = ReturnType<typeof createKit>;

export function createKit(fonts: { display: string; mono: string }) {
  const disposables = new Set<Disposable>();
  const keep = <D extends Disposable>(d: D): D => {
    disposables.add(d);
    return d;
  };

  const materials = new Map<string, THREE.Material>();
  const cachedMaterial = <M extends THREE.Material>(key: string, make: () => M): M => {
    let m = materials.get(key) as M | undefined;
    if (!m) {
      m = keep(make());
      materials.set(key, m);
    }
    return m;
  };
  const geometries = new Map<string, THREE.BufferGeometry>();
  const geo = <G extends THREE.BufferGeometry>(key: string, make: () => G): G => {
    let g = geometries.get(key) as G | undefined;
    if (!g) {
      g = keep(make());
      geometries.set(key, g);
    }
    return g;
  };

  const lambert = (color: string, extra: Extra = {}) =>
    cachedMaterial(
      `lambert:${color}:${JSON.stringify(extra)}`,
      () => new THREE.MeshLambertMaterial({ color, ...extra }),
    );
  const phong = (color: string, extra: Extra = {}) =>
    cachedMaterial(
      `phong:${color}:${JSON.stringify(extra)}`,
      () => new THREE.MeshPhongMaterial({ color, shininess: 60, ...extra }),
    );
  const basic = (color: string, extra: Extra = {}) =>
    cachedMaterial(
      `basic:${color}:${JSON.stringify(extra)}`,
      () => new THREE.MeshBasicMaterial({ color, ...extra }),
    );
  /** Additive glow (lamp pools, beams, halos): brightens what's behind, never darkens. */
  const glow = (color: string, opacity = 1, textured = true) =>
    cachedMaterial(
      `glow:${color}:${opacity}:${textured}`,
      () =>
        new THREE.MeshBasicMaterial({
          color,
          map: textured ? glowTexture() : null,
          transparent: true,
          opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: false,
        }),
    );

  let washTex: THREE.Texture | null = null;
  /** Floodlight and searchlight glow: additive, fading out toward the top. */
  let washSoftTex: THREE.Texture | null = null;
  /** Fades from the bottom up; `soft` also fades out toward both sides (for flat washes). */
  const washTexture = (soft: boolean) => {
    if (soft ? washSoftTex : washTex) return (soft ? washSoftTex : washTex)!;
    const W = soft ? 32 : 2;
    const H = 64;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d")!;
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      const v = Math.pow(1 - y / (H - 1), 1.6); // canvas row 0 is the top
      for (let x = 0; x < W; x++) {
        const u = soft ? Math.sin((Math.PI * (x + 0.5)) / W) ** 1.5 : 1;
        const k = Math.round(255 * v * u);
        const i = (y * W + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = k;
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    const t = keep(new THREE.CanvasTexture(c));
    if (soft) washSoftTex = t;
    else washTex = t;
    return t;
  };
  const wash = (color: string, opacity = 0.3, soft = true) =>
    cachedMaterial(`wash:${color}:${opacity}:${soft}`, () => {
      return new THREE.MeshBasicMaterial({
        color,
        alphaMap: washTexture(soft),
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      });
    });

  const box = (w: number, h: number, d: number) =>
    geo(`box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d));
  /** A unit box standing on y = 0, for scaled buildings that use the facade shader. */
  const unitBlock = () =>
    geo("unit-block", () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const cylinder = (rt: number, rb: number, h: number, seg = 12) =>
    geo(`cyl:${rt}:${rb}:${h}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
  const sphere = (r: number, w = 12, h = 8) =>
    geo(`sphere:${r}:${w}:${h}`, () => new THREE.SphereGeometry(r, w, h));
  const plane = (w: number, h: number) =>
    geo(`plane:${w}:${h}`, () => new THREE.PlaneGeometry(w, h));

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = shadow;
    o.receiveShadow = shadow;
    return o;
  };

  /** A sign painted on a canvas, in the page's poster fonts. */
  const label = (
    text: string,
    opts: {
      w: number;
      h: number;
      bg: string;
      fg: string;
      size: number;
      font?: "display" | "mono";
      border?: string;
    },
  ) => {
    const c = document.createElement("canvas");
    c.width = opts.w;
    c.height = opts.h;
    const g = c.getContext("2d")!;
    if (opts.bg !== "transparent") {
      g.fillStyle = opts.bg;
      g.fillRect(0, 0, c.width, c.height);
    }
    if (opts.border) {
      const lw = Math.max(4, opts.h * 0.06);
      g.strokeStyle = opts.border;
      g.lineWidth = lw;
      g.strokeRect(lw / 2, lw / 2, c.width - lw, c.height - lw);
    }
    g.fillStyle = opts.fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const family = opts.font === "mono" ? fonts.mono : fonts.display;
    let size = opts.size;
    g.font = `${size}px ${family}`;
    while (size > 10 && g.measureText(text).width > c.width * 0.9) {
      size -= 4;
      g.font = `${size}px ${family}`;
    }
    g.fillText(text, c.width / 2, c.height / 2 + size * 0.04);
    const t = keep(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  /** A flat sign: a plane carrying a painted label, lit or not. */
  const sign = (
    text: string,
    w: number,
    h: number,
    opts: { bg: string; fg: string; font?: "display" | "mono"; border?: string; px?: number },
  ) => {
    const px = opts.px ?? 128;
    const tex = label(text, {
      w: Math.round((px * w) / h),
      h: px,
      bg: opts.bg,
      fg: opts.fg,
      size: px * 0.72,
      font: opts.font,
      border: opts.border,
    });
    const m = keep(
      new THREE.MeshBasicMaterial({ map: tex, transparent: opts.bg === "transparent" }),
    );
    return new THREE.Mesh(plane(w, h), m);
  };

  let glowTex: THREE.Texture | null = null;
  /** A soft round falloff, for lamp pools, halos and point glows. */
  const glowTexture = () => {
    if (glowTex) return glowTex;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.25, "rgba(255,255,255,0.55)");
    grad.addColorStop(0.6, "rgba(255,255,255,0.12)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    glowTex = keep(new THREE.CanvasTexture(c));
    return glowTex;
  };

  /** Many small glowing lights in one draw call (lamps, the Queen's Necklace, ship lights). */
  const glowPoints = (
    positions: number[],
    color: string | number[],
    size: number,
    opts: { opacity?: number; fog?: boolean } = {},
  ) => {
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    const perVertex = Array.isArray(color);
    if (perVertex) g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
    const m = keep(
      new THREE.PointsMaterial({
        size,
        map: glowTexture(),
        color: perVertex ? "#ffffff" : color,
        vertexColors: perVertex,
        transparent: true,
        opacity: opts.opacity ?? 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
        fog: opts.fog ?? true,
      }),
    );
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    return p;
  };

  /**
   * A wall material whose windows are drawn by the shader from each block's own size, so a
   * thousand buildings of any shape share one material and one draw call. Use it on
   * `unitBlock()` meshes (scaled) or instances.
   */
  const facade = (color: string, opts: FacadeOptions = {}) =>
    cachedMaterial(`facade:${color}:${JSON.stringify(opts)}`, () => {
      const m = new THREE.MeshLambertMaterial({ color });
      const uniforms = {
        bhCell: { value: new THREE.Vector2(...(opts.cell ?? [2.4, 3.1])) },
        bhFrame: { value: new THREE.Vector2(...(opts.frame ?? [0.22, 0.26])) },
        bhLit: { value: opts.lit ?? 0.42 },
        bhGlass: { value: new THREE.Color(opts.glass ?? "#0d0b14") },
        bhStrength: { value: opts.strength ?? 1 },
      };
      m.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\nvarying vec3 vBhLocal;\nvarying vec3 vBhNormal;\nvarying vec3 vBhSeed;",
          )
          .replace(
            "#include <project_vertex>",
            `#include <project_vertex>
            mat4 bhM = modelMatrix;
            #ifdef USE_INSTANCING
              bhM = modelMatrix * instanceMatrix;
            #endif
            vec3 bhScale = vec3(length(bhM[0].xyz), length(bhM[1].xyz), length(bhM[2].xyz));
            vBhLocal = position * bhScale;
            vBhNormal = normal;
            vBhSeed = bhM[3].xyz;`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
            varying vec3 vBhLocal;
            varying vec3 vBhNormal;
            varying vec3 vBhSeed;
            uniform vec2 bhCell;
            uniform vec2 bhFrame;
            uniform float bhLit;
            uniform vec3 bhGlass;
            uniform float bhStrength;
            // A sine-free hash: stable on every GPU, even for large inputs.
            float bhHash(vec2 p) {
              vec3 p3 = fract(vec3(p.xyx) * 0.1031);
              p3 += dot(p3, p3.yzx + 33.33);
              return fract((p3.x + p3.y) * p3.z);
            }`,
          )
          .replace(
            "#include <emissivemap_fragment>",
            `#include <emissivemap_fragment>
            {
              vec3 an = abs(vBhNormal);
              if (an.y < 0.5) {
                float u = an.x > 0.5 ? vBhLocal.z : vBhLocal.x;
                vec2 cell = vec2(u / bhCell.x, vBhLocal.y / bhCell.y);
                vec2 id = floor(cell);
                vec2 f = fract(cell);
                // Window mask, softened by the pixel footprint so distant facades don't shimmer.
                vec2 fw = max(fwidth(cell), vec2(1e-4));
                vec2 lo = smoothstep(bhFrame - fw, bhFrame + fw, f);
                vec2 hi = 1.0 - smoothstep(1.0 - bhFrame - fw, 1.0 - bhFrame + fw, f);
                float crisp = lo.x * hi.x * lo.y * hi.y;
                float coverage = (1.0 - 2.0 * bhFrame.x) * (1.0 - 2.0 * bhFrame.y);
                float far = smoothstep(0.35, 0.9, max(fw.x, fw.y));
                float win = mix(crisp, coverage, far);
                // No windows on the plinth course.
                win *= step(0.6, vBhLocal.y);
                // Per-building and per-window randomness from quantised, exact inputs.
                vec2 base = floor(vBhSeed.xz + 0.5);
                vec2 faceId = floor(vBhNormal.xz * 2.0 + 0.5);
                float seed = bhHash(base * 0.71 + 3.1);
                float h = bhHash(id * 1.37 + base * 0.193 + faceId * 17.0);
                float share = clamp(bhLit * (0.55 + seed * 0.9) + (id.y < 1.0 ? 0.35 : 0.0), 0.0, 0.95);
                float lit = mix(step(1.0 - share, h), share, far);
                vec3 warm = mix(vec3(1.0, 0.72, 0.36), vec3(1.0, 0.86, 0.55), fract(h * 17.3));
                vec3 cool = vec3(0.72, 0.85, 1.0);
                vec3 pink = vec3(1.0, 0.42, 0.7);
                float pick = fract(h * 91.7);
                vec3 tint = pick > 0.93 ? pink : (pick > 0.78 ? cool : warm);
                float level = (0.55 + 0.45 * fract(h * 53.1)) * bhStrength;
                totalEmissiveRadiance += win * lit * tint * level;
                diffuseColor.rgb = mix(diffuseColor.rgb, bhGlass, win * (1.0 - lit) * 0.85);
              }
            }`,
          );
      };
      m.customProgramCacheKey = () => "bh-facade";
      return m;
    });

  /**
   * Merges every static mesh under `root` into one mesh per material, cutting a landmark's
   * hundreds of parts to a handful of draw calls. Meshes flagged `userData.dynamic` (and
   * their children) are left alone so they can still animate.
   */
  const bake = (root: THREE.Object3D, shadow = true) => {
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const remove: THREE.Mesh[] = [];
    const walk = (o: THREE.Object3D) => {
      if (o.userData.dynamic) return;
      if (
        o instanceof THREE.Mesh &&
        !(o instanceof THREE.InstancedMesh) &&
        !Array.isArray(o.material) &&
        !(o.material as THREE.Material).transparent
      ) {
        let g = (o.geometry as THREE.BufferGeometry).clone();
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
        if (g.index) g = g.toNonIndexed();
        for (const name of Object.keys(g.attributes)) {
          if (name !== "position" && name !== "normal" && name !== "uv") g.deleteAttribute(name);
        }
        if (!g.attributes.uv) {
          g.setAttribute(
            "uv",
            new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2),
          );
        }
        if (!g.attributes.normal) g.computeVertexNormals();
        g.clearGroups();
        const list = byMaterial.get(o.material) ?? [];
        list.push(g);
        byMaterial.set(o.material, list);
        remove.push(o);
      }
      o.children.forEach(walk);
    };
    walk(root);
    remove.forEach((m) => m.removeFromParent());
    byMaterial.forEach((list, material) => {
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) return;
      keep(merged);
      const m = mesh(merged, material, shadow);
      root.add(m);
    });
    return root;
  };

  return {
    fonts,
    keep,
    geo,
    lambert,
    phong,
    basic,
    glow,
    wash,
    facade,
    box,
    unitBlock,
    cylinder,
    sphere,
    plane,
    mesh,
    label,
    sign,
    glowTexture,
    glowPoints,
    bake,
    dispose() {
      disposables.forEach((d) => d.dispose());
      disposables.clear();
      materials.clear();
      geometries.clear();
    },
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Small maths helpers.                                                                       */
/* ------------------------------------------------------------------------------------------ */

export function smooth(a: number, b: number, x: number) {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

/** A seeded random generator, so the city looks the same on every visit and render. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Frame-rate independent easing: how far to move toward a target this frame. */
export function damp(rate: number, dt: number) {
  return 1 - Math.exp(-rate * dt);
}
