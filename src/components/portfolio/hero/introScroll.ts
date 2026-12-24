/**
 * Scroll bookkeeping for the story track. The track sits in front of the hero, so adding or
 * removing it has to move the scroll position in the same task, or the page would jump.
 */
import { useCallback, useEffect, useMemo, useRef } from "react";
import { cancelFrame, frame, useMotionValue, useMotionValueEvent, useScroll } from "framer-motion";
import type { MotionValue } from "framer-motion";
import type { VirtualScrollData } from "lenis";
import { getLenisInstance, setScrollGate } from "@/lib/smooth-scroll";
import { ARRIVED_TRAVEL, followTravel } from "./travelFollower";
import { holdWheel, type HoldLatch } from "./wheelHold";

const STORY_ATTRIBUTE = "data-intro-story";
const HANDOVER_ATTRIBUTE = "data-intro-handover";
const GATE_ATTRIBUTE = "data-intro";
const LEAVING_EVENT = "praja:leaving";
/** While set, a touch fling stops at the hero start (see "Hero intro" in styles.css). */
const HOLD_ATTRIBUTE = "data-intro-hold";
/** This far past the track, in viewports, only a jump can have taken the visitor. */
const PAST_TRACK_VIEWPORTS = 0.5;
/**
 * Inlined into the server markup. "pagehide" runs its listeners in registration order, and the one
 * here has to run before the router stores the scroll position, so it registers during parsing.
 */
export const LEAVING_SCRIPT = `addEventListener("pagehide",function(){dispatchEvent(new Event("${LEAVING_EVENT}"))})`;

/** A held swipe drags past the hero start before snap brings it back. That is not a jump. */
function isJumpPast(y: number, track: number): boolean {
  if (y <= track + window.innerHeight * PAST_TRACK_VIEWPORTS) return false;
  const held = document.documentElement.hasAttribute(HOLD_ATTRIBUTE);
  return !held || getLenisInstance()?.isScrolling === "smooth";
}

export const trackPx = (): number =>
  document.querySelector<HTMLElement>("[data-hero-track]")?.offsetHeight ?? 0;

/** Immediate, and it resets the internal target of Lenis, which would otherwise scroll back. */
export function jumpTo(y: number): void {
  // A jump goes where it says, not to the nearest snap point
  document.documentElement.removeAttribute(HOLD_ATTRIBUTE);
  const lenis = getLenisInstance();
  if (!lenis) {
    window.scrollTo({ top: y, behavior: "instant" });
    return;
  }
  lenis.resize();
  lenis.scrollTo(y, { immediate: true, force: true });
}

export function glideTo(y: number, duration: number): void {
  const lenis = getLenisInstance();
  if (lenis) lenis.scrollTo(y, { duration });
  else window.scrollTo({ top: y, behavior: "smooth" });
}

/** The hero start, or what follows the pinned stage once the visitor is past it. */
function scrollAnchor(): Element | null {
  const marker = document.querySelector("[data-hero-marker]");
  if (marker && marker.getBoundingClientRect().bottom > 0) return marker;
  return document.querySelector("[data-hero-after]") ?? marker;
}

const heroEnd = (): number | null =>
  document.querySelector("[data-hero-scroll]")?.getBoundingClientRect().bottom ?? null;

/** Viewport position of the hero's end, or null while any of the hero is still in view. */
export function heroEndAbove(): number | null {
  const end = heroEnd();
  return end !== null && end <= 0 ? end : null;
}

/** Scrolls so that the hero ends where it did before its layout changed. */
export function keepHeroEnd(before: number): void {
  const end = heroEnd();
  if (end !== null && Math.abs(end - before) > 0.5) jumpTo(window.scrollY + end - before);
}

/** Where the visitor last was, and on how long a track. Resizes are measured against it. */
let known = { y: 0, track: 0 };

