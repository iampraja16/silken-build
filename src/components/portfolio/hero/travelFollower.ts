/**
 * The scroll decides where the story goes, this decides how fast it gets there: an exponential
 * ease with the time constant of the spring it replaces, under a top speed, so that a fast flick
 * plays the camera moves instead of skipping them.
 */

/** Seconds. The ease covers 63% of the way in this time, as long as the speed cap allows. */
export const TRAVEL_TIME_CONSTANT_S = 0.17;

/**
 * Up to the resting portrait (REST_TRAVEL in heroStage) the cap stays out of the way of ordinary
 * scrolling and of the cue's glide. Past it, the way to page 1 takes its time.
 */
export const PORTRAIT_TRAVEL = 0.362;
/** Travel per second. */
export const MAX_RATE_TO_PORTRAIT = 0.4;
export const MAX_RATE_PAST_PORTRAIT = 0.2;

/** From here the hero is as good as on screen; the rest of the ease is not worth waiting for. */
export const ARRIVED_TRAVEL = 0.99;

/** A tab returning from the background must not jump. */
export const MAX_STEP_S = 0.064;
const SETTLED = 1e-4;

/** One frame of the way from `current` to `target`. Returns `target` itself once there. */
export function followTravel(current: number, target: number, dtSeconds: number): number {
  const error = target - current;
  if (Math.abs(error) <= SETTLED) return target;
  const dt = Math.min(MAX_STEP_S, Math.max(0, dtSeconds));
  const rate = current < PORTRAIT_TRAVEL ? MAX_RATE_TO_PORTRAIT : MAX_RATE_PAST_PORTRAIT;
  const eased = Math.abs(error) * (1 - Math.exp(-dt / TRAVEL_TIME_CONSTANT_S));
  const step = Math.min(eased, rate * dt);
  return Math.abs(error) - step <= SETTLED ? target : current + Math.sign(error) * step;
}
