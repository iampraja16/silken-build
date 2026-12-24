import { useLayoutEffect, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { CUE_CLASS, CUE_DROP_PX, CUE_LABEL, CUE_RISE_PX } from "../hero/heroStage";
import { trackPx } from "../hero/introScroll";
import { IntroText } from "./IntroText";
import { focusHeadline, type HeroIntro } from "./useHeroIntro";

/** Scroll distance past the hero start, in viewports, over which the desktop caption fades. */
const REPLAY_FADE_VIEWPORTS = { from: 0.138, to: 0.345 };

/** Compact keeps the control above the story: the bottom of a small phone belongs to the cue. */
const CONTROL_CLASS =
  "fixed right-3 top-3 z-30 min-h-11 items-center justify-center rounded-full bg-[#06070B]/80 px-4 text-sm text-white/75 transition-colors duration-200 hover:text-white md:bottom-8 md:right-8 md:top-auto";

function replayFade(scrollY: number): number {
  if (typeof window === "undefined") return 1;
  const { from, to } = REPLAY_FADE_VIEWPORTS;
  const viewports = (scrollY - trackPx()) / window.innerHeight;
  return 1 - Math.min(1, Math.max(0, (viewports - from) / (to - from)));
}

function ControlButton({ intro, replaying }: { intro: HeroIntro; replaying: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  const { scrollY } = useScroll();
  const scrollOpacity = useTransform(scrollY, replayFade);
  const scrollVisibility = useTransform(scrollOpacity, (v) => (v > 0 ? "visible" : "hidden"));

  // Keyboard focus must not fall back to <body> when the control goes away
  useLayoutEffect(() => {
    const button = ref.current;
    return () => {
      if (button && document.activeElement === button) focusHeadline();
    };
  }, []);
  useLayoutEffect(() => {
    const button = ref.current;
    if (button && document.activeElement === button && button.offsetWidth === 0) focusHeadline();
  }, [replaying]);

  // One element for both labels, so keyboard focus survives a replay.
  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={replaying ? intro.replay : intro.skip}
      style={
        replaying
          ? { opacity: scrollOpacity, visibility: scrollVisibility }
          : { opacity: 1, visibility: "visible" }
      }
      className={`${CONTROL_CLASS} ${replaying ? "hidden lg:inline-flex" : "inline-flex"}`}
    >
      {replaying ? "Replay intro" : "Skip intro"}
    </motion.button>
  );
}

function ScrollCue({ intro }: { intro: HeroIntro }) {
  const opacity = useTransform(intro.frame, (f) => f.cue * Math.max(0, 1 - f.skip * 2));
  const visibility = useTransform(opacity, (v) => (v > 0 ? "visible" : "hidden"));
  // It rises in while the story is still, and drops away once the portrait starts to come
  const y = useTransform(
    intro.frame,
    (f) => (1 - f.cue) * (f.arrive > 0 ? CUE_DROP_PX : CUE_RISE_PX),
  );
  return (
    <motion.button
      type="button"
      data-intro-cue
      onClick={intro.scrollToPortrait}
      // Server output and first paint: not there until the story asks for it
      style={{ opacity, visibility, y }}
      className={CUE_CLASS}
    >
      {CUE_LABEL}
    </motion.button>
  );
}

/**
 * The story's DOM layer. It is pinned over the canvas for the length of the track, outside both
 * hero layouts, so the greeting is not remounted when the layout resolves.
 */
function IntroStage({ intro }: { intro: HeroIntro }) {
  return (
    <div data-intro-stage className="pointer-events-none absolute inset-x-0 top-0 z-20">
      <div className="sticky top-0 h-[100svh] overflow-hidden md:h-screen">
        <IntroText frame={intro.frame} />
        {intro.phase === "live" && <ScrollCue intro={intro} />}
      </div>
    </div>
  );
}

export function HeroIntroOverlay({ intro }: { intro: HeroIntro }) {
  const reducedMotion = useReducedMotion();
  const { phase, layout, reached, canReplay } = intro;
  const skippable = phase === "waiting" || (phase === "live" && !reached);
  const replayable =
    !skippable && phase !== "handover" && layout === "desktop" && canReplay && !reducedMotion;
  return (
    <>
      <IntroStage intro={intro} />
      {(skippable || replayable) && <ControlButton intro={intro} replaying={replayable} />}
    </>
  );
}
