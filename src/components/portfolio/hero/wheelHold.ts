/**
 * Holds a forward wheel or trackpad scroll at the hero start until the story has arrived there.
 * The inertia of a trackpad flick can outlast the hold, so what is left of a held gesture is
 * swallowed too. A new push, or a pause, scrolls on at once.
 */

/** A pause this long ends a gesture. */
export const GESTURE_GAP_MS = 150;
/** Longest time an old gesture is swallowed after the story arrived, so the page never locks. */
export const MAX_TAIL_MS = 1200;
/** Equal deltas this large are notches of a mouse wheel, not a fading flick. */
const NOTCH_PX = 40;

export interface HoldLatch {
  atMs: number;
  size: number;
  /** Time of the first event swallowed after arrival. */
  tailFromMs: number | null;
}

export interface WheelInput {
  /** Pixels, forward positive. */
  delta: number;
  /** Pixels left between the scroll target and the hero start. */
  remaining: number;
  arrived: boolean;
  atMs: number;
}

export interface WheelVerdict {
  /** How much of the delta may scroll. */
  delta: number;
  latch: HoldLatch | null;
}

function isTail({ delta, atMs }: WheelInput, latch: HoldLatch): boolean {
  if (atMs - latch.atMs >= GESTURE_GAP_MS || delta > latch.size) return false;
  if (latch.tailFromMs !== null && atMs - latch.tailFromMs >= MAX_TAIL_MS) return false;
  return delta < latch.size || delta < NOTCH_PX;
}

export function holdWheel(input: WheelInput, latch: HoldLatch | null): WheelVerdict {
  const { delta, remaining, arrived, atMs } = input;
  // Backward is never held
  if (delta <= 0) return { delta, latch: null };
  if (arrived) {
    if (latch === null || !isTail(input, latch)) return { delta, latch: null };
    return { delta: 0, latch: { atMs, size: delta, tailFromMs: latch.tailFromMs ?? atMs } };
  }
  if (delta <= remaining) return { delta, latch: null };
  return { delta: Math.max(0, remaining), latch: { atMs, size: delta, tailFromMs: null } };
}
