import { createSeededRandom } from "./terrainMath.ts";

const LENGTH = 4096;
/** Grid columns per noise step: neighbours share a length, which makes drips instead of confetti. */
const COLUMNS_PER_STEP = 3;

const rand = createSeededRandom(77);
const NOISE = Array.from({ length: LENGTH }, rand);
const at = (i: number) => NOISE[((i % LENGTH) + LENGTH) % LENGTH];

/** Smooth 1D value noise over a grid column index, 0..1. */
export function drip(column: number): number {
  const u = column / COLUMNS_PER_STEP;
  const i = Math.floor(u);
  const k = u - i;
  const eased = k * k * (3 - 2 * k);
  return at(i) + (at(i + 1) - at(i)) * eased;
}
