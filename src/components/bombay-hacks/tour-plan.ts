/**
 * The auto tour's scroll choreography, shared by the overlay (React) and the 3D scene. No
 * three.js here, so the overlay can use it before the scene's chunk loads.
 */

export type TourStop = {
  monument: string;
  name: string;
  where: string;
  section: string;
  sectionLabel: string;
  blurb: string;
};

export type TourPlan = ReturnType<typeof plan>;

/**
 * Splits the section's scroll into a drive and a dwell per stop, then a final stretch to the
 * finish. `roadAt` maps scroll progress (0–1) to how far along the ride the auto is (0–1).
 */
export function plan(n: number) {
  const seg = 1 / (n + 0.9);
  const stopsT = Array.from({ length: n }, (_, i) => (n === 1 ? 0.5 : 0.07 + (i * 0.86) / (n - 1)));
  const arrive = stopsT.map((_, i) => seg * (i + 0.55));
  const leave = stopsT.map((_, i) => seg * (i + 1));
  // Knots (scroll progress → ride position): drive, dwell, drive, dwell, … then on to the end.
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
  /** 0 → 1 over the stretch after the last stop: the finale's camera crane and fireworks. */
  const finaleAt = (p: number) => {
    const from = leave[n - 1] ?? 0;
    return Math.min(1, Math.max(0, (p - from) / Math.max(1e-6, 1 - from)));
  };
  return { seg, stopsT, arrive, leave, roadAt, finaleAt };
}
