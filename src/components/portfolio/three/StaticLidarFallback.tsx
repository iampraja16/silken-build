import { useId } from "react";
import { clamp01, createSeededRandom } from "./terrainMath";

/**
 * Deterministic Isometric LiDAR Topographic Contour & Point-Cloud Scan SVG fallback.
 * Rendered during SSR, prefers-reduced-motion: reduce, or WebGL context loss.
 */
export function StaticLidarFallback({
  variant,
  zoomProgress,
}: {
  variant: "hero" | "ambient";
  zoomProgress: number;
}) {
  const uid = useId().replace(/:/g, "");
  const clampedZoom = clamp01(zoomProgress);
  const isHero = variant === "hero";
  const scanBoost = isHero ? Math.sin(Math.min(clampedZoom, 0.85) * Math.PI) : 0;

  const originX = 720;
  const originY = isHero ? 565 : 500;
  const activeScanRx = isHero ? 420 : 380;
  const activeScanRy = isHero ? 132 : 165;

  // Deterministic topographic contour rows receding toward horizon
  const rowCount = isHero ? 15 : 13;
  const contourPaths: Array<{ d: string; opacity: number; highlight: boolean }> = [];

  for (let row = 0; row < rowCount; row++) {
    const t = row / (rowCount - 1); // 0 = far horizon, 1 = foreground
    const yBase = isHero ? 260 + Math.pow(t, 1.38) * 575 : 175 + Math.pow(t, 1.18) * 635;
    const spanX = 520 + t * 520;
    const steps = 42;
    const segments: string[] = [];

    for (let s = 0; s <= steps; s++) {
      const u = s / steps; // 0..1 across width
      const nx = (u - 0.5) * 2; // -1..1
      const px = originX + nx * spanX;

      // Subtle central haul-road valley + sculpted side mounds
      const valley = 1 - 0.55 * Math.exp(-Math.pow((nx - Math.sin(t * 3.1) * 0.14) / 0.34, 2));
      const moundA = Math.sin(nx * 4.4 + t * 2.6) * Math.cos(t * 4.2 - 0.6) * 26;
      const moundB = Math.cos(nx * 7.8 - t * 3.8) * 11;
      const elev = (moundA + moundB) * valley * (0.45 + 0.55 * t) * (isHero ? 1 : 0.72);
      const py = yBase - elev;
      segments.push(`${s === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`);
    }

    const distToScan = Math.abs(yBase - originY) / activeScanRy;
    const highlight = distToScan > 0.65 && distToScan < 1.18;
    const opacity = (isHero ? 0.08 + t * 0.16 : 0.06 + t * 0.11) + (highlight ? 0.12 : 0);
    contourPaths.push({ d: segments.join(" "), opacity, highlight });
  }

  // Deterministic elevation-coded LiDAR point-cloud dots
  const rand = createSeededRandom(isHero ? 7319 : 9413);
  const pointDots = Array.from({ length: isHero ? 150 : 105 }, () => {
    const t = Math.pow(rand(), 0.85);
    const nx = (rand() - 0.5) * 2;
    const spanX = 500 + t * 520;
    const cx = originX + nx * spanX;
    const yBase = isHero ? 255 + Math.pow(t, 1.38) * 585 : 175 + Math.pow(t, 1.18) * 635;
    const valley = 1 - 0.55 * Math.exp(-Math.pow((nx - Math.sin(t * 3.1) * 0.14) / 0.34, 2));
    const elevVal =
      (Math.sin(nx * 4.4 + t * 2.6) * Math.cos(t * 4.2 - 0.6) * 26 +
        Math.cos(nx * 7.8 - t * 3.8) * 11) *
      valley *
      (0.45 + 0.55 * t);
    const cy = yBase - elevVal * (isHero ? 1 : 0.72);

    // Distance in normalized elliptical coordinates to the active LiDAR scan ring
    const ex = (cx - originX) / activeScanRx;
    const ey = (cy - originY) / activeScanRy;
    const ellipseR = Math.sqrt(ex * ex + ey * ey);
    const onWave = Math.abs(ellipseR - 1.0) < 0.16;
    const isPeak = elevVal > 14.5;

    const fill = onWave ? "#38bdf8" : isPeak ? "#f59e0b" : "#cbd5e1";
    const r = onWave ? 2.15 : isPeak ? 1.85 : 1.15;
    const opacity = onWave
      ? isHero
        ? 0.88
        : 0.58
      : isPeak
        ? isHero
          ? 0.74
          : 0.45
        : isHero
          ? 0.22 + rand() * 0.32
          : 0.14 + rand() * 0.22;

    return { cx, cy, fill, r, opacity };
  });

  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full select-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-bg`} cx="50%" cy="62%" r="72%">
          <stop offset="0%" stopColor="#0d1829" stopOpacity="0.88" />
          <stop offset="52%" stopColor="#080b13" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#06070b" stopOpacity="1" />
        </radialGradient>
        <radialGradient id={`${uid}-lens`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.85" />
          <stop offset="22%" stopColor="#38bdf8" stopOpacity="0.38" />
          <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#06070b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-horizon-fade`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#06070b" stopOpacity="0.96" />
          <stop offset="28%" stopColor="#06070b" stopOpacity="0.25" />
          <stop offset="82%" stopColor="#06070b" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#06070b" stopOpacity="0.88" />
        </linearGradient>
      </defs>

      <rect width="1440" height="900" fill={`url(#${uid}-bg)`} />

      {/* Isometric LiDAR topographic elevation contours */}
      <g fill="none">
        {contourPaths.map((c, idx) => (
          <path
            key={idx}
            d={c.d}
            stroke={c.highlight ? "#38bdf8" : "#94a3b8"}
            strokeWidth={c.highlight ? "1.05" : "0.75"}
            strokeOpacity={c.opacity.toFixed(3)}
          />
        ))}
      </g>

      {/* Concentric LiDAR range rings & faint azimuth crosshair guides */}
      <g fill="none">
        {[155, 290, 420, 585].map((rx, idx) => {
          const ratio = isHero ? 0.31 : 0.43;
          const isScanRing = idx === 2;
          return (
            <ellipse
              key={rx}
              cx={originX}
              cy={originY}
              rx={rx}
              ry={(rx * ratio).toFixed(1)}
              stroke={isScanRing ? "#38bdf8" : "#cbd5e1"}
              strokeWidth={isScanRing ? "1.35" : "0.8"}
              strokeDasharray={isScanRing ? "none" : "5 9"}
              strokeOpacity={isScanRing ? (isHero ? "0.45" : "0.26") : isHero ? "0.14" : "0.09"}
            />
          );
        })}

        {/* Azimuth reticle axes */}
        <line
          x1={originX - 620}
          y1={originY}
          x2={originX + 620}
          y2={originY}
          stroke="#cbd5e1"
          strokeWidth="0.7"
          strokeDasharray="3 11"
          strokeOpacity={isHero ? "0.14" : "0.08"}
        />
        <line
          x1={originX}
          y1={originY - 220}
          x2={originX}
          y2={originY + 210}
          stroke="#cbd5e1"
          strokeWidth="0.7"
          strokeDasharray="3 11"
          strokeOpacity={isHero ? "0.14" : "0.08"}
        />
      </g>

      {/* Elevation & wavefront-coded LiDAR points */}
      <g>
        {pointDots.map((pt, idx) => (
          <circle
            key={idx}
            cx={pt.cx.toFixed(1)}
            cy={pt.cy.toFixed(1)}
            r={pt.r.toFixed(2)}
            fill={pt.fill}
            opacity={pt.opacity.toFixed(2)}
          />
        ))}
      </g>

      {/* Optical LiDAR scanner emitter focal lens pulse (hero dive only) */}
      {scanBoost > 0.2 && (
        <g>
          <ellipse
            cx={originX}
            cy={originY}
            rx={(115 + scanBoost * 150).toFixed(1)}
            ry={(40 + scanBoost * 54).toFixed(1)}
            fill={`url(#${uid}-lens)`}
            opacity={(0.46 + scanBoost * 0.35).toFixed(2)}
          />
          <circle cx={originX} cy={originY} r="3.2" fill="#e0f2fe" opacity="0.85" />
          <circle
            cx={originX}
            cy={originY}
            r="14"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1"
            opacity="0.45"
          />
        </g>
      )}

      {/* Horizon & bottom editorial contrast mask */}
      <rect width="1440" height="900" fill={`url(#${uid}-horizon-fade)`} />
    </svg>
  );
}
