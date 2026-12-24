import type { MotionValue } from "framer-motion";

export type IntroLayout = "compact" | "desktop";

/**
 * off      -> no story on the page (SSR, not eligible, or reduced motion): the plain hero
 * waiting  -> the greeting is readable, the canvas is not ready yet
 * live     -> the story is on the page: autoplay first, then scroll owns it in both directions
 * handover -> the canvas is unavailable or too slow: greeting crossfades to the plain hero
 */
export type IntroPhase = "off" | "waiting" | "live" | "handover";

/**
 * One sample of the story, a pure function of (autoplay time, scroll travel). Channels are linear
 * 0..1 over their window, so consumers own their easing, and every one of them must look right
 * when it runs backwards. `HERO_FRAME` is the plain hero.
 */
export interface IntroFrame {
  /** Autoplay. The DOM greeting hands over to points at the exact same place. */
  greet: number;
  /** Autoplay. The greeting's points travel and form the sentence. */
  form: number;
  /** Scroll cue presence. In after `form`, out with the first scroll. */
  cue: number;
  /** Scroll. The sentence comes towards the viewer and passes the camera. */
  depart: number;
  /** Scroll. The portrait advances from the depth to its resting place. */
  arrive: number;
  /** Scroll. Tool logos slide out from behind the portrait, one by one. */
  emerge: number;
  /** Scroll. The portrait advances past the lens and dissolves. */
  melt: number;
  /** Scroll. The logos come at the lens, one after another. */
  rain: number;
  /** Scroll. Terrain opening outwards. */
  terrain: number;
  /** Scroll. Headline lines rising from their masks. */
  headline: number;
  /** Scroll. Caption, CTA, vignette and navbar. */
  hero: number;
  /** Crossfade from a frozen frame to the plain hero after a skip or a handover. */
  skip: number;
}

/** Laid out by CSS, invisible or not. The canvas samples its glyphs exactly where they sit. */
export interface IntroTextTargets {
  /** Elements holding one text line each, in reading order. */
  greeting: HTMLElement[];
  sentence: HTMLElement[];
}

export interface CanvasIntroBinding {
  /** Changes on every replay. */
  runId: number;
  /** Echo this back, so readiness from an unmounted canvas is ignored. */
  generation: number;
  layout: IntroLayout;
  frame: MotionValue<IntroFrame>;
  /** Null until the text is mounted. */
  readTextTargets: () => IntroTextTargets | null;
  /** Call once fonts, glyph points, portrait and shaders are ready and a frame is on screen. */
  onReady: (generation: number) => void;
  /** Call on WebGL failure or context loss. */
  onLost: (generation: number) => void;
}
