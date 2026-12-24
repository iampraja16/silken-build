import type { IntroState } from "./introMachine.ts";
import type { IntroFrame, IntroLayout } from "./introTypes.ts";

type AutoChannel = "greet" | "form" | "cue";
type TravelChannel = Exclude<keyof IntroFrame, "greet" | "form" | "skip">;
type Window = readonly [from: number, to: number];

/** Crossfade to the plain hero. Lives here so the reducer and the sampler need no import cycle. */
export const SKIP_MS = 240;

/** Milliseconds from the moment the canvas is ready. */
const AUTO_WINDOWS: Record<IntroLayout, Record<AutoChannel, Window>> = {
  desktop: { greet: [900, 1150], form: [1150, 2850], cue: [3050, 3550] },
  compact: { greet: [800, 1020], form: [1020, 2450], cue: [2650, 3050] },
};

/**
 * Fractions of the track. `cue` is the window in which it leaves. The words depart and the
 * portrait arrives in one window, because both are the same camera move. The face rests between
 * `arrive` and `emerge`, the logos rest around it between `emerge` and `melt`, and `rain` starts
 * while the face is still melting.
 */
const TRAVEL_WINDOWS: Record<IntroLayout, Record<TravelChannel, Window>> = {
  desktop: {
    cue: [0, 0.025],
    depart: [0, 0.345],
    arrive: [0, 0.345],
    emerge: [0.385, 0.62],
    melt: [0.645, 0.79],
    rain: [0.7, 0.925],
    terrain: [0.86, 0.97],
    headline: [0.92, 0.985],
    hero: [0.955, 1],
  },
  compact: {
    cue: [0, 0.025],
    depart: [0, 0.332],
    arrive: [0, 0.332],
    emerge: [0.375, 0.615],
    melt: [0.64, 0.79],
    rain: [0.7, 0.925],
    terrain: [0.86, 0.97],
    headline: [0.92, 0.985],
    hero: [0.955, 1],
  },
};

export const AUTO_MS: Readonly<Record<IntroLayout, number>> = Object.freeze({
  desktop: AUTO_WINDOWS.desktop.cue[1],
  compact: AUTO_WINDOWS.compact.cue[1],
});

/** Scroll length of the story, in svh. */
export const TRACK_SVH: Readonly<Record<IntroLayout, number>> = Object.freeze({
  desktop: 520,
  compact: 440,
});

export const HERO_FRAME: Readonly<IntroFrame> = Object.freeze({
  greet: 1,
  form: 1,
  cue: 0,
  depart: 1,
  arrive: 1,
  emerge: 1,
  melt: 1,
  rain: 1,
  terrain: 1,
  headline: 1,
  hero: 1,
  skip: 0,
});

export const START_FRAME: Readonly<IntroFrame> = Object.freeze({
  greet: 0,
  form: 0,
  cue: 0,
  depart: 0,
  arrive: 0,
  emerge: 0,
  melt: 0,
  rain: 0,
  terrain: 0,
  headline: 0,
  hero: 0,
  skip: 0,
});

/** NaN reads as 0, so a bad measurement never reaches a shader. */
const clamp01 = (value: number): number => (value > 0 ? Math.min(1, value) : 0);

const progress = (value: number, [from, to]: Window): number =>
  clamp01((value - from) / (to - from));

export function sampleStory(layout: IntroLayout, autoMs: number, travel: number): IntroFrame {
  const auto = AUTO_WINDOWS[layout];
  const scroll = TRAVEL_WINDOWS[layout];
  const form = progress(autoMs, auto.form);
  const terrain = progress(travel, scroll.terrain);
  // The logo beats need the portrait in place. After a scroll that outran the sentence they ease in
  // over the rest of autoplay, and page 1 opening clears them in any case.
  const settled = progress(autoMs, [auto.form[1], auto.cue[1]]);
  const release = Math.max(settled, terrain);
  const beat = (window: Window): number => Math.min(release, progress(travel, window));
  return {
    greet: progress(autoMs, auto.greet),
    form,
    cue: progress(autoMs, auto.cue) * (1 - progress(travel, scroll.cue)),
    // An early scroll may hurry the sentence, never skip it
    depart: Math.min(form, progress(travel, scroll.depart)),
    arrive: Math.min(form, progress(travel, scroll.arrive)),
    emerge: beat(scroll.emerge),
    melt: beat(scroll.melt),
    rain: beat(scroll.rain),
    terrain,
    headline: progress(travel, scroll.headline),
    hero: progress(travel, scroll.hero),
    skip: 0,
  };
}

export function sampleIntro(state: IntroState, travel: number): IntroFrame {
  const { phase, layout, autoMs, skipMs, frozen } = state;
  if (frozen !== null && skipMs !== null) return { ...frozen, skip: clamp01(skipMs / SKIP_MS) };
  if (phase === "waiting") return START_FRAME;
  if (phase !== "live" || layout === null) return HERO_FRAME;
  return sampleStory(layout, autoMs, travel);
}

/**
 * Linear 0..1 progress of one item inside a staggered group that shares a channel.
 * Timings are compressed proportionally when the group does not fit in the window.
 */
export function staggered(
  progress: number,
  index: number,
  count: number,
  windowMs: number,
  itemMs: number,
  staggerMs: number,
): number {
  // Returned directly so compression rounding can never leave an item at 0.999.
  if (progress >= 1) return 1;
  const groupMs = itemMs + (count - 1) * staggerMs;
  const scale = Math.min(1, windowMs / groupMs);
  if (!(scale > 0)) return 0;
  return clamp01((progress * windowMs - index * staggerMs * scale) / (itemMs * scale));
}
