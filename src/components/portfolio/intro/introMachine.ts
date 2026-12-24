import { AUTO_MS, SKIP_MS, START_FRAME, sampleIntro } from "./introTimeline.ts";
import type { IntroFrame, IntroLayout, IntroPhase } from "./introTypes.ts";

export { SKIP_MS };

/** Longest wait for the canvas before the greeting hands over to the plain hero. */
export const READY_TIMEOUT_MS = 5000;

/** Travel beyond this means the visitor is scrolling, and autoplay catches up. */
const SCROLLED_TRAVEL = 0.002;
const CATCH_UP_RATE = 4;
/** The hero is on screen from here. The smoothed travel needs another second to reach exactly 1. */
export const SEEN_TRAVEL = 0.97;

/** Only "seen" is worth remembering across page loads. */
export type IntroOutcome = "none" | "seen" | "fallback";

export interface IntroState {
  phase: IntroPhase;
  layout: IntroLayout | null;
  runId: number;
  generation: number;
  waitedMs: number;
  autoMs: number;
  /** Null when no crossfade is running. */
  skipMs: number | null;
  /** What was on screen when the crossfade began. */
  frozen: IntroFrame | null;
  outcome: IntroOutcome;
}

export type IntroEvent =
  /** `shownMs`: how long the greeting has been readable already, thanks to the pre-paint gate. */
  | { type: "START"; layout: IntroLayout; shownMs?: number }
  | { type: "REPLAY"; layout: IntroLayout }
  | { type: "LAYOUT_CHANGED"; layout: IntroLayout }
  | { type: "CANVAS_READY" | "CANVAS_LOST"; generation: number }
  | { type: "TICK"; dtMs: number; travel: number }
  | { type: "SKIP"; travel: number }
  | { type: "LEAVE" };

export const INITIAL_INTRO_STATE: IntroState = Object.freeze({
  phase: "off",
  layout: null,
  runId: 0,
  generation: 0,
  waitedMs: 0,
  autoMs: 0,
  skipMs: null,
  frozen: null,
  outcome: "none",
});

function begin(state: IntroState, layout: IntroLayout, waitedMs = 0): IntroState {
  return {
    ...INITIAL_INTRO_STATE,
    phase: "waiting",
    layout,
    waitedMs,
    runId: state.runId + 1,
    generation: state.generation + 1,
  };
}

function leave(state: IntroState, outcome = state.outcome): IntroState {
  if (state.phase === "off") return state;
  return { ...state, phase: "off", skipMs: null, frozen: null, outcome };
}

function handOver(state: IntroState, outcome: IntroOutcome): IntroState {
  return { ...state, phase: "handover", skipMs: 0, frozen: START_FRAME, outcome };
}

function changeLayout(state: IntroState, layout: IntroLayout): IntroState {
  const { phase } = state;
  if ((phase !== "waiting" && phase !== "live") || state.layout === layout) return state;
  const next = { ...state, layout, generation: state.generation + 1 };
  // The canvas remounts mid-story, so the words it already formed are not replayed
  return phase === "live" ? { ...next, autoMs: AUTO_MS[layout] } : next;
}

function loseCanvas(state: IntroState): IntroState {
  if (state.phase === "waiting") return handOver(state, "fallback");
  if (state.phase !== "live") return state;
  return leave(state, state.outcome === "seen" ? "seen" : "fallback");
}

function tickWaiting(state: IntroState, dtMs: number): IntroState {
  const next = { ...state, waitedMs: state.waitedMs + dtMs };
  return next.waitedMs >= READY_TIMEOUT_MS ? handOver(next, "fallback") : next;
}

function tickHandover(state: IntroState, dtMs: number): IntroState {
  const skipMs = (state.skipMs ?? 0) + dtMs;
  return skipMs >= SKIP_MS ? leave(state) : { ...state, skipMs };
}

function tickLive(state: IntroState, dtMs: number, travel: number): IntroState {
  if (state.layout === null) return state;
  const rate = travel > SCROLLED_TRAVEL ? CATCH_UP_RATE : 1;
  const autoMs = Math.min(AUTO_MS[state.layout], state.autoMs + dtMs * rate);
  const outcome = travel >= SEEN_TRAVEL ? "seen" : state.outcome;
  const faded = state.skipMs === null ? null : state.skipMs + dtMs;
  const skipMs = faded !== null && faded < SKIP_MS ? faded : null;

  if (autoMs === state.autoMs && outcome === state.outcome && skipMs === state.skipMs) return state;
  return { ...state, autoMs, outcome, skipMs, frozen: skipMs === null ? null : state.frozen };
}

function tick(state: IntroState, dtMs: number, travel: number): IntroState {
  if (!Number.isFinite(dtMs) || dtMs <= 0) return state;
  switch (state.phase) {
    case "off":
      return state;
    case "waiting":
      return tickWaiting(state, dtMs);
    case "handover":
      return tickHandover(state, dtMs);
    case "live":
      return tickLive(state, dtMs, travel);
  }
}

function skip(state: IntroState, travel: number): IntroState {
  // The greeting is already on screen while waiting, so a skip crossfades there too
  if (state.phase === "waiting") return handOver(state, "seen");
  if (state.phase !== "live" || state.layout === null || state.skipMs !== null) return state;
  return {
    ...state,
    autoMs: AUTO_MS[state.layout],
    skipMs: 0,
    frozen: sampleIntro(state, travel),
    outcome: "seen",
  };
}

export function introReducer(state: IntroState, event: IntroEvent): IntroState {
  switch (event.type) {
    case "START":
      return state.phase === "off" ? begin(state, event.layout, event.shownMs) : state;
    case "REPLAY":
      return state.phase === "waiting" ? state : begin(state, event.layout);
    case "LAYOUT_CHANGED":
      return changeLayout(state, event.layout);
    case "CANVAS_READY":
      if (state.phase !== "waiting" || event.generation !== state.generation) return state;
      return { ...state, phase: "live" };
    case "CANVAS_LOST":
      return event.generation === state.generation ? loseCanvas(state) : state;
    case "TICK":
      return tick(state, event.dtMs, event.travel);
    case "SKIP":
      return skip(state, event.travel);
    case "LEAVE":
      return leave(state);
  }
}
