import { clamp01 } from "./terrainMath.ts";

/** Every look value of the melt: the portrait advances past the lens and runs down in drips. */
export const PORTRAIT_MELT = {
  /** View depth travelled, out of the 12 to the portrait plane. */
  advance: 11.4,
  /** Fraction of the channel spent accelerating; constant speed after it. */
  accelerate: 0.4,
  /** A point starts to run at `melt = delay + spread * releaseOrder` and takes `duration`. */
  delay: 0.12,
  spread: 0.6,
  duration: 0.34,
  /** Fall in head heights: every point, plus its column's share, plus its own. */
  drop: 0.1,
  dropColumn: 0.55,
  dropRandom: 0.08,
} as const;

export function meltAdvance(melt: number): number {
  const { advance, accelerate: a } = PORTRAIT_MELT;
  const m = clamp01(melt);
  const speed = 1 / (1 - a / 2);
  return advance * (m < a ? (speed * m * m) / (2 * a) : speed * (m - a / 2));
}

/** Distance from the eyes, in the units of `releaseOrder`: x, y in head heights. */
export const EYE_DISTANCE = { x: 0.8, y: 1.5, reach: 1.15, weight: 0.85 } as const;

/**
 * 0 leaves first, 1 last. Shirt and hair run first, then jaw and mouth, then forehead; glasses and
 * eyes last. Dark points leave a little earlier.
 */
export function releaseOrder(x: number, y: number, tone: number): number {
  const distance = clamp01(Math.hypot(x * EYE_DISTANCE.x, y * EYE_DISTANCE.y) / EYE_DISTANCE.reach);
  return clamp01(1 - EYE_DISTANCE.weight * distance - 0.2 * (1 - tone));
}
