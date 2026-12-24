import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cancelFrame, frame, useMotionValue, type MotionValue } from "framer-motion";
import { HEADLINE_ID, REST_TRAVEL, CUE_GLIDE_SECONDS } from "../hero/heroStage";
import {
  glideTo,
  heroEndAbove,
  jumpTo,
  keepHeroEnd,
  releaseGate,
  retargetHash,
  setHandover,
  setStory,
  trackPx,
  useStoryHold,
  useTracklessRestore,
  useTravel,
  type Travel,
} from "../hero/introScroll";
import { INTRO_SEEN_KEY, isIntroEligible } from "./introGate";
import {
  INITIAL_INTRO_STATE,
  introReducer,
  type IntroEvent,
  type IntroState,
} from "./introMachine";
import { HERO_FRAME, sampleIntro } from "./introTimeline";
import type {
  CanvasIntroBinding,
  IntroFrame,
  IntroLayout,
  IntroPhase,
  IntroTextTargets,
} from "./introTypes";

const DESKTOP_QUERY = "(min-width: 768px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
/** A tab returning from the background must not jump through the storyboard. */
const MAX_TICK_MS = 100;
/** The wait for the canvas is real time, including the long tasks of a slow phone. */
const MAX_WAIT_TICK_MS = 1000;
/** Share of the hero's reveal after which the visitor counts as having reached it. */
const REACHED_REVEAL = 0.5;

export interface HeroIntro {
  /** Null on the server and until the first layout effect. */
  layout: IntroLayout | null;
  phase: IntroPhase;
  frame: MotionValue<IntroFrame>;
  /** False while caption, CTA and navbar are not on screen at all. */
  heroVisible: boolean;
  /** True once the visitor is at the hero: the story no longer hides anything. */
  reached: boolean;
  canReplay: boolean;
  canvasBinding: CanvasIntroBinding | null;
  skip: () => void;
  replay: () => void;
  scrollToPortrait: () => void;
}

interface Snapshot {
  phase: IntroPhase;
  runId: number;
  generation: number;
  layout: IntroLayout | null;
  heroVisible: boolean;
  reached: boolean;
}

type Dispatch = (event: IntroEvent) => void;

const isStoryPhase = (phase: IntroPhase) => phase === "waiting" || phase === "live";

const currentLayout = (): IntroLayout =>
  window.matchMedia(DESKTOP_QUERY).matches ? "desktop" : "compact";

export const focusHeadline = () =>
  document.getElementById(HEADLINE_ID)?.focus({ preventScroll: true });

function toSnapshot(state: IntroState, sample: IntroFrame): Snapshot {
  const reveal = Math.max(sample.hero, sample.skip);
  const { phase, runId, generation, layout } = state;
  const heroVisible = reveal > 0;
  return { phase, runId, generation, layout, heroVisible, reached: reveal > REACHED_REVEAL };
}

const sameSnapshot = (a: Snapshot, b: Snapshot) =>
  (Object.keys(a) as Array<keyof Snapshot>).every((key) => a[key] === b[key]);

function readSeen(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) !== null;
  } catch {
    // Without storage "once per session" cannot be honoured, so do not play.
    return true;
  }
}

function markSeen(): void {
  try {
    window.sessionStorage.setItem(INTRO_SEEN_KEY, "1");
  } catch {
    // Blocked storage only means the gate will not set the pending state either.
  }
}

/** The navbar lives outside the hero and belongs to it: it comes and goes with the reveal. */
function syncNav(reveal: number): void {
  const nav = document.querySelector<HTMLElement>("[data-site-nav]");
  if (!nav) return;
  nav.style.opacity = reveal < 1 ? String(reveal) : "";
  nav.style.visibility = reveal > 0 ? "" : "hidden";
}

/** Pending, and the CSS failsafe has not started to swap the greeting for the hero yet. */
function isGateHolding(): boolean {
  if (document.documentElement.dataset.intro !== "pending") return false;
  const text = document.querySelector("[data-intro-text]");
  return text !== null && window.getComputedStyle(text).opacity === "1";
}

/** The failsafe animation has been counting since the greeting was first painted. */
function greetingShownMs(): number {
  const [failsafe] = document.querySelector("[data-intro-text]")?.getAnimations() ?? [];
  return typeof failsafe?.currentTime === "number" ? failsafe.currentTime : 0;
}

