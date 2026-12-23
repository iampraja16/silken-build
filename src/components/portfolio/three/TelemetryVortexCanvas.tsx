import { useEffect, useId, useRef, useState } from "react";
import type { MotionValue } from "framer-motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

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
}

/** Deterministic PRNG (Mulberry32) so point clouds and SVG fallbacks are repeatable and SSR-safe */
function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep01(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

/**
 * Low-frequency base terrain height used on CPU to drape precision LiDAR range rings
 * and azimuth ticks smoothly onto the topographic floor.
 */
function sampleGuideFloorElevation(x: number, z: number, amp: number): number {
  const roadCenter = Math.sin(z * 0.085) * 3.4;
  const roadDist = (x - roadCenter) / 4.6;
  const corridor = 1.0 - 0.52 * Math.exp(-(roadDist * roadDist));

  const ridgeA = Math.sin(x * 0.13 + 0.4) * Math.cos(z * 0.11 - 0.35) * 1.15;
  const ridgeB = Math.sin(x * 0.19 - z * 0.17 + 1.05) * 0.65;
  const base = (ridgeA + ridgeB) * corridor;
  return base * amp - 1.15;
}

/**
 * Deterministic Isometric LiDAR Topographic Contour & Point-Cloud Scan SVG fallback.
 * Rendered during SSR, prefers-reduced-motion: reduce, or WebGL context loss.
 */
function StaticLidarFallback({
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

      {/* Optical LiDAR scanner emitter focal lens pulse (Hero only) */}
      {isHero && (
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

const LIDAR_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uZoom;
  uniform float uTravelZ;
  uniform float uScanRadius;
  uniform float uScanRadiusAlt;
  uniform float uPixelRatio;
  uniform float uIsHero;
  uniform float uTerrainAmp;

  attribute float aSize;
  attribute float aPhase;
  attribute float aJitter;

  varying float vElevation;
  varying float vScanGlow;
  varying float vAnomaly;
  varying float vAlpha;
  varying float vContour;

  // Smooth multi-octave procedural topography:
  // sweeping haul-road corridor + volumetric material mounds + micro roughness anomalies
  vec2 computeTopography(vec2 p) {
    float roadCenter = sin(p.y * 0.085) * 3.4 + cos(p.y * 0.042) * 1.4;
    float roadDist = (p.x - roadCenter) / 4.4;
    float corridor = 1.0 - 0.58 * exp(-roadDist * roadDist);

    // Macro terrain ridges
    float macroA = sin(p.x * 0.13 + 0.4) * cos(p.y * 0.11 - 0.35) * 1.55;
    float macroB = sin(p.x * 0.19 - p.y * 0.17 + 1.05) * 0.92;

    // Volumetric stockpile mounds (METRICS-style elevation domes)
    float moundSignal = sin(p.x * 0.165 + 1.65) * cos(p.y * 0.155 + 0.55);
    float mounds = pow(max(0.0, moundSignal), 2.0) * 2.15;

    // Secondary flank terracing
    float flankLift = smoothstep(5.5, 22.0, abs(p.x)) * 1.15;

    // Fine surface roughness / road-profile anomalies (R-SENSE / ZED X stereo depth)
    float micro =
      sin(p.x * 0.56 + p.y * 0.44 + 0.7) *
      cos(p.x * 0.37 - p.y * 0.51) *
      0.38;

    float rawH = (macroA + macroB + mounds) * corridor + flankLift * 0.45 + micro;
    return vec2(rawH * uTerrainAmp, micro);
  }

  void main() {
    // Seamless infinite streaming along +Z toward camera over [-28 .. +22] (span = 50.0)
    float zSpan = 50.0;
    float zMin = -28.0;
    float shiftedZ = mod(position.z + uTravelZ - zMin, zSpan) + zMin;
    float x = position.x;

    // World-space sample coordinates keep mounds scrolling smoothly toward the camera
    vec2 worldXZ = vec2(x, shiftedZ - uTravelZ);
    vec2 topo = computeTopography(worldXZ);
    float baseH = topo.x;
    float microRough = topo.y;

    // Subtle organic breathing on ambient terrain
    float microBreath = sin(uTime * 0.65 + aPhase) * 0.045;

    // Continuous radial LiDAR laser sweep centered at scanner origin (0, -3.5)
    float scanOriginZ = uIsHero > 0.5 ? -3.5 : -2.0;
    float radialDist = length(vec2(x, shiftedZ - scanOriginZ));

    // Primary razor-sharp laser ring + phosphor persistence trail behind wavefront
    float edgeDistA = radialDist - uScanRadius;
    float waveEdgeA = exp(-(edgeDistA * edgeDistA) / 0.34);
    float trailA = step(0.0, -edgeDistA) * exp(edgeDistA * 0.28) * 0.56;

    // Secondary harmonic pulse offset by half sweep cycle
    float edgeDistB = radialDist - uScanRadiusAlt;
    float waveEdgeB = exp(-(edgeDistB * edgeDistB) / 0.52) * 0.54;
    float trailB = step(0.0, -edgeDistB) * exp(edgeDistB * 0.36) * 0.22;

    float wavePeak = clamp(waveEdgeA + waveEdgeB, 0.0, 1.35);
    float scanGlow = clamp(waveEdgeA * 1.15 + trailA + waveEdgeB + trailB, 0.0, 1.45);

    // Expressive vertical scan-lift when laser beam intersects the point + kinetic dive surge
    float diveBellV = sin(clamp((uZoom - 0.14) / 0.48, 0.0, 1.0) * 3.14159);
    float scanLift = wavePeak * (uIsHero > 0.5 ? (0.52 + diveBellV * 0.32) : 0.26);
    float y = baseH + microBreath + scanLift - 1.15;

    // Subtle kinetic radial flare during peak dive rush (optical warp feel)
    float warpFlare = uIsHero > 0.5 ? (1.0 + diveBellV * 0.085 * smoothstep(4.0, 22.0, abs(x))) : 1.0;
    vec4 mvPosition = modelViewMatrix * vec4(x * warpFlare, y, shiftedZ, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float dist = max(1.05, -mvPosition.z);

    // Smooth boundary fades so streaming terrain never pops at horizon or edges
    float zFarFade = smoothstep(-27.8, -19.0, shiftedZ);
    float zNearWrapFade = 1.0 - smoothstep(14.5, 21.8, shiftedZ);
    float xEdgeFade = 1.0 - smoothstep(18.5, 25.8, abs(x));
    float camNearFade = smoothstep(1.2, 4.0, dist);
    float camFarFade = smoothstep(54.0, 11.0, dist);

    // Subtle topographic contour line emphasis every ~0.72m elevation step
    float contourWave = abs(fract(baseH * 1.35 + 0.5) - 0.5) * 2.0;
    float contourBoost = smoothstep(0.74, 1.0, contourWave);

    // High-elevation peaks & roughness anomalies gleam selectively in Industrial Amber
    float peakMask = smoothstep(1.05, 2.25, baseH);
    float roughMask = smoothstep(0.22, 0.35, abs(microRough)) * smoothstep(0.22, 1.05, baseH);
    float anomaly = clamp(max(peakMask, roughMask * 0.9), 0.0, 1.0);

    // Crisp visual contrast: restrained base cloud protects WCAG AA headline, wavefront & peaks pop hard
    float baseAlpha = uIsHero > 0.5 ? 0.36 : 0.34;
    float alpha =
      zFarFade *
      zNearWrapFade *
      xEdgeFade *
      camNearFade *
      camFarFade *
      (baseAlpha + contourBoost * 0.18 + scanGlow * (uIsHero > 0.5 ? 0.78 : 0.58) + anomaly * 0.34);

    // Subtle attenuation behind the centered upper Hero headline zone at idle
    if (uIsHero > 0.5) {
      float diveEase = smoothstep(0.10, 0.48, uZoom);
      float centerCalm = 1.0 - 0.24 * exp(-(x * x) / 36.0) * (1.0 - diveEase);
      alpha *= centerCalm;
    }

    vElevation = baseH;
    vScanGlow = scanGlow;
    vAnomaly = anomaly;
    vContour = contourBoost;
    vAlpha = clamp(alpha, 0.0, 1.0);

    // High-contrast dynamic point sizing: crisp micro-dots on base cloud, bold luminous pop on wavefront & dive
    float flyBoost = uIsHero > 0.5 ? (1.0 + diveBellV * 0.55) : 0.98;
    float waveSizeBoost = 1.0 + wavePeak * 0.95 + anomaly * 0.32;
    float rawPointSize = (aSize * 27.5 * flyBoost * waveSizeBoost * uPixelRatio) / dist;
    gl_PointSize = clamp(rawPointSize + aJitter * 0.3, 1.25, 16.0);
  }
`;

const LIDAR_FRAGMENT_SHADER = /* glsl */ `
  varying float vElevation;
  varying float vScanGlow;
  varying float vAnomaly;
  varying float vAlpha;
  varying float vContour;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Crisp pinpoint optical dot with refined halo on laser-illuminated points
    float core = exp(-d * d * 28.0);
    float haloStrength = 0.28 + clamp(vScanGlow, 0.0, 1.0) * 0.52 + vAnomaly * 0.18;
    float halo = exp(-d * d * 8.2) * haloStrength;
    float shape = core + halo;

    // Elevation-coded Industrial AIoT Palette
    vec3 deepSlate = vec3(0.45, 0.55, 0.70);
    vec3 coolPlatinum = vec3(0.76, 0.84, 0.94);
    vec3 signalCyan = vec3(0.22, 0.74, 0.97);      // #38bdf8
    vec3 iceCyan = vec3(0.76, 0.94, 1.0);          // optical scan highlight
    vec3 industrialAmber = vec3(0.96, 0.62, 0.04); // #f59e0b
    vec3 warmAmber = vec3(1.0, 0.82, 0.42);

    // Base unscanned point cloud: refined cool slate-platinum modulated by elevation & contours
    float elevNorm = clamp((vElevation + 1.4) / 3.4, 0.0, 1.0);
    vec3 baseCol = mix(deepSlate, coolPlatinum, elevNorm * 0.72 + vContour * 0.28);

    // High-elevation peaks & surface anomalies gleam selectively in Industrial Amber
    vec3 amberCol = mix(industrialAmber, warmAmber, core * 0.4);
    vec3 terrainCol = mix(baseCol, amberCol, vAnomaly * 0.85);

    // Active radial LiDAR scan wavefront overrides smoothly into luminous Signal Cyan
    float cyanMix = clamp(vScanGlow * 0.95, 0.0, 1.0);
    vec3 scanCol = mix(signalCyan, iceCyan, clamp(vScanGlow - 0.55, 0.0, 1.0) * 0.75 + core * 0.35);
    vec3 col = mix(terrainCol, scanCol, cyanMix);

    // Crisp optical center glint on scanned & anomaly points
    col = mix(col, vec3(1.0), core * (0.22 + cyanMix * 0.42 + vAnomaly * 0.16));

    gl_FragColor = vec4(col, clamp(shape * vAlpha, 0.0, 1.0));
  }
`;

const GUIDE_VERTEX_SHADER = /* glsl */ `
  uniform float uScanRadius;
  uniform float uScanRadiusAlt;
  uniform float uOriginZ;

  varying float vRadialDist;
  varying float vWaveHit;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    float r = length(vec2(position.x, position.z - uOriginZ));
    vRadialDist = r;

    float dA = r - uScanRadius;
    float dB = r - uScanRadiusAlt;
    float hitA = exp(-(dA * dA) / 0.85);
    float hitB = exp(-(dB * dB) / 1.05) * 0.45;
    vWaveHit = clamp(hitA + hitB, 0.0, 1.0);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const GUIDE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uBaseOpacity;
  uniform float uBoostOpacity;
  uniform vec3 uBaseColor;
  uniform vec3 uScanColor;

  varying float vRadialDist;
  varying float vWaveHit;

  void main() {
    float edgeFade = 1.0 - smoothstep(20.5, 25.0, vRadialDist);
    vec3 col = mix(uBaseColor, uScanColor, vWaveHit);
    float alpha = (uBaseOpacity + vWaveHit * uBoostOpacity) * edgeFade;
    gl_FragColor = vec4(col, alpha);
  }
`;

const EMITTER_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const EMITTER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uZoom;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    // Dramatic collimated LiDAR optical aperture convergence peaking sharply at 0.44..0.56, extinguishing by 0.72
    float divePeak = exp(-pow((uZoom - 0.49) / 0.135, 2.0));
    float extinguish = 1.0 - smoothstep(0.58, 0.72, uZoom);
    float intensity = (0.42 * extinguish) + divePeak * 1.85;

    // Precision concentric focal aperture rings (not a cosmic star burst)
    float innerRing = exp(-pow((r - 0.16 - divePeak * 0.05) / 0.018, 2.0)) * (0.95 + divePeak * 0.45);
    float outerRing = exp(-pow((r - 0.42 - divePeak * 0.14) / 0.015, 2.0)) * (0.65 + divePeak * 0.4);
    float sweepRingRadius = fract(uTime * (0.28 + divePeak * 0.42)) * 0.94;
    float pulseRing = exp(-pow((r - sweepRingRadius) / 0.022, 2.0)) * (1.0 - sweepRingRadius) * 0.82;

    // Hairline optical reticle crosshair inside lens aperture
    float axisX = exp(-abs(p.y) * 95.0) * smoothstep(0.76, 0.12, r) * smoothstep(0.05, 0.12, r);
    float axisY = exp(-abs(p.x) * 95.0) * smoothstep(0.76, 0.12, r) * smoothstep(0.05, 0.12, r);
    float crosshair = (axisX + axisY) * (0.48 + divePeak * 0.4);

    // Crisp collimated cyan-white focal center + bright optical bloom at dive peak
    float focalDot = exp(-r * r * (36.0 - divePeak * 22.0));
    float apertureGlow = exp(-r * r * (5.2 - divePeak * 2.6)) * (0.55 + divePeak * 0.65);

    vec3 signalCyan = vec3(0.22, 0.74, 0.97);
    vec3 iceCyan = vec3(0.84, 0.97, 1.0);

    float ringEnergy = innerRing + outerRing + pulseRing + crosshair;
    vec3 col =
      apertureGlow * mix(signalCyan, iceCyan, divePeak * 0.55) +
      ringEnergy * mix(signalCyan, iceCyan, 0.65) +
      focalDot * mix(iceCyan, vec3(1.0), 0.85);

    float alpha = clamp((focalDot * 1.1 + apertureGlow + ringEnergy * 0.95) * intensity, 0.0, 1.0);
    gl_FragColor = vec4(col * (0.95 + divePeak * 0.85), alpha);
  }
`;

export function TelemetryVortexCanvas({
  className,
  zoomProgress = 0,
  zoomProgressMotion,
  variant = "hero",
  interactive = true,
}: TelemetryVortexCanvasProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const zoomTargetRef = useRef(clamp01(zoomProgress));
  const zoomMotionRef = useRef<MotionValue<number> | undefined>(zoomProgressMotion);
  const interactiveRef = useRef(interactive);
  const [webglReady, setWebglReady] = useState(false);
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
    if (prefersReducedMotion || typeof window === "undefined") {
      setWebglReady(false);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let rafId = 0;
    let isVisible = true;
    let isTabVisible = !document.hidden;

    let cleanupFn: (() => void) | null = null;

    const init = async () => {
      try {
        const THREE = await import("three");
        if (cancelled || !containerRef.current) return;

        const rect = container.getBoundingClientRect();
        const width = Math.max(1, Math.floor(rect.width || window.innerWidth));
        const height = Math.max(1, Math.floor(rect.height || window.innerHeight));

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        });

        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height, false);
        renderer.setClearColor(0x06070b, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        const canvas = renderer.domElement;
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        canvas.style.display = "block";
        canvas.setAttribute("aria-hidden", "true");
        container.appendChild(canvas);

        const isHero = variant === "hero";
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 120);

        const isMobile = window.innerWidth < 768;
        // ~8,800 desktop / ~4,600 mobile points for Hero; leaner calm density for Ambient
        const gridCols = isHero ? (isMobile ? 80 : 110) : isMobile ? 62 : 88;
        const gridRows = isHero ? (isMobile ? 58 : 80) : isMobile ? 42 : 56;
        const particleCount = gridCols * gridRows;

        const rand = createSeededRandom(isHero ? 202604 : 202612);

        const positions = new Float32Array(particleCount * 3);
        const aSize = new Float32Array(particleCount);
        const aPhase = new Float32Array(particleCount);
        const aJitter = new Float32Array(particleCount);

        const xMin = -26;
        const xMax = 26;
        const zMin = -28;
        const zMax = 22;
        const stepX = (xMax - xMin) / Math.max(1, gridCols - 1);
        const stepZ = (zMax - zMin) / Math.max(1, gridRows - 1);

        let idx = 0;
        for (let r = 0; r < gridRows; r++) {
          const baseZ = zMin + r * stepZ;
          for (let c = 0; c < gridCols; c++) {
            const baseX = xMin + c * stepX;
            // Subtle organic jitter preserves structured LiDAR scanline aesthetic without moire aliasing
            const jx = (rand() - 0.5) * stepX * 0.58;
            const jz = (rand() - 0.5) * stepZ * 0.44;

            positions[idx * 3] = baseX + jx;
            positions[idx * 3 + 1] = 0;
            positions[idx * 3 + 2] = baseZ + jz;

            aSize[idx] = 0.72 + Math.pow(rand(), 2.4) * 1.45;
            aPhase[idx] = rand() * Math.PI * 2;
            aJitter[idx] = rand();
            idx++;
          }
        }

        const particleGeometry = new THREE.BufferGeometry();
        particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        particleGeometry.setAttribute("aSize", new THREE.BufferAttribute(aSize, 1));
        particleGeometry.setAttribute("aPhase", new THREE.BufferAttribute(aPhase, 1));
        particleGeometry.setAttribute("aJitter", new THREE.BufferAttribute(aJitter, 1));
        // Expansive bounding sphere prevents false frustum culling during shader Z streaming
        particleGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -3), 42);

        const terrainAmp = isHero ? 1.08 : 0.92;
        const scanOriginZ = isHero ? -3.5 : -2.0;

        const readTargetZoom = () => {
          const motionVal = zoomMotionRef.current;
          return clamp01(motionVal !== undefined ? motionVal.get() : zoomTargetRef.current);
        };

        const particleMaterial = new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uZoom: { value: readTargetZoom() },
            uTravelZ: { value: 0 },
            uScanRadius: { value: 0 },
            uScanRadiusAlt: { value: 13.0 },
            uPixelRatio: { value: pixelRatio },
            uIsHero: { value: isHero ? 1.0 : 0.0 },
            uTerrainAmp: { value: terrainAmp },
          },
          vertexShader: LIDAR_VERTEX_SHADER,
          fragmentShader: LIDAR_FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });

        const lidarGroup = new THREE.Group();
        const points = new THREE.Points(particleGeometry, particleMaterial);
        lidarGroup.add(points);

        // Precision Spatial Floor Guides: Concentric LiDAR range rings [4.5, 9.5, 15.5, 22.0]
        const guideGeometries: InstanceType<typeof THREE.BufferGeometry>[] = [];
        const guideMaterials: InstanceType<typeof THREE.ShaderMaterial>[] = [];

        const ringRadii = [4.5, 9.5, 15.5, 22.0];
        const sharedRingUniforms = {
          uScanRadius: { value: 0 },
          uScanRadiusAlt: { value: 13.0 },
          uOriginZ: { value: scanOriginZ },
        };

        ringRadii.forEach((radius, rIdx) => {
          const segs = 128;
          const ringPts = new Float32Array(segs * 3);
          for (let s = 0; s < segs; s++) {
            const theta = (s / segs) * Math.PI * 2;
            const px = Math.cos(theta) * radius;
            const pz = scanOriginZ + Math.sin(theta) * radius;
            const py = sampleGuideFloorElevation(px, pz, terrainAmp * 0.42) + 0.06;
            ringPts[s * 3] = px;
            ringPts[s * 3 + 1] = py;
            ringPts[s * 3 + 2] = pz;
          }

          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.BufferAttribute(ringPts, 3));
          const mat = new THREE.ShaderMaterial({
            uniforms: {
              uScanRadius: sharedRingUniforms.uScanRadius,
              uScanRadiusAlt: sharedRingUniforms.uScanRadiusAlt,
              uOriginZ: sharedRingUniforms.uOriginZ,
              uBaseOpacity: { value: isHero ? (rIdx === 1 ? 0.15 : 0.09) : 0.08 },
              uBoostOpacity: { value: isHero ? 0.46 : 0.3 },
              uBaseColor: { value: new THREE.Color(rIdx === 2 ? 0x94a3b8 : 0xcbd5e1) },
              uScanColor: { value: new THREE.Color(0x38bdf8) },
            },
            vertexShader: GUIDE_VERTEX_SHADER,
            fragmentShader: GUIDE_FRAGMENT_SHADER,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          const loop = new THREE.LineLoop(geo, mat);
          lidarGroup.add(loop);
          guideGeometries.push(geo);
          guideMaterials.push(mat);
        });

        // Faint azimuth crosshair axes + graduated range ticks conforming to terrain ground level
        const azimuthCoords: number[] = [];
        const cardinalAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
        const diagonalAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];

        // Segmented cardinal radials so they conform smoothly over terrain undulation
        cardinalAngles.forEach((angle) => {
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          const radialSteps = 18;
          const rStart = 2.6;
          const rEnd = 22.4;
          for (let s = 0; s < radialSteps; s++) {
            const r0 = rStart + (s / radialSteps) * (rEnd - rStart);
            const r1 = rStart + ((s + 0.65) / radialSteps) * (rEnd - rStart);
            const x0 = cosA * r0;
            const z0 = scanOriginZ + sinA * r0;
            const y0 = sampleGuideFloorElevation(x0, z0, terrainAmp * 0.42) + 0.05;
            const x1 = cosA * r1;
            const z1 = scanOriginZ + sinA * r1;
            const y1 = sampleGuideFloorElevation(x1, z1, terrainAmp * 0.42) + 0.05;
            azimuthCoords.push(x0, y0, z0, x1, y1, z1);
          }
        });

        // Precision short tick marks on diagonals at each range ring radius
        diagonalAngles.forEach((angle) => {
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          ringRadii.forEach((r) => {
            const r0 = r - 0.55;
            const r1 = r + 0.55;
            const x0 = cosA * r0;
            const z0 = scanOriginZ + sinA * r0;
            const y0 = sampleGuideFloorElevation(x0, z0, terrainAmp * 0.42) + 0.07;
            const x1 = cosA * r1;
            const z1 = scanOriginZ + sinA * r1;
            const y1 = sampleGuideFloorElevation(x1, z1, terrainAmp * 0.42) + 0.07;
            azimuthCoords.push(x0, y0, z0, x1, y1, z1);
          });
        });

        const azimuthGeometry = new THREE.BufferGeometry();
        azimuthGeometry.setAttribute(
          "position",
          new THREE.BufferAttribute(new Float32Array(azimuthCoords), 3),
        );
        const azimuthMaterial = new THREE.ShaderMaterial({
          uniforms: {
            uScanRadius: sharedRingUniforms.uScanRadius,
            uScanRadiusAlt: sharedRingUniforms.uScanRadiusAlt,
            uOriginZ: sharedRingUniforms.uOriginZ,
            uBaseOpacity: { value: isHero ? 0.12 : 0.08 },
            uBoostOpacity: { value: isHero ? 0.38 : 0.24 },
            uBaseColor: { value: new THREE.Color(0x94a3b8) },
            uScanColor: { value: new THREE.Color(0x38bdf8) },
          },
          vertexShader: GUIDE_VERTEX_SHADER,
          fragmentShader: GUIDE_FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const azimuthLines = new THREE.LineSegments(azimuthGeometry, azimuthMaterial);
        lidarGroup.add(azimuthLines);
        guideGeometries.push(azimuthGeometry);
        guideMaterials.push(azimuthMaterial);

        scene.add(lidarGroup);

        // Optical LiDAR Scanner Emitter Focal Lens Pulse (Hero only)
        let emitterGeometry: InstanceType<typeof THREE.PlaneGeometry> | null = null;
        let emitterMaterial: InstanceType<typeof THREE.ShaderMaterial> | null = null;
        let emitterMesh: InstanceType<typeof THREE.Mesh> | null = null;

        if (isHero) {
          emitterGeometry = new THREE.PlaneGeometry(7.2, 7.2);
          emitterMaterial = new THREE.ShaderMaterial({
            uniforms: {
              uTime: { value: 0 },
              uZoom: { value: readTargetZoom() },
            },
            vertexShader: EMITTER_VERTEX_SHADER,
            fragmentShader: EMITTER_FRAGMENT_SHADER,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
          });
          emitterMesh = new THREE.Mesh(emitterGeometry, emitterMaterial);
          const originFloorY = sampleGuideFloorElevation(0, scanOriginZ, terrainAmp * 0.42) + 0.18;
          emitterMesh.position.set(0, originFloorY, scanOriginZ);
          emitterMesh.rotation.x = -Math.PI * 0.5;
          scene.add(emitterMesh);
        }

        // Pointer parallax state (fine pointers only)
        const pointerTarget = { x: 0, y: 0 };
        const pointerCurrent = { x: 0, y: 0 };
        const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

        const handlePointerMove = (e: PointerEvent) => {
          if (!interactiveRef.current || !hasFinePointer) return;
          pointerTarget.x = (e.clientX / window.innerWidth - 0.5) * 2;
          pointerTarget.y = (e.clientY / window.innerHeight - 0.5) * 2;
        };

        if (hasFinePointer) {
          window.addEventListener("pointermove", handlePointerMove, { passive: true });
        }

        // ResizeObserver keeps aspect ratio and pixel density exact
        const resizeObserver = new ResizeObserver((entries) => {
          for (const entry of entries) {
            const w = Math.max(1, Math.floor(entry.contentRect.width));
            const h = Math.max(1, Math.floor(entry.contentRect.height));
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            renderer.setPixelRatio(dpr);
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            particleMaterial.uniforms.uPixelRatio.value = dpr;
          }
        });
        resizeObserver.observe(container);

        // Handle WebGL context loss gracefully
        const handleContextLost = (event: Event) => {
          event.preventDefault();
          setWebglFailed(true);
          setWebglReady(false);
        };
        canvas.addEventListener("webglcontextlost", handleContextLost);

        let currentZoom = readTargetZoom();
        let elapsed = 0;
        let scanAccum = 8.2; // Start mid-sweep so first frame immediately shows a luminous cyan scan arc
        let driftAccum = 0;
        let lastTime = performance.now();

        const updateSceneState = (dt: number) => {
          elapsed += dt;

          // Smoothly track scroll-driven zoomProgress (direct MotionValue read avoids React re-renders)
          const targetZoom = readTargetZoom();
          currentZoom += (targetZoom - currentZoom) * Math.min(1, dt * 14.0);
          pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * Math.min(1, dt * 3.8);
          pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * Math.min(1, dt * 3.8);

          // High-contrast scroll choreography phases:
          // 0.00..0.14: Confident idle tension & rhythmic LiDAR scan
          // 0.14..0.62: Explosive Kinetic Plunge (6.5x speed surge, camY 6.4 -> 1.35, FOV 46 -> 78deg)
          // 0.62..1.00: Sudden Calm Spatial Lock (deceleration into overhead architectural scan)
          const flyRaw = clamp01((currentZoom - 0.14) / 0.48);
          const lockRaw = clamp01((currentZoom - 0.62) / 0.38);
          const flySmooth = smoothstep01(flyRaw);
          const lockSmooth = smoothstep01(lockRaw);
          const diveSurge = Math.pow(Math.sin(flyRaw * Math.PI), 1.35);

          // Continuous radial LiDAR laser sweep (0 -> 26 units), surging 3.5x during kinetic dive
          const sweepSpeed = isHero ? 5.6 * (1 + diveSurge * 2.5) * (1 - lockSmooth * 0.32) : 4.1;
          scanAccum = (scanAccum + dt * sweepSpeed) % 26.0;
          const scanAlt = (scanAccum + 13.0) % 26.0;

          // Exponential velocity surge during dive, snapping back to serene calm on Spatial Lock
          const baseDrift = isHero ? 0.52 * (1 - lockSmooth * 0.48) : 0.34;
          const driftSpeed = isHero ? baseDrift * (1 + diveSurge * 7.5) : baseDrift;
          driftAccum += dt * driftSpeed;
          const scrollFlyDistance = isHero ? flySmooth * 38.0 + lockSmooth * 5.0 : 0;
          const travelZ = driftAccum + scrollFlyDistance;

          particleMaterial.uniforms.uTime.value = elapsed;
          particleMaterial.uniforms.uZoom.value = currentZoom;
          particleMaterial.uniforms.uTravelZ.value = travelZ;
          particleMaterial.uniforms.uScanRadius.value = scanAccum;
          particleMaterial.uniforms.uScanRadiusAlt.value = scanAlt;

          sharedRingUniforms.uScanRadius.value = scanAccum;
          sharedRingUniforms.uScanRadiusAlt.value = scanAlt;

          if (isHero) {
            const parallaxAtten = 1 - flySmooth * 0.65;
            const px = interactiveRef.current ? pointerCurrent.x * 1.95 * parallaxAtten : 0;
            const py = interactiveRef.current ? -pointerCurrent.y * 0.85 * parallaxAtten : 0;

            // Idle (6.4, 17.8) -> Explosive Low Plunge (1.35, 4.8) -> Calm Spatial Lock (13.4, 8.4)
            const diveCamY = 6.4 * (1 - flySmooth) + 1.35 * flySmooth;
            const camY = diveCamY * (1 - lockSmooth) + 13.4 * lockSmooth + py;

            const diveCamZ = 17.8 * (1 - flySmooth) + 4.8 * flySmooth;
            const camZ = diveCamZ * (1 - lockSmooth) + 8.4 * lockSmooth;

            camera.position.set(px, camY, camZ);

            // Look-at plunges into glowing terrain corridor then locks cleanly overhead
            const lookY =
              (-0.72 * (1 - flySmooth) - 0.35 * flySmooth) * (1 - lockSmooth) - 0.9 * lockSmooth;
            const lookZ =
              (-5.5 * (1 - flySmooth) - 18.5 * flySmooth) * (1 - lockSmooth) - 3.5 * lockSmooth;
            camera.lookAt(px * 0.25, lookY, lookZ);

            // Dramatic FOV warp: 46deg idle -> 78deg plunge peak -> 46deg spatial lock
            const targetFov = 46 + diveSurge * 32 * (1 - lockSmooth * 0.88);
            if (Math.abs(camera.fov - targetFov) > 0.05) {
              camera.fov = targetFov;
              camera.updateProjectionMatrix();
            }

            // Expressive fine-pointer camera banking (±0.055 rad) + slight kinetic dive cant
            const pointerBank = interactiveRef.current
              ? -pointerCurrent.x * 0.055 * parallaxAtten
              : 0;
            const diveCant = diveSurge * 0.032 * (1 - lockSmooth);
            lidarGroup.rotation.z = pointerBank + diveCant;

            if (emitterMesh && emitterMaterial) {
              emitterMaterial.uniforms.uTime.value = elapsed;
              emitterMaterial.uniforms.uZoom.value = currentZoom;
              const divePeak = Math.exp(-Math.pow((currentZoom - 0.49) / 0.135, 2));
              const emitterScale = 1.05 + divePeak * 2.4 - lockSmooth * 0.35;
              emitterMesh.scale.setScalar(Math.max(0.55, emitterScale));
              // Upright billboard tilt during dive peak so aperture faces camera cleanly
              emitterMesh.rotation.x = -Math.PI * 0.5 * (1 - divePeak * 0.72);
              emitterMesh.rotation.z = elapsed * (0.22 + divePeak * 0.9);
            }
          } else {
            // Dimensional Ambient Mode: high-oblique LiDAR Topographic Horizon (Experience + FAQ)
            const px = interactiveRef.current ? pointerCurrent.x * 1.1 : 0;
            const py = interactiveRef.current ? -pointerCurrent.y * 0.6 : 0;
            camera.position.set(0.75 + px, 11.4 + py, 13.0);
            camera.lookAt(0, -0.75, -3.4);
            lidarGroup.rotation.z = -0.028 - (interactiveRef.current ? pointerCurrent.x * 0.02 : 0);
          }
        };

        const renderFrame = (now: number) => {
          if (cancelled || !isVisible || !isTabVisible) {
            rafId = 0;
            return;
          }
          rafId = window.requestAnimationFrame(renderFrame);

          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;

          updateSceneState(dt);
          renderer.render(scene, camera);
        };

        const startLoop = () => {
          if (cancelled || rafId || !isVisible || !isTabVisible) return;
          lastTime = performance.now();
          rafId = window.requestAnimationFrame(renderFrame);
        };

        const stopLoop = () => {
          if (rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
          }
        };

        const intersectionObserver = new IntersectionObserver(
          (entries) => {
            const visible = entries.some((e) => e.isIntersecting);
            isVisible = visible;
            if (visible) {
              startLoop();
            } else {
              stopLoop();
            }
          },
          { threshold: 0.01 },
        );
        intersectionObserver.observe(container);

        const handleVisibilityChange = () => {
          isTabVisible = !document.hidden;
          if (isTabVisible) {
            startLoop();
          } else {
            stopLoop();
          }
        };
        document.addEventListener("visibilitychange", handleVisibilityChange);

        // Compute initial camera pose & uniforms before rendering first frame so there is no pop
        updateSceneState(0.016);
        renderer.render(scene, camera);
        setWebglReady(true);
        startLoop();

        cleanupFn = () => {
          stopLoop();
          intersectionObserver.disconnect();
          resizeObserver.disconnect();
          document.removeEventListener("visibilitychange", handleVisibilityChange);
          if (hasFinePointer) {
            window.removeEventListener("pointermove", handlePointerMove);
          }
          canvas.removeEventListener("webglcontextlost", handleContextLost);

          particleGeometry.dispose();
          particleMaterial.dispose();
          guideGeometries.forEach((g) => g.dispose());
          guideMaterials.forEach((m) => m.dispose());
          emitterGeometry?.dispose();
          emitterMaterial?.dispose();
          renderer.dispose();

          if (canvas.parentNode === container) {
            container.removeChild(canvas);
          }
        };
      } catch {
        if (!cancelled) {
          setWebglFailed(true);
          setWebglReady(false);
        }
      }
    };

    init();

    return () => {
      cancelled = true;
      cleanupFn?.();
    };
  }, [prefersReducedMotion, variant]);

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
        className={cn(
          "absolute inset-0 transition-opacity duration-700",
          webglReady && !webglFailed && !prefersReducedMotion ? "opacity-0" : "opacity-100",
        )}
      >
        <StaticLidarFallback variant={variant} zoomProgress={zoomProgress} />
      </div>

      {/* Live WebGL LiDAR Point-Cloud Canvas Mount */}
      <div
        ref={containerRef}
        className={cn(
          "absolute inset-0 transition-opacity duration-700",
          webglReady && !webglFailed && !prefersReducedMotion ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
