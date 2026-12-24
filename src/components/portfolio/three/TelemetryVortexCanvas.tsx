import { useEffect, useRef, useState } from "react";
import type { MotionValue } from "framer-motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import type { CanvasIntroBinding } from "../intro/introTypes";
import { StaticLidarFallback } from "./StaticLidarFallback";
import { createTerrainEngine, type TerrainEngine } from "./terrainEngine";
import { clamp01 } from "./terrainMath";
import { useStoryIntro } from "./useStoryIntro";

export interface TelemetryVortexCanvasProps {
  className?: string;
  /** Scroll-driven zoom/dive factor from 0 (idle) to 1 (spatial lock overview) */
  zoomProgress?: number;
  /** Optional Framer Motion value read directly per rAF frame without React re-renders */
  zoomProgressMotion?: MotionValue<number>;
  /** Visual variant: 'hero' (3D LiDAR terrain flythrough) or 'ambient' (serene high-oblique LiDAR horizon) */
  variant?: "hero" | "ambient";
  /** Optional interactive pointer parallax */
  interactive?: boolean;
  /** Hands the stage to the hero intro. Absent or null behaves as the final hero. */
  intro?: CanvasIntroBinding | null;
}

export function TelemetryVortexCanvas({
  className,
  zoomProgress = 0,
  zoomProgressMotion,
  variant = "hero",
  interactive = true,
  intro,
}: TelemetryVortexCanvasProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const zoomTargetRef = useRef(clamp01(zoomProgress));
  const zoomMotionRef = useRef<MotionValue<number> | undefined>(zoomProgressMotion);
  const interactiveRef = useRef(interactive);
  const introRef = useRef<CanvasIntroBinding | null>(intro ?? null);
  const [engine, setEngine] = useState<TerrainEngine | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    zoomTargetRef.current = clamp01(zoomProgress);
  }, [zoomProgress]);

  useEffect(() => {
    zoomMotionRef.current = zoomProgressMotion;
  }, [zoomProgressMotion]);

  useEffect(() => {
    interactiveRef.current = interactive;
  }, [interactive]);

  useEffect(() => {
    introRef.current = intro ?? null;
  }, [intro]);

  useEffect(() => {
    const container = containerRef.current;
    if (prefersReducedMotion || !container) return;

    let cancelled = false;
    let created: TerrainEngine | null = null;

    const init = async () => {
      const THREE = await import("three");
      if (cancelled) return;
      created = createTerrainEngine(THREE, {
        container,
        variant,
        readZoom: () => clamp01(zoomMotionRef.current?.get() ?? zoomTargetRef.current),
        isInteractive: () => interactiveRef.current,
        readIntroFrame: () => introRef.current?.frame.get() ?? null,
        onContextLost: () => setWebglFailed(true),
      });
      setEngine(created);
    };
    init().catch((error: unknown) => {
      console.error("LiDAR terrain unavailable", error);
      if (!cancelled) setWebglFailed(true);
    });

    return () => {
      cancelled = true;
      created?.dispose();
      setEngine(null);
    };
  }, [prefersReducedMotion, variant]);

  useStoryIntro(engine, introRef, intro, webglFailed || prefersReducedMotion);

  const usable = !webglFailed && !prefersReducedMotion;
  const showCanvas = usable && engine !== null;
  // While an intro binding exists the static terrain must not show through, and nothing fades
  const introHoldsStage = usable && Boolean(intro);

  return (
    <div
      className={cn(
        "pointer-events-none relative h-full w-full overflow-hidden bg-[#06070B]",
        className,
      )}
      aria-hidden="true"
    >
      {/* Static SSR / Reduced Motion / Fallback Isometric LiDAR Contour Layer */}
      <div
        data-lidar-fallback
        className={cn(
          "absolute inset-0",
          introHoldsStage
            ? "opacity-0"
            : ["transition-opacity duration-700", showCanvas ? "opacity-0" : "opacity-100"],
        )}
      >
        <StaticLidarFallback variant={variant} zoomProgress={zoomProgress} />
      </div>

      {/* Live WebGL LiDAR Point-Cloud Canvas Mount */}
      <div
        ref={containerRef}
        className={cn(
          "absolute inset-0",
          introHoldsStage
            ? "opacity-100"
            : ["transition-opacity duration-700", showCanvas ? "opacity-100" : "opacity-0"],
        )}
      />
    </div>
  );
}