/** Runs a mutation that may resize the track without moving what the visitor sees. */
export function preserveScroll(mutate: () => void): void {
  const before = { y: window.scrollY, track: trackPx() };
  const anchor = scrollAnchor();
  const documentTop = () => (anchor?.getBoundingClientRect().top ?? 0) + window.scrollY;
  const top = documentTop();
  mutate();

  const track = trackPx();
  known = { y: window.scrollY, track };
  if (track === before.track) return;
  // Inside the old track keep the same share of the new one, which is 0 when it is gone
  const target =
    before.y < before.track ? (before.y / before.track) * track : before.y + documentTop() - top;
  if (Math.abs(target - window.scrollY) > 0.5) jumpTo(target);
}

export function setStory(present: boolean): void {
  const root = document.documentElement;
  if (root.hasAttribute(STORY_ATTRIBUTE) === present) return;
  preserveScroll(() => root.toggleAttribute(STORY_ATTRIBUTE, present));
}

/** Keeps the greeting on screen while it crossfades to the plain hero, after the track has gone. */
export function setHandover(active: boolean): void {
  document.documentElement.toggleAttribute(HANDOVER_ATTRIBUTE, active);
}

/** Reload or back button: the browser puts the visitor where they were. */
function isRestoredVisit(): boolean {
  const [navigation] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return navigation !== undefined && navigation.type !== "navigate";
}

/** Hands visibility and track length from the pre-paint gate to React. */
export function releaseGate(): void {
  const root = document.documentElement;
  if (!root.hasAttribute(GATE_ATTRIBUTE)) return;
  const release = () => root.removeAttribute(GATE_ATTRIBUTE);
  const y = window.scrollY;
  if (!isRestoredVisit() || y === 0 || root.hasAttribute(STORY_ATTRIBUTE)) {
    preserveScroll(release);
    return;
  }
  // A restored position was saved without a track, so it already is the right number
  release();
  jumpTo(y);
}

