import { useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

export interface CapabilityRotorProps {
  variant: "iot" | "ai" | "stamp";
  className?: string;
  size?: number;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface QuadFace {
  pts: [Vec3, Vec3, Vec3, Vec3];
  isEdge: boolean;
  bladeIndex: number;
  radialFraction: number;
}

interface RotorPalette {
  baseDark: [number, number, number];
  baseMid: [number, number, number];
  specLight: [number, number, number];
  rimAccent: [number, number, number];
  rimStrength: number;
  hubRing: string;
  hubCore: string;
  strokeAlpha: number;
  grooveColor: string;
  bladeCount: number;
  bladeTwist: number;
  bladeSweep: number;
  tiltX: number;
  tiltY: number;
  speed: number;
}

const PALETTES: Record<CapabilityRotorProps["variant"], RotorPalette> = {
  iot: {
    // Brushed titanium 8-blade industrial hardware turbine with amber rim highlight
    baseDark: [26, 30, 38],
    baseMid: [118, 128, 144],
    specLight: [242, 246, 252],
    rimAccent: [245, 158, 11], // Industrial Amber #f59e0b
    rimStrength: 0.72,
    hubRing: "rgba(245, 158, 11, 0.55)",
    hubCore: "#0c0f15",
    strokeAlpha: 0.24,
    grooveColor: "rgba(255, 255, 255, 0.12)",
    bladeCount: 8,
    bladeTwist: 0.56,
    bladeSweep: 0.68,
    tiltX: 0.34,
    tiltY: -0.22,
    speed: 0.55,
  },
  ai: {
    // Faceted crystalline silver-white 9-blade neural-core rotor with cyan rim highlight
    baseDark: [48, 56, 72],
    baseMid: [196, 208, 224],
    specLight: [255, 255, 255],
    rimAccent: [56, 189, 248], // Signal Cyan #38bdf8
    rimStrength: 0.82,
    hubRing: "rgba(56, 189, 248, 0.65)",
    hubCore: "#0d111a",
    strokeAlpha: 0.3,
    grooveColor: "rgba(186, 230, 253, 0.16)",
    bladeCount: 9,
    bladeTwist: 0.68,
    bladeSweep: 0.78,
    tiltX: 0.28,
    tiltY: 0.24,
    speed: -0.62,
  },
  stamp: {
    // Crisp architectural silver/graphite seal rotor for light alabaster background
    baseDark: [68, 74, 84],
    baseMid: [188, 194, 204],
    specLight: [252, 253, 255],
    rimAccent: [110, 122, 138],
    rimStrength: 0.32,
    hubRing: "rgba(24, 28, 36, 0.24)",
    hubCore: "#fafafb",
    strokeAlpha: 0.22,
    grooveColor: "rgba(25, 30, 40, 0.1)",
    bladeCount: 9,
    bladeTwist: 0.58,
    bladeSweep: 0.74,
    tiltX: 0.22,
    tiltY: -0.15,
    speed: 0.42,
  },
};

function buildRotorGeometry(palette: RotorPalette): QuadFace[] {
  const faces: QuadFace[] = [];
  const { bladeCount, bladeTwist, bladeSweep } = palette;
  const rInner = 0.29;
  const rOuter = 0.96;
  const radialSteps = 6;

  for (let b = 0; b < bladeCount; b++) {
    const baseTheta = (b / bladeCount) * Math.PI * 2;
    const halfWidthBase = (Math.PI / bladeCount) * 0.78;
    const bladeThick = 0.055;

    for (let s = 0; s < radialSteps; s++) {
      const t0 = s / radialSteps;
      const t1 = (s + 1) / radialSteps;
      const r0 = rInner + (rOuter - rInner) * t0;
      const r1 = rInner + (rOuter - rInner) * t1;

      const sweep0 = Math.pow(t0, 1.35) * bladeSweep;
      const sweep1 = Math.pow(t1, 1.35) * bladeSweep;

      const w0 = halfWidthBase * (0.68 + 0.52 * Math.sin(t0 * Math.PI * 0.78));
      const w1 = halfWidthBase * (0.68 + 0.52 * Math.sin(t1 * Math.PI * 0.78));

      // Helical pitch twist varies along radius for authentic sculpted 3D turbine blades
      const pitch0 = bladeTwist * (0.55 + 0.65 * t0);
      const pitch1 = bladeTwist * (0.55 + 0.65 * t1);

      const lead0 = baseTheta + sweep0 - w0;
      const trail0 = baseTheta + sweep0 + w0;
      const lead1 = baseTheta + sweep1 - w1;
      const trail1 = baseTheta + sweep1 + w1;

      const zLead0 = Math.sin(pitch0) * (r0 * 0.24) + bladeThick * 0.5;
      const zTrail0 = -Math.sin(pitch0) * (r0 * 0.24) + bladeThick * 0.5;
      const zLead1 = Math.sin(pitch1) * (r1 * 0.24) + bladeThick * 0.5;
      const zTrail1 = -Math.sin(pitch1) * (r1 * 0.24) + bladeThick * 0.5;

      const p00: Vec3 = { x: Math.cos(lead0) * r0, y: Math.sin(lead0) * r0, z: zLead0 };
      const p01: Vec3 = { x: Math.cos(trail0) * r0, y: Math.sin(trail0) * r0, z: zTrail0 };
      const p11: Vec3 = { x: Math.cos(trail1) * r1, y: Math.sin(trail1) * r1, z: zTrail1 };
      const p10: Vec3 = { x: Math.cos(lead1) * r1, y: Math.sin(lead1) * r1, z: zLead1 };

      // Top sculptural blade facet
      faces.push({
        pts: [p00, p01, p11, p10],
        isEdge: false,
        bladeIndex: b,
        radialFraction: (t0 + t1) * 0.5,
      });

      // Leading metallic thickness bevel edge (catches strong rim accent!)
      const p00b: Vec3 = { x: p00.x, y: p00.y, z: p00.z - bladeThick };
      const p10b: Vec3 = { x: p10.x, y: p10.y, z: p10.z - bladeThick };
      faces.push({
        pts: [p00, p10, p10b, p00b],
        isEdge: true,
        bladeIndex: b,
        radialFraction: (t0 + t1) * 0.5,
      });
    }
  }

  return faces;
}

function rotatePoint(v: Vec3, spinAngle: number, tiltX: number, tiltY: number): Vec3 {
  // Spin around local Z axis
  const cs = Math.cos(spinAngle);
  const sn = Math.sin(spinAngle);
  const rx = v.x * cs - v.y * sn;
  const ry = v.x * sn + v.y * cs;
  const rz = v.z;

  // Tilt around X axis
  const cx = Math.cos(tiltX);
  const sx = Math.sin(tiltX);
  const y1 = ry * cx - rz * sx;
  const z1 = ry * sx + rz * cx;

  // Tilt around Y axis
  const cy = Math.cos(tiltY);
  const sy = Math.sin(tiltY);
  const x2 = rx * cy + z1 * sy;
  const z2 = -rx * sy + z1 * cy;

  return { x: x2, y: y1, z: z2 };
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function renderRotorFrame(
  ctx: CanvasRenderingContext2D,
  size: number,
  palette: RotorPalette,
  faces: QuadFace[],
  angle: number,
) {
  ctx.clearRect(0, 0, size, size);

  const half = size * 0.5;
  const scale = size * 0.45;
  const cameraDist = 3.8;

  const keyLight = normalize({ x: -0.58, y: -0.64, z: 0.72 });
  const rimLight = normalize({ x: 0.78, y: 0.46, z: 0.25 });
  const viewDir = { x: 0, y: 0, z: 1 };
  const halfVec = normalize({
    x: keyLight.x + viewDir.x,
    y: keyLight.y + viewDir.y,
    z: keyLight.z + viewDir.z,
  });

  // Project and depth-sort all 3D blade quads
  const projected = faces.map((face) => {
    const transformed = face.pts.map((pt) => rotatePoint(pt, angle, palette.tiltX, palette.tiltY));

    const e1 = {
      x: transformed[1].x - transformed[0].x,
      y: transformed[1].y - transformed[0].y,
      z: transformed[1].z - transformed[0].z,
    };
    const e2 = {
      x: transformed[3].x - transformed[0].x,
      y: transformed[3].y - transformed[0].y,
      z: transformed[3].z - transformed[0].z,
    };
    let normal = normalize({
      x: e1.y * e2.z - e1.z * e2.y,
      y: e1.z * e2.x - e1.x * e2.z,
      z: e1.x * e2.y - e1.y * e2.x,
    });

    // Ensure double-sided lighting feels continuous
    if (normal.z < 0) {
      normal = { x: -normal.x, y: -normal.y, z: -normal.z };
    }

    const avgZ = (transformed[0].z + transformed[1].z + transformed[2].z + transformed[3].z) * 0.25;

    const screenPts = transformed.map((p) => {
      const persp = cameraDist / (cameraDist - p.z);
      return {
        x: half + p.x * scale * persp,
        y: half + p.y * scale * persp,
      };
    });

    return { face, normal, avgZ, screenPts };
  });

  projected.sort((a, b) => a.avgZ - b.avgZ);

  // Subtle ambient rim glow behind dark-surface rotors
  if (palette.rimStrength > 0.5) {
    const [rr, rg, rb] = palette.rimAccent;
    const glow = ctx.createRadialGradient(half, half, size * 0.1, half, half, size * 0.5);
    glow.addColorStop(0, `rgba(${rr}, ${rg}, ${rb}, 0.14)`);
    glow.addColorStop(0.55, `rgba(${rr}, ${rg}, ${rb}, 0.05)`);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
  }

  for (const item of projected) {
    const { face, normal, screenPts } = item;
    const ndl = Math.max(0, normal.x * keyLight.x + normal.y * keyLight.y + normal.z * keyLight.z);
    const ndh = Math.max(0, normal.x * halfVec.x + normal.y * halfVec.y + normal.z * halfVec.z);
    const spec = Math.pow(ndh, face.isEdge ? 14 : 26);

    const ndr = Math.max(0, normal.x * rimLight.x + normal.y * rimLight.y + normal.z * rimLight.z);
    const fresnel = Math.pow(1 - Math.max(0, normal.z), 2.0);
    const rim = (ndr * 0.6 + fresnel * 0.7) * palette.rimStrength * (face.isEdge ? 1.35 : 0.72);

    // Subtle machined radial metallic banding
    const radialBand = 0.92 + 0.08 * Math.sin(face.radialFraction * Math.PI * 5);
    const shade = Math.min(1, (0.2 + ndl * 0.8) * radialBand);

    const r = Math.min(
      255,
      Math.round(
        palette.baseDark[0] +
          (palette.baseMid[0] - palette.baseDark[0]) * shade +
          palette.specLight[0] * spec * 0.75 +
          palette.rimAccent[0] * rim * (0.45 + face.radialFraction * 0.55),
      ),
    );
    const g = Math.min(
      255,
      Math.round(
        palette.baseDark[1] +
          (palette.baseMid[1] - palette.baseDark[1]) * shade +
          palette.specLight[1] * spec * 0.75 +
          palette.rimAccent[1] * rim * (0.45 + face.radialFraction * 0.55),
      ),
    );
    const b = Math.min(
      255,
      Math.round(
        palette.baseDark[2] +
          (palette.baseMid[2] - palette.baseDark[2]) * shade +
          palette.specLight[2] * spec * 0.75 +
          palette.rimAccent[2] * rim * (0.45 + face.radialFraction * 0.55),
      ),
    );

    ctx.beginPath();
    ctx.moveTo(screenPts[0].x, screenPts[0].y);
    ctx.lineTo(screenPts[1].x, screenPts[1].y);
    ctx.lineTo(screenPts[2].x, screenPts[2].y);
    ctx.lineTo(screenPts[3].x, screenPts[3].y);
    ctx.closePath();

    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fill();

    // Crisp hairline edge highlight on outer and leading bevels
    ctx.strokeStyle = face.isEdge
      ? `rgba(${palette.rimAccent[0]}, ${palette.rimAccent[1]}, ${palette.rimAccent[2]}, ${Math.min(0.85, 0.25 + rim * 0.65)})`
      : `rgba(255, 255, 255, ${palette.strokeAlpha * (0.3 + spec * 0.7)})`;
    ctx.lineWidth = face.isEdge ? 0.85 : 0.45;
    ctx.stroke();

    // Machined brushed-titanium micro-groove on IoT rotor blades
    if (!face.isEdge && palette.bladeCount === 8 && face.radialFraction > 0.25) {
      ctx.beginPath();
      ctx.moveTo((screenPts[0].x + screenPts[1].x) * 0.5, (screenPts[0].y + screenPts[1].y) * 0.5);
      ctx.lineTo((screenPts[3].x + screenPts[2].x) * 0.5, (screenPts[3].y + screenPts[2].y) * 0.5);
      ctx.strokeStyle = palette.grooveColor;
      ctx.lineWidth = 0.55;
      ctx.stroke();
    }
  }

  // Sculpted precision center hub cavity + telemetry ring
  const hubRadius = size * 0.135;
  ctx.save();
  ctx.translate(half, half);

  // Outer machined hub ring
  ctx.beginPath();
  ctx.arc(0, 0, hubRadius * 1.18, 0, Math.PI * 2);
  ctx.fillStyle = palette.hubCore;
  ctx.fill();
  ctx.lineWidth = Math.max(1.2, size * 0.012);
  ctx.strokeStyle = palette.hubRing;
  ctx.stroke();

  // Inner subtle technical reticle ticks rotating slowly with the hub
  ctx.rotate(angle);
  const ticks = palette.bladeCount;
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * hubRadius * 0.68, Math.sin(a) * hubRadius * 0.68);
    ctx.lineTo(Math.cos(a) * hubRadius * 0.96, Math.sin(a) * hubRadius * 0.96);
    ctx.strokeStyle = palette.hubRing;
    ctx.lineWidth = Math.max(0.8, size * 0.008);
    ctx.stroke();
  }
  ctx.restore();
}

/** Deterministic SSR SVG fallback rendered identically in size until canvas paints */
function StaticRotorSvg({
  variant,
  size,
}: {
  variant: CapabilityRotorProps["variant"];
  size: number;
}) {
  const uid = useId().replace(/:/g, "");
  const count = variant === "iot" ? 8 : 9;
  const accent = variant === "iot" ? "#f59e0b" : variant === "ai" ? "#38bdf8" : "#64748b";
  const bladeStart = variant === "stamp" ? "#e5e7eb" : variant === "ai" ? "#f1f5f9" : "#94a3b8";
  const bladeEnd = variant === "stamp" ? "#6b7280" : variant === "ai" ? "#475569" : "#1e293b";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-blade`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={bladeStart} />
          <stop offset="68%" stopColor={bladeEnd} />
          <stop offset="100%" stopColor={accent} stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <g transform="translate(60 60)">
        {Array.from({ length: count }).map((_, i) => (
          <path
            key={i}
            d="M 8 -14 C 24 -22, 42 -20, 50 -2 C 42 12, 26 8, 12 -4 Z"
            fill={`url(#${uid}-blade)`}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="0.7"
            transform={`rotate(${(i * 360) / count})`}
          />
        ))}
        <circle
          cx="0"
          cy="0"
          r="15"
          fill={variant === "stamp" ? "#fafafb" : "#0b0e14"}
          stroke={accent}
          strokeOpacity="0.55"
          strokeWidth="1.4"
        />
      </g>
    </svg>
  );
}

