/** Deterministic PRNG (Mulberry32) so point clouds and SVG fallbacks are repeatable and SSR-safe */
export function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep01(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

/**
 * Low-frequency base terrain height used on CPU to drape precision LiDAR range rings
 * and azimuth ticks smoothly onto the topographic floor.
 */
export function sampleGuideFloorElevation(x: number, z: number, amp: number): number {
  const roadCenter = Math.sin(z * 0.085) * 3.4;
  const roadDist = (x - roadCenter) / 4.6;
  const corridor = 1.0 - 0.52 * Math.exp(-(roadDist * roadDist));

  const ridgeA = Math.sin(x * 0.13 + 0.4) * Math.cos(z * 0.11 - 0.35) * 1.15;
  const ridgeB = Math.sin(x * 0.19 - z * 0.17 + 1.05) * 0.65;
  const base = (ridgeA + ridgeB) * corridor;
  return base * amp - 1.15;
}
