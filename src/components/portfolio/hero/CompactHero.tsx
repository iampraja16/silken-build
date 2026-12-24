import { motion } from "framer-motion";
import type { HeroIntro } from "../intro/useHeroIntro";
import { TelemetryVortexCanvas } from "../three/TelemetryVortexCanvas";
import { ExploreButton, HeroCaption } from "./HeroCaption";
import { HeroHeadline } from "./HeroHeadline";
import { canvasStageClass, useHeroRevealStyle } from "./introMotion";
import { TelemetryReelCard } from "./TelemetryReelCard";

interface CompactHeroProps {
  intro: HeroIntro;
  onExplore: () => void;
}

/** Accessible flow for SSR, narrow viewports and prefers-reduced-motion. */
export function CompactHero({ intro, onExplore }: CompactHeroProps) {
  const reveal = useHeroRevealStyle(intro.frame);

  return (
    // overflow-x-clip, not hidden: a hidden ancestor would break the sticky stage
    <div className="relative overflow-x-clip">
      <div className="relative">
        <div
          data-hero-pin
          className="sticky top-0 flex min-h-[88svh] flex-col items-center justify-between overflow-hidden px-5 pt-28 pb-12 text-center"
        >
          <div data-hero-canvas className={`absolute inset-0 z-0 ${canvasStageClass(intro)}`}>
            <TelemetryVortexCanvas
              variant="hero"
              zoomProgress={0}
              interactive={false}
              intro={intro.canvasBinding}
              className="h-full w-full"
            />
          </div>
          <motion.div
            aria-hidden="true"
            style={{ opacity: reveal.opacity }}
            className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_72%_54%_at_50%_46%,rgba(6,7,11,0.3)_0%,rgba(6,7,11,0.12)_60%,rgba(6,7,11,0.6)_100%)]"
          />

          <div className="h-2" aria-hidden="true" />

          <div data-intro-headline className="relative z-10 mx-auto max-w-4xl">
            <HeroHeadline
              frame={intro.frame}
              className="font-sans text-[clamp(2.35rem,9.5vw,4.75rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-white drop-shadow-[0_10px_30px_rgba(6,7,11,0.72)]"
            />
          </div>

          {/* data-intro-hide needs an element of its own: inline motion styles outrank the gate */}
          <div data-intro-hide className="relative z-10 mt-10">
            <motion.div
              inert={!intro.heroVisible}
              style={reveal}
              className="flex flex-col items-center gap-5"
            >
              <HeroCaption />
              <ExploreButton onClick={onExplore} />
            </motion.div>
          </div>
        </div>

        <div aria-hidden="true" data-hero-track />
        {/* The hero starts where the track ends: nav links and the scroll spy point here */}
        <div
          id="home"
          data-hero-marker
          className="pointer-events-none absolute inset-x-0 bottom-0"
        />
      </div>

      <div data-intro-hide data-hero-after className="relative z-10 pb-16 pt-2">
        <motion.div inert={!intro.heroVisible} style={reveal}>
          <TelemetryReelCard onExplore={onExplore} />
        </motion.div>
      </div>
    </div>
  );
}
