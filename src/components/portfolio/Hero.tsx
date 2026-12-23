import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowDown, ArrowUpRight, Radio } from "lucide-react";
import { PROJECTS, type ProjectVisualType } from "@/data/portfolio";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { scrollToTarget } from "@/lib/smooth-scroll";
import { TelemetryVortexCanvas } from "./three/TelemetryVortexCanvas";
import { ProjectVisual } from "./ProjectVisuals";

const EASE = [0.22, 1, 0.36, 1] as const;

const EMBLEM_MARKS = [
  {
    id: "lora",
    label: "LoRa Signal Wave",
    render: () => (
      <svg viewBox="0 0 36 36" className="h-[58%] w-[58%]" fill="none" aria-hidden="true">
        <circle cx="18" cy="18" r="2.6" fill="currentColor" />
        <path
          d="M12.5 12.5a7.8 7.8 0 0 0 0 11M23.5 12.5a7.8 7.8 0 0 1 0 11"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M8.5 8.5a13.4 13.4 0 0 0 0 19M27.5 8.5a13.4 13.4 0 0 1 0 19"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.65"
        />
      </svg>
    ),
  },
  {
    id: "neural",
    label: "Neural Core",
    render: () => (
      <svg viewBox="0 0 36 36" className="h-[58%] w-[58%]" fill="none" aria-hidden="true">
        <circle cx="18" cy="18" r="4.2" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="9" cy="11" r="2" fill="currentColor" />
        <circle cx="27" cy="11" r="2" fill="currentColor" />
        <circle cx="9" cy="25" r="2" fill="currentColor" />
        <circle cx="27" cy="25" r="2" fill="currentColor" />
        <path
          d="M10.8 12.4 14.6 15.5M25.2 12.4 21.4 15.5M10.8 23.6 14.6 20.5M25.2 23.6 21.4 20.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "canbus",
    label: "CAN Bus Pulse",
    render: () => (
      <svg viewBox="0 0 36 36" className="h-[58%] w-[58%]" fill="none" aria-hidden="true">
        <path
          d="M4 13h7l3-6 4 12 3-6h11"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4 23h7l3 6 4-12 3 6h11"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.6"
        />
      </svg>
    ),
  },
  {
    id: "lidar",
    label: "Lidar Mesh",
    render: () => (
      <svg viewBox="0 0 36 36" className="h-[58%] w-[58%]" fill="none" aria-hidden="true">
        <polygon
          points="18,5 30,12 30,24 18,31 6,24 6,12"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M18 5v26M6 12l12 6 12-6M6 24l12-6 12 6"
          stroke="currentColor"
          strokeWidth="1.3"
          opacity="0.7"
        />
      </svg>
    ),
  },
] as const;

const REEL_SYSTEMS: Array<{
  id: string;
  code: string;
  label: string;
  visual: ProjectVisualType;
  metric: string;
}> = [
  {
    id: "r-sense",
    code: "01",
    label: "R-SENSE · LoRa",
    visual: "r-sense",
    metric: "Up to 45% lower telemetry overhead",
  },
  {
    id: "metrics",
    code: "02",
    label: "METRICS · 3D Lidar",
    visual: "metrics",
    metric: "On-device volumetric point cloud",
  },
  {
    id: "can-bus",
    code: "03",
    label: "ECU · CAN Bus",
    visual: "can-bus",
    metric: "Live CANH / CANL frame bridge",
  },
  {
    id: "techcare",
    code: "04",
    label: "TECHCARE · GRAPHRAG",
    visual: "techcare",
    metric: "Agentic GraphRAG over PPI & EMR",
  },
];

function SensorGlobeBadge() {
  return (
    <span
      aria-hidden="true"
      className="ml-2 inline-flex h-[0.92em] w-[0.92em] translate-y-[-0.04em] items-center justify-center rounded-[0.26em] border border-white/25 bg-white/[0.04] align-middle text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-sm sm:ml-3 md:ml-4"
    >
      <svg viewBox="0 0 40 40" className="h-[68%] w-[68%]" fill="none">
        <circle cx="20" cy="20" r="14" stroke="currentColor" strokeWidth="1.5" />
        <ellipse
          cx="20"
          cy="20"
          rx="6.8"
          ry="14"
          stroke="currentColor"
          strokeWidth="1.35"
          opacity="0.85"
        />
        <path
          d="M6.5 20h27M9 13.5h22M9 26.5h22"
          stroke="currentColor"
          strokeWidth="1.25"
          opacity="0.7"
        />
        <circle cx="26.5" cy="13.5" r="2.4" fill="var(--signal-cyan, #4fd1e8)" />
      </svg>
    </span>
  );
}

function CyclingEmblemBadge({ reducedMotion }: { reducedMotion: boolean }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % EMBLEM_MARKS.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  const current = EMBLEM_MARKS[index];

  return (
    <span
      role="img"
      aria-label={current.label}
      className="mr-2 inline-flex h-[0.92em] w-[0.92em] translate-y-[-0.04em] items-center justify-center overflow-hidden rounded-full border border-white/25 bg-white/[0.05] align-middle text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-sm sm:mr-3 md:mr-4"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={current.id}
          initial={reducedMotion ? false : { opacity: 0, scale: 0.88, rotate: -18 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          exit={reducedMotion ? undefined : { opacity: 0, scale: 0.88, rotate: 18 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="flex h-full w-full items-center justify-center"
        >
          {current.render()}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function TelemetryReelCard({ onExplore }: { onExplore: () => void }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = REEL_SYSTEMS[activeIdx];
  const matchedProject = PROJECTS.find((p) => p.visual === current.visual);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-4">
      <div className="w-full overflow-hidden rounded-2xl border border-white/12 bg-[#0B0D14]/88 shadow-[0_32px_90px_-30px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
        {/* Top telemetry status bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--signal-cyan,#4fd1e8)] opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--signal-cyan,#4fd1e8)]" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/80 sm:text-[11px]">
              07 DEPLOYED &amp; FIELD SYSTEMS · LORA / DEEPSTREAM / CAN / GRAPHRAG
            </span>
          </div>
          <span className="hidden items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/45 sm:inline-flex">
            <Radio className="h-3 w-3 text-[var(--signal-amber,#e8b04f)]" />
            TELEMETRY REEL
          </span>
        </div>

        {/* Interactive schematic switcher tabs */}
        <div
          role="tablist"
          aria-label="Edge system telemetry previews"
          className="grid grid-cols-2 gap-1.5 border-b border-white/10 bg-white/[0.02] p-2 sm:grid-cols-4 sm:px-4"
        >
          {REEL_SYSTEMS.map((sys, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={sys.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveIdx(idx)}
                className={`flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-2.5 py-2 font-mono text-[10px] uppercase tracking-[0.14em] transition-[background-color,border-color,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)] ${
                  active
                    ? "border border-white/20 bg-white/10 text-white"
                    : "border border-transparent text-white/55 hover:bg-white/[0.04] hover:text-white/85"
                }`}
              >
                <span className="text-[var(--signal-cyan,#4fd1e8)]">{sys.code}</span>
                <span className="truncate">{sys.label}</span>
              </button>
            );
          })}
        </div>

        {/* Visual viewport */}
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="relative h-56 overflow-hidden border-b border-white/10 bg-[#06070B] md:col-span-7 md:h-64 md:border-b-0 md:border-r">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: EASE }}
                className="h-full w-full"
              >
                <ProjectVisual type={current.visual} mode="card" className="h-full w-full" />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex flex-col justify-between gap-4 p-5 sm:p-6 md:col-span-5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--signal-cyan,#4fd1e8)]">
                SYSTEM // {current.code}
              </p>
              <h2 className="mt-2 font-sans text-xl font-semibold tracking-[-0.03em] text-white sm:text-2xl">
                {matchedProject?.title ?? current.label}
              </h2>
              <p className="mt-1 text-xs text-white/55">{matchedProject?.subtitle}</p>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                {matchedProject?.lead ?? current.metric}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--signal-amber,#e8b04f)]">
                {matchedProject?.impact ?? current.metric}
              </span>
              <button
                type="button"
                onClick={onExplore}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-md px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/85 underline underline-offset-4 transition-colors duration-200 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)]"
              >
                All 07 <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Showreel-style CTA Pill */}
      <button
        type="button"
        onClick={onExplore}
        className="group inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-white/18 bg-[#0E1018]/90 px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-white/90 shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-md transition-[background-color,border-color,color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-white/35 hover:bg-white/12 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)]"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--signal-cyan,#4fd1e8)]" />
        <span>Explore Selected Works</span>
        <ArrowDown className="h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0.5" />
      </button>
    </div>
  );
}

