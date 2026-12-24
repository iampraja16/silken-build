import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import type { HeroIntro } from "../intro/useHeroIntro";
import { TelemetryVortexCanvas } from "../three/TelemetryVortexCanvas";
import { ExploreButton, HeroCaption } from "./HeroCaption";
import { HeroHeadline } from "./HeroHeadline";
import { DESKTOP_HEADLINE, DESKTOP_STAGE } from "./heroStage";
import { canvasStageClass, useHeroRevealStyle } from "./introMotion";
import { TelemetryReelCard } from "./TelemetryReelCard";

interface DesktopScrollPortalProps {
  intro: HeroIntro;
  onExplore: () => void;
}

/**
 * Mounted ONLY on desktop viewports when reduced motion is off,
 * guaranteeing `markerRef` is always hydrated before `useScroll` runs.
 */
export function DesktopScrollPortal({ intro, onExplore }: DesktopScrollPortalProps) {
  const reveal = useHeroRevealStyle(intro.frame);
  const markerRef = useRef<HTMLDivElement>(null);
  const [activePhase, setActivePhase] = useState<"headline" | "reel">("headline");

  const { scrollYProgress } = useScroll({
    target: markerRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    mass: 0.25,
  });

  // Live zoom MotionValue passed directly to WebGL without triggering React re-renders
  const zoomProgressMotion = useTransform(smoothProgress, [0.18, 0.8], [0, 1], { clamp: true });

  // Phase 1 -> Phase 2: bold pass-through zoom (scale 1 -> 4.0, y 0 -> -36px, optical blur 0 -> 10px)
  const headlineScale = useTransform(smoothProgress, [0.18, 0.58], [1, 4.0]);
  const headlineY = useTransform(smoothProgress, [0.18, 0.58], [0, -36]);
  const headlineOpacity = useTransform(smoothProgress, [0.24, 0.56], [1, 0]);
  const headlineBlur = useTransform(smoothProgress, [0.24, 0.56], ["blur(0px)", "blur(10px)"]);
  const captionOpacity = useTransform(smoothProgress, [0.12, 0.3], [1, 0]);
  // An invisible button must not take keyboard focus
  const captionVisibility = useTransform(captionOpacity, (v) => (v > 0 ? "inherit" : "hidden"));
  const captionY = useTransform(smoothProgress, [0.12, 0.3], [0, 14]);

  // High-contrast Cyan-White Optical Aperture Convergence Flash + Dual Laser Sweeps (0.32 -> 0.70)
  const opticalGlowOpacity = useTransform(smoothProgress, [0.32, 0.48, 0.7], [0, 0.78, 0]);
  const opticalGlowScale = useTransform(smoothProgress, [0.32, 0.48, 0.7], [0.76, 1.24, 1.06]);
  const scanLineY = useTransform(smoothProgress, [0.32, 0.68], ["-54%", "54%"]);
  const scanLineAltY = useTransform(smoothProgress, [0.36, 0.7], ["50%", "-50%"]);
  const scanLineOpacity = useTransform(smoothProgress, [0.31, 0.38, 0.6, 0.69], [0, 1, 0.92, 0]);

  // Phase 3 (0.60 -> 0.84): Dramatic 3D perspective Spatial Lock-In for Telemetry Reel Card
  const reelOpacity = useTransform(smoothProgress, [0.6, 0.8], [0, 1]);
  const reelScale = useTransform(smoothProgress, [0.6, 0.84], [0.78, 1]);
  const reelRotateX = useTransform(smoothProgress, [0.6, 0.84], [12, 0]);
  const reelY = useTransform(smoothProgress, [0.6, 0.84], [68, 0]);

  useMotionValueEvent(smoothProgress, "change", (latest) => {
    const nextPhase = latest >= 0.62 ? "reel" : "headline";
    setActivePhase((prev) => (prev === nextPhase ? prev : nextPhase));
  });

  return (
    <div className="relative">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Live 3D LiDAR Point-Cloud Terrain Canvas */}
        <div data-hero-canvas className={`absolute inset-0 z-0 ${canvasStageClass(intro)}`}>
          <TelemetryVortexCanvas
            variant="hero"
            zoomProgressMotion={zoomProgressMotion}
            interactive
            intro={intro.canvasBinding}
            className="h-full w-full"
          />
        </div>

        {/* Balanced radial vignette preserving crisp headline legibility over LiDAR horizon */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: reveal.opacity }}
          className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_58%_44%_at_50%_46%,rgba(6,7,11,0.24)_0%,rgba(6,7,11,0.08)_46%,rgba(6,7,11,0.6)_100%)]"
        />

        {/* High-Contrast Cyan-White Optical Aperture Convergence Flash */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: opticalGlowOpacity, scale: opticalGlowScale }}
          className="pointer-events-none absolute inset-0 z-[2] bg-[radial-gradient(ellipse_58%_44%_at_50%_50%,rgba(240,249,255,0.68)_0%,rgba(125,211,252,0.42)_22%,rgba(56,189,248,0.16)_48%,transparent_74%)] will-change-[transform,opacity] [transform:translateZ(0)]"
        />

        {/* Dual Counter-Sweeping Horizontal LiDAR Laser Beams (GPU transform/opacity only) */}
        <motion.div
          aria-hidden="true"
          style={{ y: scanLineY, opacity: scanLineOpacity }}
          className="pointer-events-none absolute inset-0 z-[3] flex items-center will-change-[transform,opacity] [transform:translateZ(0)]"
        >
          <div className="relative flex w-full items-center justify-center">
            <div className="absolute inset-x-0 h-32 bg-gradient-to-b from-transparent via-[rgba(56,189,248,0.16)] to-transparent" />
            <div className="relative h-[1.5px] w-full bg-gradient-to-r from-transparent via-[rgba(125,211,252,0.92)] to-transparent shadow-[0_0_24px_rgba(56,189,248,0.75)]">
              <div className="mx-auto h-[1.5px] w-[42%] bg-gradient-to-r from-transparent via-white to-transparent" />
            </div>
          </div>
        </motion.div>
        <motion.div
          aria-hidden="true"
          style={{ y: scanLineAltY, opacity: scanLineOpacity }}
          className="pointer-events-none absolute inset-0 z-[3] flex items-center will-change-[transform,opacity] [transform:translateZ(0)]"
        >
          <div className="relative h-px w-full bg-gradient-to-r from-transparent via-[rgba(56,189,248,0.45)] to-transparent" />
        </motion.div>

        {/* Phase 1 & 2: Monumental Display Headline (Explosive Pass-Through Zoom) */}
        <motion.div
          inert={activePhase === "reel"}
          style={{
            scale: headlineScale,
            y: headlineY,
            opacity: headlineOpacity,
            filter: headlineBlur,
          }}
          className={`absolute inset-0 z-10 ${DESKTOP_STAGE} text-center will-change-[transform,opacity,filter] [transform:translateZ(0)] ${
            activePhase === "reel" ? "pointer-events-none" : "pointer-events-auto"
          }`}
        >
          <div className="h-4" aria-hidden="true" />

          <div data-intro-headline className="relative mx-auto inline-block max-w-6xl">
            <HeroHeadline
              frame={intro.frame}
              className={`${DESKTOP_HEADLINE} drop-shadow-[0_12px_36px_rgba(6,7,11,0.72)]`}
            />
          </div>

          {/* Bottom caption + CTA */}
          <motion.div
            style={{ opacity: captionOpacity, visibility: captionVisibility, y: captionY }}
            className="will-change-transform"
          >
            <motion.div
              inert={!intro.heroVisible}
              style={reveal}
              className="flex flex-col items-center gap-5"
            >
              <HeroCaption />
              <ExploreButton onClick={onExplore} />
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Phase 3: Emergent Edge Systems Telemetry Reel Card (3D Perspective Lock-In) */}
        <div
          inert={activePhase !== "reel"}
          className={`absolute inset-0 z-20 flex items-center justify-center pt-16 pb-8 [perspective:1200px] ${
            activePhase === "reel" ? "pointer-events-auto" : "pointer-events-none"
          }`}
        >
          <motion.div
            style={{ opacity: reelOpacity, scale: reelScale, rotateX: reelRotateX, y: reelY }}
            className="w-full will-change-[transform,opacity] [transform-style:preserve-3d]"
          >
            <TelemetryReelCard onExplore={onExplore} />
          </motion.div>
        </div>
      </div>

      {/* Track, then the hero's own 215vh of scroll: the pinned screen plus this spacer */}
      <div aria-hidden="true" data-hero-track />
      <div aria-hidden="true" className="h-[115vh]" />
      <div
        id="home"
        ref={markerRef}
        data-hero-marker
        className="pointer-events-none absolute inset-x-0 bottom-0"
      />
    </div>
  );
}
