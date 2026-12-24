import { ScriptOnce } from "@tanstack/react-router";
import { MotionConfig } from "framer-motion";
import type { CSSProperties } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { scrollToTarget } from "@/lib/smooth-scroll";
import { CompactHero } from "./hero/CompactHero";
import { DesktopScrollPortal } from "./hero/DesktopScrollPortal";
import { LEAVING_SCRIPT } from "./hero/introScroll";
import { HeroIntroOverlay } from "./intro/HeroIntroOverlay";
import { GREETING, SENTENCE_LINES } from "./intro/introCopy";
import { TRACK_SVH } from "./intro/introTimeline";
import { useHeroIntro } from "./intro/useHeroIntro";

/** The stylesheet decides whether the track exists; its length comes from the timeline. */
const TRACK_STYLE = {
  "--track-compact": `${TRACK_SVH.compact}svh`,
  "--track-desktop": `${TRACK_SVH.desktop}svh`,
} as CSSProperties;

export function Hero() {
  const prefersReducedMotion = useReducedMotion();
  const intro = useHeroIntro();

  const useScrollPortal = intro.layout === "desktop" && !prefersReducedMotion;

  const scrollToWork = () => {
    scrollToTarget("#work", { immediate: prefersReducedMotion });
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        data-hero-scroll
        data-surface="dark"
        style={TRACK_STYLE}
        className="relative bg-[#06070B] text-white"
      >
        <ScriptOnce>{LEAVING_SCRIPT}</ScriptOnce>
        {/* The story in one sentence, also while the canvas tells it and hides the caption */}
        <p className="sr-only">
          {GREETING}, {SENTENCE_LINES.join(" ")} Muhamad Praja Dewanata.
          {intro.phase === "live" &&
            " Scrolling reveals a portrait of Praja drawn in points, followed by the logos of the tools in the tech stack."}
        </p>
        {useScrollPortal ? (
          <DesktopScrollPortal intro={intro} onExplore={scrollToWork} />
        ) : (
          <CompactHero intro={intro} onExplore={scrollToWork} />
        )}
        <HeroIntroOverlay intro={intro} />
      </section>
    </MotionConfig>
  );
}