/**
 * Isolated LiDAR corner telemetry readout updated via DOM refs + MotionValue
 * so scrolling never triggers React re-renders in Hero or TelemetryReelCard.
 */
function LidarHudReadout({ zoomProgressMotion }: { zoomProgressMotion: MotionValue<number> }) {
  const altRef = useRef<HTMLSpanElement>(null);
  const sweepRef = useRef<HTMLSpanElement>(null);
  const lastAltRef = useRef("4.2M");
  const lastSweepRef = useRef("00%");

  const sweepTrackScale = useTransform(zoomProgressMotion, (v) => Math.max(0.12, v));

  const syncReadouts = useCallback((latest: number) => {
    const clamped = Math.max(0, Math.min(1, latest));
    const nextAlt = `${(4.2 - clamped * 3.1).toFixed(1)}M`;
    if (nextAlt !== lastAltRef.current) {
      lastAltRef.current = nextAlt;
      if (altRef.current) {
        altRef.current.textContent = nextAlt;
      }
    }

    const nextSweep = `${String(Math.round(clamped * 100)).padStart(2, "0")}%`;
    if (nextSweep !== lastSweepRef.current) {
      lastSweepRef.current = nextSweep;
      if (sweepRef.current) {
        sweepRef.current.textContent = nextSweep;
      }
    }
  }, []);

  useEffect(() => {
    syncReadouts(zoomProgressMotion.get());
  }, [zoomProgressMotion, syncReadouts]);

  useMotionValueEvent(zoomProgressMotion, "change", syncReadouts);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, delay: 0.38, ease: EASE }}
      className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-white/48 tabular-nums"
    >
      <span>
        ALT{" "}
        <span ref={altRef} className="text-white/70">
          4.2M
        </span>
      </span>
      <span className="text-white/20">/</span>
      <span>
        SWEEP{" "}
        <span ref={sweepRef} className="text-[var(--signal-cyan,#4fd1e8)]">
          00%
        </span>
      </span>
      <span className="relative h-[1.5px] w-10 overflow-hidden rounded-full bg-white/12">
        <motion.span
          style={{ scaleX: sweepTrackScale }}
          className="block h-full w-full origin-left bg-[var(--signal-cyan,#4fd1e8)]/80 will-change-transform"
        />
      </span>
      <span className="h-2.5 w-2.5 border-b border-r border-white/20" />
    </motion.div>
  );
}

