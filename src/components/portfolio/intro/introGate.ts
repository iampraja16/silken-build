export const INTRO_SEEN_KEY = "praja:intro-seen";

const MAX_SCROLL_Y = 8;

export interface IntroEligibility {
  /** The pre-paint script ran on this page load, and its CSS failsafe has not fired yet. */
  gated: boolean;
  pathname: string;
  hash: string;
  seen: boolean;
  reducedMotion: boolean;
  scrollY: number;
}

export function isIntroEligible(input: IntroEligibility): boolean {
  return (
    input.gated &&
    input.pathname === "/" &&
    input.hash === "" &&
    !input.seen &&
    !input.reducedMotion &&
    input.scrollY <= MAX_SCROLL_Y
  );
}

/**
 * Pre-paint part of `isIntroEligible`, inlined in the document head. Any failure (blocked storage,
 * missing API) leaves the attribute unset, so the final hero simply renders.
 */
export const INTRO_GATE_SCRIPT = `(function () {
  try {
    var w = window;
    if (
      w.location.pathname === "/" &&
      w.location.hash === "" &&
      w.sessionStorage.getItem("${INTRO_SEEN_KEY}") === null &&
      !w.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      w.scrollY <= ${MAX_SCROLL_Y} &&
      w.WebGLRenderingContext
    ) {
      document.documentElement.setAttribute("data-intro", "pending");
    }
  } catch (error) {}
})();`;