export function CapabilityRotor({ variant, className, size = 140 }: CapabilityRotorProps) {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredRef = useRef(false);
  const [canvasReady, setCanvasReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = PALETTES[variant];
    const faces = buildRotorGeometry(palette);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Always draw crisp initial 3D frame immediately
    let angle = variant === "iot" ? 0.35 : variant === "ai" ? 0.85 : 0.2;
    renderRotorFrame(ctx, size, palette, faces, angle);
    setCanvasReady(true);

    if (prefersReducedMotion) {
      return;
    }

    let rafId = 0;
    let isVisible = true;
    let isTabVisible = !document.hidden;
    let lastTime = performance.now();
    let speedMultiplier = 1;

    const tick = (now: number) => {
      if (!isVisible || !isTabVisible) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(tick);

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const targetMult = hoveredRef.current ? 2.25 : 1.0;
      speedMultiplier += (targetMult - speedMultiplier) * Math.min(1, dt * 6);
      angle += palette.speed * speedMultiplier * dt;

      renderRotorFrame(ctx, size, palette, faces, angle);
    };

    const start = () => {
      if (rafId || !isVisible || !isTabVisible) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((e) => e.isIntersecting);
        if (isVisible) start();
        else stop();
      },
      { threshold: 0.01 },
    );
    observer.observe(canvas);

    const onVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) start();
      else stop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    start();

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [variant, size, prefersReducedMotion]);

  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center select-none",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") hoveredRef.current = true;
      }}
      onPointerLeave={() => {
        hoveredRef.current = false;
      }}
    >
      {!canvasReady && (
        <div className="absolute inset-0">
          <StaticRotorSvg variant={variant} size={size} />
        </div>
      )}
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className={cn(
          "block transition-opacity duration-300",
          canvasReady ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