function isEligibleNow(): boolean {
  return isIntroEligible({
    gated: isGateHolding(),
    pathname: window.location.pathname,
    hash: window.location.hash,
    seen: readSeen(),
    reducedMotion: window.matchMedia(REDUCED_MOTION_QUERY).matches,
    scrollY: window.scrollY,
  });
}

/** The canvas samples the settled glyphs, so a line rise still in flight is completed first. */
function readTextTargets(): IntroTextTargets | null {
  const lines = (group: keyof IntroTextTargets) =>
    Array.from(document.querySelectorAll<HTMLElement>(`[data-intro-line="${group}"]`));
  const targets = { greeting: lines("greeting"), sentence: lines("sentence") };
  if (targets.greeting.length === 0 || targets.sentence.length === 0) return null;
  for (const line of targets.greeting) {
    line.getAnimations().forEach((animation) => animation.finish());
  }
  return targets;
}

function useIntroStore(travel: Travel) {
  const stateRef = useRef<IntroState>(INITIAL_INTRO_STATE);
  const frameValue = useMotionValue<IntroFrame>(HERO_FRAME);
  const [snapshot, setSnapshot] = useState(() => toSnapshot(INITIAL_INTRO_STATE, HERO_FRAME));
  const snapshotRef = useRef(snapshot);

  const publish = useCallback(() => {
    const sample = sampleIntro(stateRef.current, travel.value.get());
    frameValue.set(sample);
    syncNav(Math.max(sample.hero, sample.skip));
    const next = toSnapshot(stateRef.current, sample);
    if (sameSnapshot(snapshotRef.current, next)) return;
    snapshotRef.current = next;
    setSnapshot(next);
  }, [frameValue, travel]);

  const dispatch = useCallback<Dispatch>(
    (event) => {
      const previous = stateRef.current;
      const next = introReducer(previous, event);
      if (next === previous) return;
      stateRef.current = next;
      setStory(isStoryPhase(next.phase));
      setHandover(next.phase === "handover");
      publish();
      if (next.outcome === "seen" && previous.outcome !== "seen") markSeen();
    },
    [publish],
  );

  useLayoutEffect(() => {
    setStory(isStoryPhase(stateRef.current.phase));
    publish();
    const unsubscribe = travel.value.on("change", publish);
    return () => {
      unsubscribe();
      setStory(false);
      setHandover(false);
      syncNav(1);
    };
  }, [publish, travel]);

  return { snapshot, snapshotRef, frameValue, dispatch, stateRef };
}

/** Resolves the layout before the first paint and requests the intro once it is known. */
function useIntroLayout(dispatch: Dispatch) {
  const [layout, setLayout] = useState<IntroLayout | null>(null);
  const heroEndRef = useRef<number | null>(null);
  const layoutResolvedRef = useRef(false);

  // The two layouts differ in height: whoever is below the hero (a deep link) must not move
  useLayoutEffect(() => {
    if (heroEndRef.current !== null) keepHeroEnd(heroEndRef.current);
    else if (layout !== null && !layoutResolvedRef.current) retargetHash();
    layoutResolvedRef.current = layout !== null;
    heroEndRef.current = null;
  }, [layout]);

  useLayoutEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const applyLayout = () => {
      heroEndRef.current = heroEndAbove();
      setLayout(currentLayout());
    };
    const handleChange = () => {
      applyLayout();
      dispatch({ type: "LAYOUT_CHANGED", layout: currentLayout() });
    };

    applyLayout();
    if (isEligibleNow()) {
      dispatch({ type: "START", layout: currentLayout(), shownMs: greetingShownMs() });
    }
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, [dispatch]);

  return layout;
}

function useIntroClock(phase: IntroPhase, travel: Travel, dispatch: Dispatch) {
  const running = phase !== "off";
  const maxTickMs = phase === "waiting" ? MAX_WAIT_TICK_MS : MAX_TICK_MS;
  useEffect(() => {
    if (!running) return;
    let last: number | null = null;
    const tick = ({ timestamp }: { timestamp: number }) => {
      const dtMs = last === null ? 0 : Math.min(timestamp - last, maxTickMs);
      last = timestamp;
      dispatch({ type: "TICK", dtMs, travel: travel.value.get() });
    };
    frame.update(tick, true);
    return () => cancelFrame(tick);
  }, [running, maxTickMs, travel, dispatch]);
}

