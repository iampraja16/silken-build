import { cubicBezier, useTransform, type MotionValue } from "framer-motion";
import { staggered } from "../intro/introTimeline";
import type { IntroFrame, IntroPhase } from "../intro/introTypes";

const easeLine = cubicBezier(0.22, 1, 0.36, 1);

const LINE_COUNT = 3;
const HEADLINE_ENTER_TIMING = { windowMs: 450, itemMs: 360, staggerMs: 45 };
/** Far enough for ascenders and descenders to clear the line mask. */
const LINE_TRAVEL_PERCENT = 135;

/** A skip fades the story out first, so the hero never overprints it while fading in. */
const skipIn = (skip: number) => Math.max(0, skip * 2 - 1);

/** A headline line rises into its mask with the scroll. A skip crossfades it in, already placed. */
export function useHeadlineLineStyle(frame: MotionValue<IntroFrame>, index: number) {
  const y = useTransform(frame, (f) => {
    if (f.skip > 0) return "0%";
    const { windowMs, itemMs, staggerMs } = HEADLINE_ENTER_TIMING;
    const entered = easeLine(staggered(f.headline, index, LINE_COUNT, windowMs, itemMs, staggerMs));
    return `${(1 - entered) * LINE_TRAVEL_PERCENT}%`;
  });
  const opacity = useTransform(frame, (f) => (f.skip > 0 ? skipIn(f.skip) : 1));
  return { y, opacity };
}

/** Everything that only belongs to the finished hero: caption, CTA, reel card, vignette. */
export function useHeroRevealStyle(frame: MotionValue<IntroFrame>) {
  const opacity = useTransform(frame, (f) => Math.max(f.hero, f.skip));
  const visibility = useTransform(opacity, (v) => (v > 0 ? "inherit" : "hidden"));
  return { opacity, visibility };
}

/** Hidden until the canvas is ready, so nothing competes with the greeting. */
export function canvasStageClass({ phase }: { phase: IntroPhase }) {
  if (phase === "waiting") return "opacity-0";
  return phase === "live" ? "" : "transition-opacity duration-500";
}