/** A reload in the same session has no track, so the position saved for it must not include one. */
export function useTracklessRestore(isStory: () => boolean, snap: Travel["snap"]): void {
  const shareRef = useRef<number | null>(null);
  useEffect(() => {
    const root = document.documentElement;
    const onPageHide = () => {
      shareRef.current = null;
      if (!root.hasAttribute(STORY_ATTRIBUTE)) return;
      const track = trackPx();
      if (window.scrollY < track) shareRef.current = window.scrollY / track;
      // The browser also restores by anchor element, which would ignore the corrected position
      root.style.overflowAnchor = "none";
      setStory(false);
    };
    const onPageShow = (event: PageTransitionEvent) => {
      root.style.overflowAnchor = "";
      if (!event.persisted) return;
      setStory(isStory());
      // Without a track the place inside the story was lost, so go back to it explicitly
      if (shareRef.current !== null) jumpTo(shareRef.current * trackPx());
      snap(travelAt(window.scrollY, trackPx()));
    };
    window.addEventListener(LEAVING_EVENT, onPageHide);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener(LEAVING_EVENT, onPageHide);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [isStory, snap]);
}

export interface Travel {
  /** 0..1 position along the track, eased and speed-limited behind the scroll. */
  value: MotionValue<number>;
  snap: (to: number) => void;
}

/** A smooth scroll to a deep link that began before the hero got its height aims too high. */
export function retargetHash(): void {
  const id = window.location.hash.slice(1);
  if (id === "" || isRestoredVisit()) return;
  document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
}

const travelAt = (y: number, track: number) =>
  track > 0 ? Math.min(1, Math.max(0, y / track)) : 0;

export function useTravel(): Travel {
  const { scrollY } = useScroll();
  const value = useMotionValue(0);
  const targetRef = useRef(0);
  const trackRef = useRef(0);

  // On framer's frame loop only while there is a way to go
  const step = useCallback(
    ({ delta }: { delta: number }) => {
      const next = followTravel(value.get(), targetRef.current, delta / 1000);
      if (next === targetRef.current) cancelFrame(step);
      value.set(next);
    },
    [value],
  );
  useEffect(() => () => cancelFrame(step), [step]);

  const snap = useCallback(
    (to: number) => {
      targetRef.current = to;
      cancelFrame(step);
      value.jump(to);
    },
    [step, value],
  );

  useMotionValueEvent(scrollY, "change", (y) => {
    const track = trackPx();
    known = { y, track };
    const resized = trackRef.current > 0 && track !== trackRef.current;
    trackRef.current = track;
    const to = travelAt(y, track);
    // A resize, or a jump far past the story (End, scrollbar, anchor), is not played out
    if (track === 0 || resized || isJumpPast(y, track)) {
      snap(to);
      return;
    }
    targetRef.current = to;
    if (to !== value.get()) frame.update(step, true);
  });

  // The track is as long as the viewport is high, so a resize would move the visitor along it
  useEffect(() => {
    const onResize = () => {
      const track = trackPx();
      const { y, track: before } = known;
      if (track === before || track === 0 || before === 0) return;
      const target = y < before ? (y / before) * track : y - before + track;
      known = { y: target, track };
      jumpTo(target);
      snap(travelAt(target, track));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [snap]);

  return useMemo(() => ({ value, snap }), [value, snap]);
}

/**
 * Keeps the visitor at the hero start while the story is still on its way there. Only forward
 * gestures are held: backward scroll, keys, the scrollbar and programmatic scrolls pass.
 */
export function useStoryHold(travel: Travel, isStory: () => boolean): void {
  useEffect(() => {
    const root = document.documentElement;
    const arrived = () => travel.value.get() >= ARRIVED_TRAVEL;
    const release = () => root.removeAttribute(HOLD_ATTRIBUTE);
    let latch: HoldLatch | null = null;

    const wheel = (data: VirtualScrollData): boolean => {
      const lenis = getLenisInstance();
      const event = data.event as WheelEvent;
      if (!lenis || event.ctrlKey) return true;
      const remaining = trackPx() - lenis.targetScroll;
      // No story, or something else already took the visitor past the hero start
      if (!isStory() || remaining < -1) {
        latch = null;
        return true;
      }
      const input = { delta: data.deltaY, remaining, arrived: arrived(), atMs: event.timeStamp };
      const verdict = holdWheel(input, latch);
      latch = verdict.latch;
      if (data.deltaY > 0 && verdict.delta <= 0) {
        // Lenis lets a zero delta scroll natively, so it is stopped here
        event.preventDefault();
        return false;
      }
      data.deltaY = verdict.delta;
      return true;
    };

    // Native scrolling: a fling is stopped by scroll snap, which cannot stop a swipe that starts
    // at the hero start, so that one is cancelled
    const touch = (data: VirtualScrollData): boolean => {
      const { event, deltaY } = data;
      if (event.type === "touchend") return true;
      const remaining = trackPx() - window.scrollY;
      // Held already, the page may still be on its way back from an overshoot
      const held = root.hasAttribute(HOLD_ATTRIBUTE);
      const slack = held ? window.innerHeight * PAST_TRACK_VIEWPORTS : 1;
      const holding = isStory() && !arrived() && remaining >= -slack;
      // Armed as the finger lands, and kept while the same swipe drags past the hero start, or
      // the fling that follows would be free. A backward move lets go.
      if (deltaY < 0 || (event.type === "touchstart" && !holding)) release();
      else if (holding) root.setAttribute(HOLD_ATTRIBUTE, "");
      if (!holding || deltaY <= 0 || remaining > 1 || !event.cancelable) return true;
      event.preventDefault();
      return false;
    };

    const removeGate = setScrollGate((data) => {
      if (data.event.type === "wheel") return wheel(data);
      return data.event.type.startsWith("touch") ? touch(data) : true;
    });
    const unsubscribe = travel.value.on("change", () => {
      if (arrived()) release();
    });
    return () => {
      removeGate();
      unsubscribe();
      release();
    };
  }, [travel, isStory]);
}