/** Hands visibility from the pre-paint gate to React once the styles for this state are painted. */
function useReleaseGate(layout: IntroLayout | null, phase: IntroPhase) {
  useLayoutEffect(() => {
    if (layout === null) return;
    // After framer's render step of the same frame, so no unstyled state reaches the screen.
    frame.postRender(releaseGate);
    return () => cancelFrame(releaseGate);
  }, [layout, phase]);
}

function useReducedMotionExit(dispatch: Dispatch) {
  useEffect(() => {
    const media = window.matchMedia(REDUCED_MOTION_QUERY);
    const onChange = () => {
      if (media.matches) dispatch({ type: "LEAVE" });
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [dispatch]);
}

/** Escape skips. So does Tab, so focus never walks into content that is still hidden. */
function useSkipKeys(isHiding: () => boolean, skip: () => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isTab = event.key === "Tab" && !event.ctrlKey && !event.metaKey && !event.altKey;
      if ((!isTab && event.key !== "Escape") || !isHiding()) return;
      skip();
      if (!isTab) return;
      event.preventDefault();
      focusHeadline();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isHiding, skip]);
}

function useCanvasBinding(snapshot: Snapshot, frameValue: MotionValue<IntroFrame>, d: Dispatch) {
  const [canvasLost, setCanvasLost] = useState(false);
  const { phase, runId, generation, layout } = snapshot;
  // Outside the story the canvas is the plain hero again, fallback included
  const requested = isStoryPhase(phase);

  const binding = useMemo<CanvasIntroBinding | null>(() => {
    if (!requested || layout === null) return null;
    return {
      runId,
      generation,
      layout,
      frame: frameValue,
      readTextTargets,
      onReady: (ready) => d({ type: "CANVAS_READY", generation: ready }),
      onLost: (lost) => {
        setCanvasLost(true);
        d({ type: "CANVAS_LOST", generation: lost });
      },
    };
  }, [requested, runId, generation, layout, frameValue, d]);

  return { binding, canvasLost };
}

export function useHeroIntro(): HeroIntro {
  const travel = useTravel();
  const { snapshot, snapshotRef, frameValue, dispatch, stateRef } = useIntroStore(travel);
  const layout = useIntroLayout(dispatch);
  const { phase, heroVisible, reached } = snapshot;
  const { binding, canvasLost } = useCanvasBinding(snapshot, frameValue, dispatch);

  useIntroClock(phase, travel, dispatch);
  useReleaseGate(layout, phase);
  useReducedMotionExit(dispatch);
  const isStory = useCallback(() => isStoryPhase(stateRef.current.phase), [stateRef]);
  useTracklessRestore(isStory, travel.snap);
  useStoryHold(travel, isStory);

  const skip = useCallback(() => {
    const wasLive = stateRef.current.phase === "live";
    dispatch({ type: "SKIP", travel: travel.value.get() });
    // While waiting the track leaves with the phase. Live, it stays: go to its end at once.
    if (!wasLive) return;
    jumpTo(trackPx());
    travel.snap(1);
  }, [dispatch, stateRef, travel]);

  // Scrolling back up to watch it again must not turn Tab into a skip a second time
  const arrivedRef = useRef(false);
  useEffect(() => {
    if (reached && phase === "live") arrivedRef.current = true;
  }, [reached, phase]);
  const isHiding = useCallback(
    () =>
      isStoryPhase(stateRef.current.phase) && !snapshotRef.current.reached && !arrivedRef.current,
    [stateRef, snapshotRef],
  );
  useSkipKeys(isHiding, skip);

  const replay = useCallback(() => {
    if (stateRef.current.phase === "waiting") return;
    arrivedRef.current = false;
    dispatch({ type: "REPLAY", layout: currentLayout() });
    jumpTo(0);
    travel.snap(0);
  }, [dispatch, stateRef, travel]);

  const scrollToPortrait = useCallback(
    () => glideTo(trackPx() * REST_TRAVEL, CUE_GLIDE_SECONDS),
    [],
  );

  return {
    layout,
    phase,
    frame: frameValue,
    heroVisible,
    reached,
    canReplay: !canvasLost,
    canvasBinding: binding,
    skip,
    replay,
    scrollToPortrait,
  };
}
