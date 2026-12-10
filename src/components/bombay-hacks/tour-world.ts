import * as THREE from "three";

import { HAZE, INK, ORANGE, PINK, Y, seeded, type Kit } from "./tour-kit";
import { COAST, ROAD_HALF as W, TRACK, ribbon, stretches, type Route } from "./tour-route";

/**
 * Everything around the landmarks: the dusk sky and the Arabian Sea, the land with its sea
 * wall and tetrapods, the road with kerbs, lamps and trees, the city's lit buildings, the
 * Western line with a local train, ships at anchor and hoardings. Built once from simple
 * shapes; anything that moves is returned as an `update`.
 */

/** Where the sun sets: low over the sea, west-north-west. */
export const SUN_DIR = new THREE.Vector3(-1, 0.075, -0.62).normalize();

/**
 * Room kept free around a landmark. `street` clearings only remove street furniture (trees,
 * palms, lamps, hoardings) so the camera has a clean view at a stop; the city ignores them.
 */
export type Clearing = { x: number; z: number; r: number; street?: boolean };

type Updater = (time: number, dt: number, camera: THREE.Camera) => void;

export function buildWorld(
  kit: Kit,
  route: Route,
  opts: { small: boolean; clearings: Clearing[]; still: boolean },
) {
  const root = new THREE.Group();
  const updates: Updater[] = [];
  const rand = seeded(27);
  const { land, bay } = stretches(route);
  const bayZ = route.bayZ();

  const sky = buildSky(kit);
  root.add(sky.mesh);
  updates.push(sky.update);

  const sea = buildSea(kit);
  root.add(sea.mesh);
  updates.push(sea.update);

  root.add(buildLand(kit, route, land, bayZ));
  root.add(buildRoad(kit, route, land, bay));
  root.add(buildCoast(kit, route, land, rand));
  root.add(buildLamps(kit, route, opts.clearings));
  root.add(buildTrees(kit, route, land, opts.clearings, rand));

  const city = buildCity(kit, route, opts, bayZ, rand);
  root.add(city.group);
  updates.push(city.update);

  const train = buildRailway(kit, route, bay, opts.still);
  root.add(train.group);
  updates.push(train.update);

  const ships = buildShips(kit, route, rand);
  root.add(ships.group);
  updates.push(ships.update);

  root.add(buildHoardings(kit, route, opts.clearings));

  return {
    group: root,
    update: (time: number, dt: number, camera: THREE.Camera) =>
      updates.forEach((u) => u(time, dt, camera)),
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Sky and sea.                                                                               */
/* ------------------------------------------------------------------------------------------ */

function buildSky(kit: Kit) {
  const uniforms = {
    uSun: { value: SUN_DIR.clone() },
    uHaze: { value: new THREE.Color(HAZE) },
    uTime: { value: 0 },
  };
  const material = kit.keep(
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position = p.xyww;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uSun;
        uniform vec3 uHaze;
        uniform float uTime;
        varying vec3 vDir;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
                     mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
          return v;
        }
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          float toSun = max(dot(d, uSun), 0.0);

          // Night overhead, violet in the middle, warm haze at the horizon.
          vec3 zenith = vec3(0.035, 0.024, 0.09);
          vec3 violet = vec3(0.16, 0.06, 0.2);
          vec3 col = mix(uHaze, violet, smoothstep(0.0, 0.18, h));
          col = mix(col, zenith, smoothstep(0.16, 0.7, h));

          // Sunset glow, strongest just above the sea toward the sun.
          float glowBand = exp(-max(h, 0.0) * 9.0);
          col += vec3(1.0, 0.32, 0.12) * pow(toSun, 6.0) * glowBand * 0.9;
          col += vec3(1.0, 0.18, 0.45) * pow(toSun, 2.0) * glowBand * 0.22;

          // Streaks of cloud lit pink and orange from below.
          vec2 cp = vec2(atan(d.z, d.x) * 2.2, h * 16.0);
          float c = fbm(cp + vec2(uTime * 0.004, 0.0));
          float band = smoothstep(0.03, 0.09, h) * (1.0 - smoothstep(0.2, 0.36, h));
          float cloud = smoothstep(0.52, 0.78, c) * band;
          vec3 lit = mix(vec3(0.45, 0.12, 0.3), vec3(1.0, 0.45, 0.25), pow(toSun, 3.0));
          col = mix(col, lit * (0.55 + 0.45 * pow(toSun, 2.0)), cloud * 0.75);

          // Stars.
          vec2 sp = vec2(atan(d.z, d.x), asin(clamp(h, -1.0, 1.0))) * 160.0;
          vec2 id = floor(sp);
          float sh = hash(id);
          float star = step(0.986, sh) * smoothstep(0.42, 0.0, length(fract(sp) - 0.5));
          star *= smoothstep(0.18, 0.5, h) * (1.0 - cloud);
          star *= 0.6 + 0.4 * sin(uTime * 2.0 + sh * 40.0);
          col += vec3(1.0, 0.95, 0.85) * star * 0.9;

          // The setting sun: a poster disc, yellow on top, orange into pink at the waterline.
          float disc = smoothstep(0.99935, 0.99955, dot(d, uSun));
          float lat = (h - uSun.y) * 30.0;
          vec3 sunCol = mix(vec3(1.0, 0.25, 0.32), vec3(1.0, 0.83, 0.1), smoothstep(-1.0, 1.0, lat));
          col = mix(col, sunCol * 1.25, disc);
          col += vec3(1.0, 0.5, 0.2) * pow(toSun, 420.0) * 0.8;

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  const mesh = new THREE.Mesh(kit.keep(new THREE.SphereGeometry(1000, 48, 24)), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return {
    mesh,
    update: (time: number, _dt: number, camera: THREE.Camera) => {
      uniforms.uTime.value = time;
      mesh.position.copy(camera.position);
    },
  };
}

function buildSea(kit: Kit) {
  const uniforms = { uTime: { value: 0 } };
  const material = kit.keep(
    new THREE.MeshPhongMaterial({
      color: "#0d2a3a",
      emissive: "#071520",
      specular: "#ff9a5a",
      shininess: 90,
    }),
  );
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const waves = /* glsl */ `
      uniform float uTime;
      varying vec3 vSeaWorld;
      // Sum of a few travelling waves; returns height and its slope.
      vec3 seaWave(vec2 p, float t) {
        vec3 r = vec3(0.0);
        vec4 dirs[4];
        dirs[0] = vec4(0.82, 0.57, 0.16, 0.9);
        dirs[1] = vec4(-0.45, 0.89, 0.27, 1.3);
        dirs[2] = vec4(0.2, -0.98, 0.43, 1.7);
        dirs[3] = vec4(0.95, -0.3, 0.71, 2.2);
        float amp[4];
        amp[0] = 0.32; amp[1] = 0.16; amp[2] = 0.08; amp[3] = 0.04;
        for (int i = 0; i < 4; i++) {
          vec2 dir = normalize(dirs[i].xy);
          float k = dirs[i].z;
          float ph = dot(dir, p) * k + t * dirs[i].w;
          r.x += sin(ph) * amp[i];
          r.yz += dir * cos(ph) * amp[i] * k;
        }
        return r;
      }`;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${waves}`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 seaW = modelMatrix * vec4(transformed, 1.0);
        transformed.y += seaWave(seaW.xz * 0.6, uTime).x * 0.6;
        vSeaWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${waves}`)
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          float dist = length(vSeaWorld - cameraPosition);
          float detail = 1.0 - smoothstep(60.0, 380.0, dist);
          vec3 a = seaWave(vSeaWorld.xz * 0.6, uTime);
          vec3 b = seaWave(vSeaWorld.xz * 2.3 + 7.0, uTime * 1.6);
          vec2 slope = (a.yz * 0.6 + b.yz * 0.35) * detail;
          vec3 wn = normalize(vec3(-slope.x, 1.0, -slope.y));
          normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
        }`,
      );
  };
  material.customProgramCacheKey = () => "bh-sea";
  const geometry = kit.keep(new THREE.PlaneGeometry(2400, 2400, 120, 120).rotateX(-Math.PI / 2));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = -0.7;
  mesh.receiveShadow = false;
  return {
    mesh,
    update: (time: number, _dt: number, camera: THREE.Camera) => {
      uniforms.uTime.value = time;
      // Follow the camera in whole grid steps so the waves never slide.
      mesh.position.x = Math.round(camera.position.x / 20) * 20;
      mesh.position.z = Math.round(camera.position.z / 20) * 20;
    },
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Land.                                                                                      */
/* ------------------------------------------------------------------------------------------ */

const FAR_EAST = 700;
const FAR_SOUTH = 600;
const FAR_NORTH = -1500;

/** The land east of the sea wall, cut by the bay when the tour crosses the Sea Link. */
function buildLand(
  kit: Kit,
  route: Route,
  land: [number, number][],
  bayZ: { south: number; north: number } | null,
) {
  const group = new THREE.Group();
  const coast = (s: number) => route.beside(s, COAST);
  const shore = (s: number, z: number) => {
    // A ragged shoreline running east from the sea wall into the distance.
    const start = coast(s);
    const pts: [number, number][] = [];
    for (let x = start.x; x <= FAR_EAST; x += 12) {
      const k = x - start.x;
      pts.push([x, z + Math.sin(k * 0.045) * 4 + Math.sin(k * 0.13 + 1) * 1.6]);
    }
    pts[0] = [start.x, start.z];
    return pts;
  };
  const groundMat = kit.lambert("#2b2230");
  const rockMat = kit.lambert("#3a3340", { side: THREE.DoubleSide });

  land.forEach(([a, b]) => {
    const pts: [number, number][] = [];
    const first = a <= 0;
    const last = b >= route.length;
    let southShore: [number, number][] = [];
    let northShore: [number, number][] = [];
    if (first) {
      pts.push([FAR_EAST, FAR_SOUTH], [coast(0).x, FAR_SOUTH]);
    } else {
      southShore = shore(a, bayZ!.north);
      pts.push(...[...southShore].reverse());
    }
    for (let s = a; s <= b; s += 4) {
      const c = coast(s);
      pts.push([c.x, c.z]);
    }
    if (last) {
      const c = coast(route.length);
      pts.push([c.x, FAR_NORTH], [FAR_EAST, FAR_NORTH]);
    } else {
      northShore = shore(b, bayZ!.south);
      pts.push(...northShore);
    }
    const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = kit.keep(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2));
    const m = kit.mesh(g, groundMat, false);
    m.receiveShadow = true;
    group.add(m);

    // Rocky embankment where the land meets the bay.
    for (const edge of [southShore, northShore]) {
      if (!edge.length) continue;
      const verts: number[] = [];
      const index: number[] = [];
      edge.forEach(([x, z], i) => {
        verts.push(x, 0.02, z, x, -1.8, z);
        if (i < edge.length - 1)
          index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      });
      const wg = kit.keep(new THREE.BufferGeometry());
      wg.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      wg.setIndex(index);
      wg.computeVertexNormals();
      group.add(kit.mesh(wg, rockMat, false));
    }
  });
  return group;
}

/** The sea wall, its parapet and the tetrapods piled against it. */
function buildCoast(kit: Kit, route: Route, land: [number, number][], rand: () => number) {
  const group = new THREE.Group();
  const wallMat = kit.lambert("#4d4552", { side: THREE.DoubleSide });
  const capMat = kit.lambert("#8a8090");
  land.forEach(([a, b]) => {
    // Face of the sea wall down into the water, and the parapet along the promenade.
    group.add(
      kit.mesh(
        kit.keep(
          ribbon(
            route,
            a,
            b,
            () => [COAST, 0.2],
            () => [COAST, -1.8],
            { step: 4 },
          ),
        ),
        wallMat,
        false,
      ),
      kit.mesh(
        kit.keep(
          ribbon(
            route,
            a,
            b,
            () => [COAST + 0.1, 0.2],
            () => [COAST + 0.1, 0.95],
            { step: 4 },
          ),
        ),
        wallMat,
        false,
      ),
      kit.mesh(
        kit.keep(
          ribbon(
            route,
            a,
            b,
            () => [COAST - 0.15, 0.97],
            () => [COAST + 0.45, 0.97],
            { step: 4 },
          ),
        ),
        capMat,
        false,
      ),
    );
  });

  // Tetrapods, Marine Drive's concrete breakwater.
  const spots: THREE.Matrix4[] = [];
  const o = new THREE.Object3D();
  land.forEach(([a, b]) => {
    for (let s = a + 1; s < b - 1; s += 1.5) {
      for (let row = 0; row < 2; row++) {
        const p = route.beside(
          s + rand() * 1.2,
          COAST - 1.2 - row * 1.6 - rand() * 0.6,
          -0.3 - row * 0.3,
        );
        o.position.copy(p);
        o.rotation.set(rand() * 6.3, rand() * 6.3, rand() * 6.3);
        o.scale.setScalar(0.8 + rand() * 0.35);
        o.updateMatrix();
        spots.push(o.matrix.clone());
      }
    }
  });
  const pods = new THREE.InstancedMesh(
    kit.geo("tetrapod", () => new THREE.TetrahedronGeometry(1, 0)),
    kit.lambert("#6f6875", { flatShading: true }),
    spots.length,
  );
  spots.forEach((m, i) => pods.setMatrixAt(i, m));
  group.add(pods);
  return group;
}

/* ------------------------------------------------------------------------------------------ */
/* Road.                                                                                      */
/* ------------------------------------------------------------------------------------------ */

function kerbTexture(kit: Kit) {
  // Bombay's black-and-yellow painted kerbs.
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 8;
  const g = c.getContext("2d")!;
  g.fillStyle = Y;
  g.fillRect(0, 0, 32, 8);
  g.fillStyle = INK;
  g.fillRect(32, 0, 32, 8);
  const t = kit.keep(new THREE.CanvasTexture(c));
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  return t;
}

function buildRoad(kit: Kit, route: Route, land: [number, number][], bay: [number, number] | null) {
  const group = new THREE.Group();
  const ground = bay
    ? ([
        [0, bay[0] - 30],
        [bay[1] + 30, route.length],
      ] as [number, number][])
    : land;
  const L = route.length;
  const y = route.elevation;
  const asphalt = kit.lambert("#2d2a33");
  const strip = (
    s0: number,
    s1: number,
    a: (s: number) => [number, number],
    b: (s: number) => [number, number],
    m: THREE.Material,
    uvLength?: number,
  ) => {
    const mesh = kit.mesh(kit.keep(ribbon(route, s0, s1, a, b, { uvLength })), m, false);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  // Carriageway and yellow edge lines along the whole road.
  strip(
    0,
    L,
    (s) => [-W, y(s) + 0.04],
    (s) => [W, y(s) + 0.04],
    asphalt,
  );
  const line = kit.basic("#e8c21a");
  strip(
    0,
    L,
    (s) => [-W + 0.15, y(s) + 0.05],
    (s) => [-W + 0.32, y(s) + 0.05],
    line,
  );
  strip(
    0,
    L,
    (s) => [W - 0.32, y(s) + 0.05],
    (s) => [W - 0.15, y(s) + 0.05],
    line,
  );

  // Pavements and painted kerbs on land; a promenade on the sea side.
  const kerbMat = kit.keep(
    new THREE.MeshLambertMaterial({ map: kerbTexture(kit), side: THREE.DoubleSide }),
  );
  const pave = kit.lambert("#4a4350");
  const prom = kit.lambert("#575060");
  // Pavements stay at ground level, so beside the Sea Link's ramps the road climbs away
  // from them; the kerbs run only where the road is on the ground.
  land.forEach(([a, b]) => {
    strip(
      a,
      b,
      () => [W, 0.22],
      () => [W + 3.4, 0.22],
      pave,
    );
    strip(
      a,
      b,
      () => [COAST + 0.1, 0.22],
      () => [-W, 0.22],
      prom,
    );
    strip(
      a,
      b,
      () => [W + 3.4, 0.01],
      () => [W + 9, 0.01],
      kit.lambert("#2f2734"),
    );
  });
  ground.forEach(([a, b]) => {
    strip(
      a,
      b,
      () => [W, 0.04],
      () => [W, 0.22],
      kerbMat,
      2.4,
    );
    strip(
      a,
      b,
      () => [-W, 0.04],
      () => [-W, 0.22],
      kerbMat,
      2.4,
    );
  });

  // Where the road is raised (the Sea Link and its approaches): deck edges, parapets,
  // the slab's underside and its side walls down to the ground or the water.
  if (bay) {
    const [a, b] = bay;
    const r0 = a - 30;
    const r1 = b + 30;
    const concrete = kit.lambert("#c9bfb0", { side: THREE.DoubleSide });
    const under = kit.lambert("#3b3540", { side: THREE.DoubleSide });
    const E = W + 1.1;
    const bottom = (s: number) => (route.overWater(s) ? y(s) - 1.4 : Math.max(0, y(s) - 1.4));
    strip(
      r0,
      r1,
      (s) => [-E, y(s) + 0.04],
      (s) => [-W, y(s) + 0.04],
      asphalt,
    );
    strip(
      r0,
      r1,
      (s) => [W, y(s) + 0.04],
      (s) => [E, y(s) + 0.04],
      asphalt,
    );
    for (const sgn of [-1, 1]) {
      strip(
        r0,
        r1,
        (s) => [sgn * E, y(s) + 0.04],
        (s) => [sgn * E, y(s) + 1.0],
        concrete,
      );
      strip(
        r0,
        r1,
        (s) => [sgn * E, bottom(s)],
        (s) => [sgn * E, y(s) + 0.04],
        under,
      );
      // A strip of light along the parapet, as the Sea Link is lit at night.
      strip(
        r0,
        r1,
        (s) => [sgn * (E - 0.05), y(s) + 1.0],
        (s) => [sgn * (E - 0.25), y(s) + 1.0],
        kit.basic(Y),
      );
    }
    strip(
      r0,
      r1,
      (s) => [-E, bottom(s)],
      (s) => [E, bottom(s)],
      under,
    );
  }

  // Centre dashes.
  const count = Math.floor(L / 4.5);
  const dashes = new THREE.InstancedMesh(kit.box(0.16, 0.02, 2), kit.basic("#efe8d6"), count);
  const pos = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const o = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    route.sample(i * 4.5, pos, tan, side);
    o.position.set(pos.x, pos.y + 0.06, pos.z);
    o.lookAt(pos.x + tan.x, pos.y + 0.06 + tan.y, pos.z + tan.z);
    o.updateMatrix();
    dashes.setMatrixAt(i, o.matrix);
  }
  group.add(dashes);
  return group;
}

/** Street lamps on both sides, each with a warm pool of light on the road and a halo. */
function buildLamps(kit: Kit, route: Route, clearings: Clearing[]) {
  const group = new THREE.Group();
  const every = 20;
  const spots: { base: THREE.Vector3; head: THREE.Vector3; pool: THREE.Vector3; yaw: number }[] =
    [];
  for (let s = 6; s < route.length; s += every) {
    const f = route.frame(s);
    for (const sgn of [-1, 1]) {
      const lateral = sgn * (route.raised(s) ? W + 1.0 : W + 0.7);
      const base = route.beside(s, lateral, f.pos.y + (route.raised(s) ? 0.05 : 0.22));
      if (
        clearings.some(
          (c) => Math.hypot(c.x - base.x, c.z - base.z) < c.r * (c.street ? 0.5 : 0.35),
        )
      )
        continue;
      const head = route.beside(s, lateral - sgn * 1.7, base.y + 7.2);
      const pool = route.beside(s, lateral - sgn * 2.4, f.pos.y + 0.07);
      spots.push({ base, head, pool, yaw: Math.atan2(f.side.x * -sgn, f.side.z * -sgn) });
    }
  }
  const n = spots.length;
  const poles = new THREE.InstancedMesh(
    kit.cylinder(0.07, 0.11, 7.4, 6),
    kit.lambert("#2b2832"),
    n,
  );
  const arms = new THREE.InstancedMesh(kit.box(0.08, 0.08, 1.9), kit.lambert("#2b2832"), n);
  const heads = new THREE.InstancedMesh(kit.box(0.34, 0.12, 0.7), kit.basic("#ffe2a0"), n);
  const pools = new THREE.InstancedMesh(kit.plane(11, 11), kit.glow("#ff9d3d", 0.55), n);
  const o = new THREE.Object3D();
  const halo: number[] = [];
  spots.forEach((sp, i) => {
    o.rotation.set(0, sp.yaw, 0);
    o.position.set(sp.base.x, sp.base.y + 3.7, sp.base.z);
    o.updateMatrix();
    poles.setMatrixAt(i, o.matrix);
    o.position.set((sp.base.x + sp.head.x) / 2, sp.head.y + 0.1, (sp.base.z + sp.head.z) / 2);
    o.updateMatrix();
    arms.setMatrixAt(i, o.matrix);
    o.position.set(sp.head.x, sp.head.y, sp.head.z);
    o.updateMatrix();
    heads.setMatrixAt(i, o.matrix);
    o.position.copy(sp.pool);
    o.rotation.set(-Math.PI / 2, 0, 0);
    o.updateMatrix();
    pools.setMatrixAt(i, o.matrix);
    halo.push(sp.head.x, sp.head.y - 0.2, sp.head.z);
  });
  poles.castShadow = true;
  group.add(
    poles,
    arms,
    heads,
    pools,
    kit.glowPoints(halo, "#ffc46b", 3.2, { opacity: 0.8, fog: false }),
  );
  return group;
}

/** Rain trees on the city pavement and coconut palms along the promenade. */
function buildTrees(
  kit: Kit,
  route: Route,
  land: [number, number][],
  clearings: Clearing[],
  rand: () => number,
) {
  const group = new THREE.Group();
  const clear = (p: THREE.Vector3, k = 0.45) =>
    !clearings.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < c.r * (c.street ? 1 : k));
  const trees: THREE.Vector3[] = [];
  const palms: THREE.Vector3[] = [];
  land.forEach(([a, b]) => {
    for (let s = a + 16; s < b - 6; s += 20) {
      const p = route.beside(s, W + 2.6, 0.22);
      if (clear(p)) trees.push(p);
    }
    for (let s = a + 12; s < b - 6; s += 26) {
      const p = route.beside(s + rand() * 4, COAST + 1.4, 0.22);
      if (clear(p, 0.3)) palms.push(p);
    }
  });

  const o = new THREE.Object3D();
  const trunks = new THREE.InstancedMesh(
    kit.cylinder(0.18, 0.28, 3.2, 6),
    kit.lambert("#4a3324"),
    trees.length,
  );
  const crowns = new THREE.InstancedMesh(
    kit.geo("crown", () => new THREE.IcosahedronGeometry(2.3, 1)),
    kit.lambert("#ffffff", { flatShading: true }),
    trees.length,
  );
  const tint = new THREE.Color();
  trees.forEach((p, i) => {
    o.rotation.set(0, rand() * 6, 0);
    o.scale.set(1, 1, 1);
    o.position.set(p.x, p.y + 1.6, p.z);
    o.updateMatrix();
    trunks.setMatrixAt(i, o.matrix);
    const s = 0.85 + rand() * 0.4;
    o.scale.set(s * 1.15, s * 0.8, s * 1.15);
    o.position.set(p.x, p.y + 4.4, p.z);
    o.updateMatrix();
    crowns.setMatrixAt(i, o.matrix);
    crowns.setColorAt(i, tint.setHSL(0.33 + rand() * 0.06, 0.65, 0.2 + rand() * 0.08));
  });
  trunks.castShadow = crowns.castShadow = true;
  group.add(trunks, crowns);

  // Palms: a leaning trunk and a crown of drooping fronds.
  const FRONDS = 8;
  const palmTrunks = new THREE.InstancedMesh(
    kit.cylinder(0.14, 0.24, 8, 6),
    kit.lambert("#6b4a2e"),
    palms.length,
  );
  const fronds = new THREE.InstancedMesh(
    kit.geo("frond", () => new THREE.BoxGeometry(0.7, 0.05, 3.4).translate(0, 0, 1.7)),
    kit.lambert("#3a8a50", { side: THREE.DoubleSide }),
    palms.length * FRONDS,
  );
  const top = new THREE.Object3D();
  const leaf = new THREE.Object3D();
  palms.forEach((p, i) => {
    const lean = (rand() - 0.5) * 0.22;
    top.position.set(p.x, p.y + 4, p.z);
    top.rotation.set(lean, 0, lean * 0.6);
    top.updateMatrix();
    palmTrunks.setMatrixAt(i, top.matrix);
    const crown = new THREE.Vector3(0, 4, 0).applyEuler(top.rotation).add(top.position);
    for (let j = 0; j < FRONDS; j++) {
      leaf.position.copy(crown);
      leaf.rotation.set(0.55 + rand() * 0.3, (j / FRONDS) * Math.PI * 2 + rand() * 0.3, 0, "YXZ");
      leaf.updateMatrix();
      fronds.setMatrixAt(i * FRONDS + j, leaf.matrix);
    }
  });
  palmTrunks.castShadow = fronds.castShadow = true;
  group.add(palmTrunks, fronds);
  return group;
}

/* ------------------------------------------------------------------------------------------ */
/* City.                                                                                      */
/* ------------------------------------------------------------------------------------------ */

const WALLS = [
  "#5b4d5e",
  "#6a5a58",
  "#4c5266",
  "#5f5a4c",
  "#6e5866",
  "#3f4858",
  "#77695b",
  "#58606a",
];

/**
 * The city east of the road: low shops and chawls by the kerb, mid-rise housing behind with
 * black water tanks on the roofs, and towers further back with red aviation lights. Placed
 * with a fixed seed and an occupancy grid, leaving room for the landmarks, the tracks and
 * the bay; all buildings share one facade material and one draw call.
 */
function buildCity(
  kit: Kit,
  route: Route,
  opts: { small: boolean; clearings: Clearing[] },
  bayZ: { south: number; north: number } | null,
  rand: () => number,
) {
  const group = new THREE.Group();
  const cap = opts.small ? 650 : 1400;
  const taken = new Set<string>();
  const CELL = 4;
  const keyOf = (x: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  const free = (x: number, z: number, w: number, d: number, yaw: number) => {
    const keys: string[] = [];
    const c = Math.cos(yaw);
    const sn = Math.sin(yaw);
    for (let u = -w / 2 - 1; u <= w / 2 + 1; u += CELL * 0.75) {
      for (let v = -d / 2 - 1; v <= d / 2 + 1; v += CELL * 0.75) {
        const k = keyOf(x + u * c + v * sn, z - u * sn + v * c);
        if (taken.has(k)) return null;
        keys.push(k);
      }
    }
    return keys;
  };
  const inBay = (z: number, margin: number) =>
    bayZ !== null && z < bayZ.south + margin && z > bayZ.north - margin;

  type B = { x: number; z: number; w: number; d: number; h: number; yaw: number; tank: boolean };
  const blocks: B[] = [];
  const pos = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();

  const bands: {
    from: number;
    to: number;
    step: number;
    size: [number, number];
    height: [number, number];
  }[] = [
    { from: W + 9.5, to: 30, step: 8, size: [8, 13], height: [7, 18] },
    { from: 30, to: TRACK - 7, step: 10, size: [9, 15], height: [14, 34] },
    { from: TRACK + 8, to: 120, step: 13, size: [10, 18], height: [18, 60] },
    { from: 120, to: 420, step: 22, size: [14, 26], height: [30, 110] },
  ];
  outer: for (const band of bands) {
    for (let s = 0; s < route.length; s += band.step * 0.9) {
      for (let l = band.from; l < band.to; l += band.step) {
        if (blocks.length >= cap) break outer;
        const ss = s + (rand() - 0.5) * band.step * 0.6;
        const ll = l + rand() * band.step * 0.5;
        route.sample(ss, pos, tan, side);
        const x = pos.x + side.x * ll;
        const z = pos.z + side.z * ll;
        if (inBay(z, 10 + ll * 0.04)) continue;
        if (opts.clearings.some((c) => !c.street && Math.hypot(c.x - x, c.z - z) < c.r)) continue;
        const w = band.size[0] + rand() * (band.size[1] - band.size[0]);
        const d = band.size[0] + rand() * (band.size[1] - band.size[0]) * 0.8;
        const yaw = Math.atan2(side.x, side.z) + (rand() < 0.25 ? (rand() - 0.5) * 0.3 : 0);
        const keys = free(x, z, w, d, yaw);
        if (!keys) continue;
        keys.forEach((k) => taken.add(k));
        const tall = rand() ** 1.8;
        const h = band.height[0] + tall * (band.height[1] - band.height[0]);
        blocks.push({ x, z, w, d, h, yaw, tank: h < 45 && rand() < 0.6 });
      }
    }
  }

  const material = kit.facade("#ffffff", { lit: 0.36, strength: 1.05 });
  const mesh = new THREE.InstancedMesh(kit.unitBlock(), material, blocks.length);
  const o = new THREE.Object3D();
  const color = new THREE.Color();
  const tanks: THREE.Matrix4[] = [];
  const beacons: number[] = [];
  blocks.forEach((b, i) => {
    o.position.set(b.x, 0, b.z);
    o.rotation.set(0, b.yaw, 0);
    o.scale.set(b.w, b.h, b.d);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(
      i,
      color.set(WALLS[Math.floor(rand() * WALLS.length)]).multiplyScalar(0.8 + rand() * 0.35),
    );
    if (b.tank) {
      const n = 1 + Math.floor(rand() * 3);
      for (let k = 0; k < n; k++) {
        o.position.set(
          b.x + (rand() - 0.5) * b.w * 0.6,
          b.h + 0.9,
          b.z + (rand() - 0.5) * b.d * 0.6,
        );
        o.rotation.set(0, 0, 0);
        o.scale.setScalar(1);
        o.updateMatrix();
        tanks.push(o.matrix.clone());
      }
    }
    if (b.h > 55) beacons.push(b.x, b.h + 1.5, b.z);
  });
  mesh.receiveShadow = true;
  group.add(mesh);

  const tankMesh = new THREE.InstancedMesh(
    kit.cylinder(0.8, 0.8, 1.8, 10),
    kit.lambert("#121214"),
    tanks.length,
  );
  tanks.forEach((m, i) => tankMesh.setMatrixAt(i, m));
  group.add(tankMesh);

  const red = kit.glowPoints(beacons, "#ff2b3b", 5, { fog: false });
  group.add(red);
  const redMat = red.material as THREE.PointsMaterial;
  return {
    group,
    update: (time: number) => {
      redMat.opacity = 0.35 + 0.65 * (Math.sin(time * 2.4) > 0.2 ? 1 : 0.2);
    },
  };
}

/* ------------------------------------------------------------------------------------------ */
/* The Western line.                                                                          */
/* ------------------------------------------------------------------------------------------ */

function buildRailway(kit: Kit, route: Route, bay: [number, number] | null, still: boolean) {
  const group = new THREE.Group();
  const L = route.length;
  const trackY = (s: number) => (bay && s > bay[0] - 4 && s < bay[1] + 4 ? 2.6 : 0.35);
  const ballast = kit.lambert("#3d363f");
  group.add(
    kit.mesh(
      kit.keep(
        ribbon(
          route,
          0,
          L,
          (s) => [TRACK - 2.6, trackY(s)],
          (s) => [TRACK + 2.6, trackY(s)],
          { step: 3 },
        ),
      ),
      ballast,
      false,
    ),
  );
  const rail = kit.lambert("#a49aa8");
  for (const off of [-0.75, 0.75]) {
    group.add(
      kit.mesh(
        kit.keep(
          ribbon(
            route,
            0,
            L,
            (s) => [TRACK + off - 0.06, trackY(s) + 0.2],
            (s) => [TRACK + off + 0.06, trackY(s) + 0.2],
            { step: 3 },
          ),
        ),
        rail,
        false,
      ),
    );
  }
  if (bay) {
    const side = kit.lambert("#4a4350", { side: THREE.DoubleSide });
    for (const off of [-2.6, 2.6]) {
      group.add(
        kit.mesh(
          kit.keep(
            ribbon(
              route,
              bay[0] - 4,
              bay[1] + 4,
              () => [TRACK + off, 2.6],
              () => [TRACK + off, 1.4],
              { step: 3 },
            ),
          ),
          side,
          false,
        ),
      );
    }
    const piers: THREE.Vector3[] = [];
    for (let s = bay[0]; s <= bay[1]; s += 10) piers.push(route.beside(s, TRACK, 0.6));
    const pm = new THREE.InstancedMesh(kit.box(1.4, 2.8, 4), kit.lambert("#4a4350"), piers.length);
    const o = new THREE.Object3D();
    piers.forEach((p, i) => {
      o.position.copy(p);
      o.updateMatrix();
      pm.setMatrixAt(i, o.matrix);
    });
    group.add(pm);
  }

  // Overhead line masts.
  const masts: { p: THREE.Vector3; yaw: number }[] = [];
  for (let s = 10; s < L; s += 32) {
    const f = route.frame(s);
    masts.push({ p: route.beside(s, TRACK + 3.2, trackY(s)), yaw: Math.atan2(f.side.x, f.side.z) });
  }
  const mastMesh = new THREE.InstancedMesh(
    kit.box(0.25, 6.5, 0.25),
    kit.lambert("#59525e"),
    masts.length,
  );
  const armMesh = new THREE.InstancedMesh(
    kit.box(0.12, 0.12, 4),
    kit.lambert("#59525e"),
    masts.length,
  );
  const o = new THREE.Object3D();
  masts.forEach((m, i) => {
    o.rotation.set(0, m.yaw, 0);
    o.position.set(m.p.x, m.p.y + 3.25, m.p.z);
    o.updateMatrix();
    mastMesh.setMatrixAt(i, o.matrix);
    o.position.set(m.p.x, m.p.y + 6.2, m.p.z);
    o.translateZ(-2);
    o.updateMatrix();
    armMesh.setMatrixAt(i, o.matrix);
  });
  group.add(mastMesh, armMesh);

  // A twelve-car Mumbai local (six shown), cream with a pink stripe and lit windows.
  const cars: THREE.Group[] = [];
  const CAR = 14.5;
  const body = kit.lambert("#e8dfcc");
  const roofMat = kit.lambert("#8a8494");
  const windowTex = (() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 32;
    const g = c.getContext("2d")!;
    g.fillStyle = "#1a1418";
    g.fillRect(0, 0, 256, 32);
    for (let x = 6; x < 256; x += 21) {
      g.fillStyle = x % 4 ? "#ffe6a8" : "#fff4d6";
      g.fillRect(x, 6, 14, 20);
    }
    g.fillStyle = "#2a2226";
    g.fillRect(118, 2, 22, 30);
    const t = kit.keep(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const windowMat = kit.keep(new THREE.MeshBasicMaterial({ map: windowTex }));
  for (let i = 0; i < 6; i++) {
    const car = new THREE.Group();
    car.add(
      kit.mesh(kit.box(3, 3.1, CAR - 0.6), body),
      kit.mesh(kit.box(3.05, 0.35, CAR - 0.6), kit.basic(PINK)),
      kit.mesh(kit.box(2.7, 0.35, CAR - 0.8), roofMat),
    );
    const [, stripe, roof] = car.children;
    stripe.position.y = -0.55;
    roof.position.y = 1.7;
    for (const sx of [-1.53, 1.53]) {
      const w = new THREE.Mesh(kit.plane(CAR - 1.4, 1.1), windowMat);
      w.position.set(sx, 0.45, 0);
      w.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      car.add(w);
    }
    if (i === 0 || i === 5) {
      const face = kit.mesh(kit.box(3.02, 3.12, 0.3), kit.lambert(Y));
      face.position.z = (i === 0 ? 1 : -1) * (CAR / 2 - 0.4);
      const lamp = new THREE.Mesh(kit.sphere(0.2), kit.basic("#fff4d6"));
      lamp.position.set(0, 1.1, (i === 0 ? 1 : -1) * (CAR / 2 - 0.2));
      car.add(face, lamp);
    }
    car.children.forEach((c) => (c.castShadow = false));
    group.add(car);
    cars.push(car);
  }
  let head = route.length * 0.85;
  const pos = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const place = () => {
    cars.forEach((car, i) => {
      const s = (((head + i * CAR) % L) + L) % L;
      route.sample(s, pos, tan, side);
      car.position.set(pos.x + side.x * (TRACK + 0.0), trackY(s) + 1.95, pos.z + side.z * TRACK);
      car.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
    });
  };
  place();
  return {
    group,
    update: (_time: number, dt: number) => {
      if (still) return;
      // Southbound, toward Churchgate, so it passes the auto.
      head -= dt * 17;
      place();
    },
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Ships, hoardings.                                                                          */
/* ------------------------------------------------------------------------------------------ */

function buildShips(kit: Kit, route: Route, rand: () => number) {
  const group = new THREE.Group();
  const hull = kit.lambert("#1c1a22");
  const deck = kit.lambert("#3b3742");
  const lights: number[] = [];
  const colors: number[] = [];
  const ships: THREE.Group[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < 9; i++) {
    const s = 30 + (i / 9) * (route.length - 60) + rand() * 30;
    const p = route.beside(s, -110 - rand() * 300, -0.5);
    const len = 30 + rand() * 50;
    const ship = new THREE.Group();
    const h = kit.mesh(kit.box(len, 3, len * 0.16), hull, false);
    h.position.y = 1;
    const tower = kit.mesh(kit.box(len * 0.18, 6, len * 0.13), deck, false);
    tower.position.set(-len * 0.35, 5, 0);
    ship.add(h, tower);
    ship.position.copy(p);
    ship.rotation.y = rand() * Math.PI;
    group.add(ship);
    ships.push(ship);
    ship.updateMatrixWorld(true);
    const add = (x: number, y: number, z: number, col: string) => {
      const v = new THREE.Vector3(x, y, z).applyMatrix4(ship.matrixWorld);
      lights.push(v.x, v.y, v.z);
      c.set(col);
      colors.push(c.r, c.g, c.b);
    };
    for (let k = 0; k < 6; k++) add(-len / 2 + (k / 5) * len, 3, len * 0.09, "#ffd9a0");
    add(-len * 0.35, 8.5, 0, "#ffffff");
    add(len / 2, 3.5, 0, i % 2 ? "#ff3b3b" : "#3bff7a");
  }
  group.add(kit.glowPoints(lights, colors, 4, { fog: false, opacity: 0.85 }));
  return {
    group,
    update: (time: number) => {
      ships.forEach((s, i) => (s.position.y = -0.5 + Math.sin(time * 0.6 + i) * 0.15));
    },
  };
}

const HOARDINGS = [
  "CODE KAR, BHIDU.",
  "SHIP IT · GEEK ROOM",
  "VADA PAV ₹20",
  "AAMCHI MUMBAI",
  "BUILD. BREAK. REPEAT.",
  "ALL BUILDERS WELCOME",
];

function buildHoardings(kit: Kit, route: Route, clearings: Clearing[]) {
  const group = new THREE.Group();
  let k = 0;
  for (let s = 95; s < route.length - 40 && k < HOARDINGS.length; s += 70) {
    if (route.raised(s)) continue;
    const p = route.beside(s, W + 8, 0);
    if (clearings.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < c.r * 0.9)) continue;
    const f = route.frame(s);
    const board = new THREE.Group();
    for (const x of [-3, 3]) {
      const post = kit.mesh(kit.box(0.3, 8, 0.3), kit.lambert("#2b2832"));
      post.position.set(x, 4, -0.3);
      board.add(post);
    }
    const panel = kit.sign(HOARDINGS[k], 10, 4, {
      bg: k % 2 ? INK : Y,
      fg: k % 2 ? Y : INK,
      border: PINK,
    });
    panel.position.y = 9.8;
    const back = kit.mesh(kit.box(10.2, 4.2, 0.2), kit.lambert("#2b2832"));
    back.position.set(0, 9.8, -0.15);
    const lamp = new THREE.Mesh(kit.plane(10, 3), kit.glow(k % 2 ? PINK : ORANGE, 0.35));
    lamp.position.set(0, 9.8, 0.2);
    board.add(panel, back, lamp);
    board.position.copy(p);
    // Angled toward oncoming traffic, like real hoardings.
    board.rotation.y = Math.atan2(-f.side.x, -f.side.z) + 0.55;
    group.add(board);
    k++;
  }
  return group;
}