/**
 * Mounted ONLY on desktop viewports when reduced motion is off,
 * guaranteeing `stageRef` is always hydrated before `useScroll` runs.
 */
function DesktopScrollPortal({ onExplore }: { onExplore: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [activePhase, setActivePhase] = useState<"headline" | "reel">("headline");

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    mass: 0.25,
  });

  // Live zoom MotionValue passed directly to WebGL & HUD without triggering React re-renders
  const zoomProgressMotion = useTransform(smoothProgress, [0.18, 0.8], [0, 1], { clamp: true });

  // Phase 1 -> Phase 2: bold pass-through zoom (scale 1 -> 4.0, y 0 -> -36px, optical blur 0 -> 10px)
  const headlineScale = useTransform(smoothProgress, [0.18, 0.58], [1, 4.0]);
  const headlineY = useTransform(smoothProgress, [0.18, 0.58], [0, -36]);
  const headlineOpacity = useTransform(smoothProgress, [0.24, 0.56], [1, 0]);
  const headlineBlur = useTransform(smoothProgress, [0.24, 0.56], ["blur(0px)", "blur(10px)"]);
  const captionOpacity = useTransform(smoothProgress, [0.12, 0.3], [1, 0]);
  const captionY = useTransform(smoothProgress, [0.12, 0.3], [0, 14]);

  // Whisper-quiet LiDAR corner HUD tracks initial dive readout then dissolves before reel lock
  const hudOpacity = useTransform(smoothProgress, [0.2, 0.46], [1, 0]);
  const hudY = useTransform(smoothProgress, [0.2, 0.46], [0, 10]);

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
    <div ref={stageRef} className="relative min-h-[215vh]">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Live 3D LiDAR Point-Cloud Terrain Canvas */}
        <div className="absolute inset-0 z-0">
          <TelemetryVortexCanvas
            variant="hero"
            zoomProgressMotion={zoomProgressMotion}
            interactive
            className="h-full w-full"
          />
        </div>

        {/* Balanced radial vignette preserving crisp headline legibility over LiDAR horizon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_58%_44%_at_50%_46%,rgba(6,7,11,0.38)_0%,rgba(6,7,11,0.14)_46%,rgba(6,7,11,0.82)_100%)]"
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

        {/* Subtle Architectural LiDAR HUD Framing (Desktop only, fades on dive) */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: hudOpacity, y: hudY }}
          className="pointer-events-none absolute inset-x-7 bottom-7 z-10 hidden items-end justify-between will-change-[transform,opacity] lg:flex xl:inset-x-10"
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.34, ease: EASE }}
            className="flex items-center gap-2.5"
          >
            <span className="h-2.5 w-2.5 border-b border-l border-white/20" />
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--signal-cyan,#4fd1e8)] opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--signal-cyan,#4fd1e8)]" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/48">
              LIDAR-FIELD // 3D POINT CLOUD
            </span>
          </motion.div>

          <LidarHudReadout zoomProgressMotion={zoomProgressMotion} />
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
          className={`absolute inset-0 z-10 flex flex-col items-center justify-between px-6 pt-28 pb-10 text-center will-change-[transform,opacity,filter] [transform:translateZ(0)] ${
            activePhase === "reel" ? "pointer-events-none" : "pointer-events-auto"
          }`}
        >
          <div className="h-4" aria-hidden="true" />

          <div className="mx-auto max-w-6xl">
            <h1 className="font-sans text-[clamp(2.65rem,7.2vw,6.45rem)] font-semibold leading-[1.03] tracking-[-0.045em] text-white drop-shadow-[0_12px_36px_rgba(6,7,11,0.72)]">
              <motion.span
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.68, delay: 0.04, ease: EASE }}
                className="block will-change-transform"
              >
                Engineering
                <SensorGlobeBadge />
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.68, delay: 0.11, ease: EASE }}
                className="block will-change-transform"
              >
                edge{" "}
                <span className="font-display font-normal italic text-gradient">intelligence</span>
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.68, delay: 0.18, ease: EASE }}
                className="block will-change-transform"
              >
                <CyclingEmblemBadge reducedMotion={false} />
                for the real world.
              </motion.span>
            </h1>
          </div>

          {/* Bottom micro-caption + CTA + scroll cue */}
          <motion.div
            style={{ opacity: captionOpacity, y: captionY }}
            className="will-change-transform"
          >
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.26, ease: EASE }}
              className="flex flex-col items-center gap-5"
            >
              <p className="max-w-lg font-mono text-[10px] leading-relaxed tracking-[0.18em] text-white/68 uppercase sm:text-[11px]">
                PRAJA — AIOT ENGINEER. BRIDGING EMBEDDED HARDWARE, EDGE COMPUTING, COMPUTER VISION
                &amp; INDUSTRIAL AI SYSTEMS.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onExplore}
                  className="group inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/22 bg-white/10 px-5 py-2 text-xs font-medium tracking-wide text-white backdrop-blur-md transition-[background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-white/40 hover:bg-white/16 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)]"
                >
                  Explore Works
                  <ArrowDown className="h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0.5" />
                </button>
                <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/48">
                  <span className="h-3.5 w-px bg-white/25" aria-hidden="true" />
                  Scroll to dive
                </span>
              </div>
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
    </div>
  );
}

