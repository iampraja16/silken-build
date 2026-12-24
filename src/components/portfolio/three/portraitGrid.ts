import type { IntroLayout } from "../intro/introTypes";
import { eyeLineY } from "./pose";
import { CROP, samplePortrait, type PortraitMap } from "./portraitMap";

/** Landmarks of the source photo, in photo pixels. */
export const HAIR_Y = 168;
export const CHIN_Y = 518;
export const EYE_Y = 362;
/** Photo column that sits in the middle of the screen. */
const CENTRE_X = 460;
export const FADE_FROM_Y = 637;
export const SHOULDER_Y = 792;

export const PORTRAIT_PLACEMENT = {
  /**
   * Head = hair to chin, as a fraction of the viewport height. Its share of the width only binds in
   * windows much taller than wide, where a desktop screen still needs room for the logos beside it.
   */
  desktop: { head: 0.46, pitch: 4, maxDiameter: 3.4, maxHeadPerWidth: 0.66 },
  compact: { head: 0.36, pitch: 2.5, maxDiameter: 2.3, maxHeadPerWidth: 0.82 },
} as const;

export interface Placement {
  pitch: number;
  maxDiameter: number;
  /** Photo pixel -> canvas CSS pixel, and back. */
  toScreenX: (photoX: number) => number;
  toScreenY: (photoY: number) => number;
  toPhotoX: (screenX: number) => number;
  toPhotoY: (screenY: number) => number;
}

export interface GridPoint {
  x: number;
  y: number;
  tone: number;
  depth: number;
  fade: number;
}

/** Head size follows the viewport; the eyes sit on the eye line, where the dolly is aimed. */
export function placePortrait(layout: IntroLayout, width: number, height: number): Placement {
  const reference = Math.min(height, window.innerHeight);
  const look = PORTRAIT_PLACEMENT[layout];
  const headPx = Math.min(look.head * reference, look.maxHeadPerWidth * width);
  const scale = headPx / (CHIN_Y - HAIR_Y);
  const originX = width / 2 - CENTRE_X * scale;
  const originY = eyeLineY(layout, height) - EYE_Y * scale;
  return {
    pitch: look.pitch,
    maxDiameter: look.maxDiameter,
    toScreenX: (photoX) => originX + photoX * scale,
    toScreenY: (photoY) => originY + photoY * scale,
    toPhotoX: (screenX) => (screenX - originX) / scale,
    toPhotoY: (screenY) => (screenY - originY) / scale,
  };
}

function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/**
 * Regular screen grid, no jitter. The whole crop is built, also outside the canvas: the portrait
 * approaches from depth, where those points are on screen.
 */
export function buildGrid(map: PortraitMap, place: Placement): GridPoint[] {
  const { pitch } = place;
  const first = (from: number) => (Math.floor(from / pitch) + 0.5) * pitch;
  const right = place.toScreenX(CROP.x + CROP.width);
  const bottom = place.toScreenY(SHOULDER_Y);
  const points: GridPoint[] = [];
  for (let y = first(place.toScreenY(CROP.y)); y < bottom; y += pitch) {
    const photoY = place.toPhotoY(y);
    const fade = 1 - smoothstep(FADE_FROM_Y, SHOULDER_Y, photoY);
    for (let x = first(place.toScreenX(CROP.x)); x < right; x += pitch) {
      const [tone, depth, coverage] = samplePortrait(map, place.toPhotoX(x), photoY);
      if (coverage < 0.5 || (0.34 + 0.66 * tone) * fade < 0.02) continue;
      points.push({ x, y, tone, depth, fade });
    }
  }
  return points;
}
