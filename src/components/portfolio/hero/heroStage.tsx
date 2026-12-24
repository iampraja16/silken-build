import type { ReactNode } from "react";

export const HEADLINE_ID = "hero-headline";

/** One entry per visual line of the headline. */
export const HEADLINE_LINES: ReactNode[] = [
  "Engineering",
  <>
    edge <span className="font-display font-normal italic">intelligence</span>
  </>,
  "for the real world.",
];

/** Clips vertically only, with room for descenders and italics, without moving the baseline. */
export const LINE_MASK = "relative -my-[0.16em] block overflow-y-clip py-[0.16em]";

export const DESKTOP_STAGE = "flex flex-col items-center justify-between px-6 pt-28 pb-10";
export const DESKTOP_HEADLINE =
  "font-sans text-[clamp(2.65rem,7.2vw,6.45rem)] font-semibold leading-[1.03] tracking-[-0.045em] text-white";

/*
 * Story type and positions. The canvas samples its glyphs from these lines, so a change here moves
 * the points too. Greeting and sentence share one size, so the points never rescale. The eye line E
 * is the gap between sentence lines 1 and 2, which the camera flies through; the greeting stands on
 * line 2.
 */
const INTRO_LINE = "mx-auto block w-max whitespace-nowrap";
const INTRO_BLOCK =
  "absolute inset-x-0 text-center font-sans font-semibold tracking-[-0.045em] text-white text-[clamp(2rem,10.6vw,4.75rem)] leading-[1.06] md:text-[clamp(2.65rem,min(7.2vw,13.5svh),6.45rem)] md:leading-[1.03]";
export const INTRO_TYPE = {
  greeting: `${INTRO_BLOCK} top-[40svh] md:top-[44svh]`,
  sentence: `${INTRO_BLOCK} top-[calc(40svh-1lh)] md:top-[calc(44svh-1lh)]`,
  line: INTRO_LINE,
  /** The one word set apart from the rest of the sentence. */
  accent: "ml-[0.05em] font-display font-medium italic",
};

export const CUE_LABEL = "Scroll. I'm right behind these words.";
export const CUE_CLASS =
  "pointer-events-auto absolute inset-x-0 bottom-[calc(28px+env(safe-area-inset-bottom))] mx-auto flex min-h-11 w-fit max-w-[calc(100%-2rem)] items-center justify-center text-center rounded-full px-3 font-sans text-[15px] font-medium text-white/72 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)] md:bottom-10 md:text-base";
/** How far below its place the cue starts, and how far it drops when the scroll takes over. */
export const CUE_RISE_PX = 8;
export const CUE_DROP_PX = 14;
/** Travel at which the portrait is at rest, before the first logo, the destination of the cue. */
export const REST_TRAVEL = 0.362;
export const CUE_GLIDE_SECONDS = 2.6;