export function Hero() {
  const prefersReducedMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const useScrollPortal = isDesktop && !prefersReducedMotion;

  const scrollToWork = () => {
    scrollToTarget("#work", { immediate: prefersReducedMotion });
  };

  return (
    <MotionConfig reducedMotion="user">
      <section id="home" data-surface="dark" className="relative bg-[#06070B] text-white">
        {useScrollPortal ? (
          <DesktopScrollPortal onExplore={scrollToWork} />
        ) : (
          /* Compact, accessible flow for SSR, mobile viewports & prefers-reduced-motion */
          <div className="relative overflow-hidden">
            <div className="relative flex min-h-[88svh] flex-col items-center justify-between px-5 pt-28 pb-12 text-center">
              <div className="absolute inset-0 z-0">
                <TelemetryVortexCanvas
                  variant="hero"
                  zoomProgress={0}
                  interactive={false}
                  className="h-full w-full opacity-85"
                />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_72%_54%_at_50%_46%,rgba(6,7,11,0.34)_0%,rgba(6,7,11,0.88)_100%)]"
              />

              <div className="h-2" aria-hidden="true" />

              <div className="relative z-10 mx-auto max-w-4xl">
                <h1 className="font-sans text-[clamp(2.35rem,9.5vw,4.75rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-white drop-shadow-[0_10px_30px_rgba(6,7,11,0.72)]">
                  <span className="block">
                    Engineering
                    <SensorGlobeBadge />
                  </span>
                  <span className="block">
                    edge{" "}
                    <span className="font-display font-normal italic text-gradient">
                      intelligence
                    </span>
                  </span>
                  <span className="block">
                    <CyclingEmblemBadge reducedMotion={prefersReducedMotion} />
                    for the real world.
                  </span>
                </h1>
              </div>

              <div className="relative z-10 mt-10 flex flex-col items-center gap-5">
                <p className="max-w-md font-mono text-[10px] leading-relaxed tracking-[0.16em] text-white/70 uppercase sm:text-[11px]">
                  PRAJA — AIOT ENGINEER. BRIDGING EMBEDDED HARDWARE, EDGE COMPUTING, COMPUTER VISION
                  &amp; INDUSTRIAL AI SYSTEMS.
                </p>
                <button
                  type="button"
                  onClick={scrollToWork}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-2.5 text-sm font-medium text-white backdrop-blur-md transition-[background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-white/40 hover:bg-white/18 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)]"
                >
                  Explore Works
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative z-10 pb-16 pt-2">
              <TelemetryReelCard onExplore={scrollToWork} />
            </div>
          </div>
        )}
      </section>
    </MotionConfig>
  );
}
