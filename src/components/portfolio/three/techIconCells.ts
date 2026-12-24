import { gradeInk, type Ink } from "./techIconColor.ts";

/** A square RGBA raster of one logo, unpremultiplied. */
export interface Raster {
  data: Uint8ClampedArray;
  size: number;
}

export interface InkBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Cell extends Ink {
  /** Offset from the centre of the ink box, in screen px at rest. */
  dx: number;
  dy: number;
  /** Grid column, for noise that whole columns share. */
  column: number;
  /** 1 at the top row, 0 at the bottom. */
  top: number;
}

/** Alpha above which a pixel counts as ink when a mark is measured. */
const INK_ALPHA = 110;

/** The box of the artwork itself: view boxes carry uneven padding. */
export function inkBounds({ data, size }: Raster): InkBounds | null {
  let [left, top, right, bottom] = [size, size, -1, -1];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[(y * size + x) * 4 + 3] <= INK_ALPHA) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) return null;
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/** Alpha-weighted mean colour and coverage of the pixels in [x0, x1) x [y0, y1). */
function average({ data, size }: Raster, x0: number, x1: number, y0: number, y1: number) {
  let r = 0;
  let g = 0;
  let b = 0;
  let coverage = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * size + x) * 4;
      const alpha = data[i + 3] / 255;
      r += data[i] * alpha;
      g += data[i + 1] * alpha;
      b += data[i + 2] * alpha;
      coverage += alpha;
    }
  }
  const weight = coverage * 255 || 1;
  const count = (x1 - x0) * (y1 - y0);
  return { r: r / weight, g: g / weight, b: b / weight, alpha: coverage / count };
}

/** The halftone: a regular grid of `pitch` over the ink, at `width` x `height` screen px. */
export function sampleCells(
  raster: Raster,
  bounds: InkBounds,
  width: number,
  height: number,
  pitch: number,
): Cell[] {
  const columns = Math.max(1, Math.round(width / pitch));
  const rows = Math.max(1, Math.round(height / pitch));
  const edge = (start: number, extent: number, i: number, count: number) =>
    Math.floor(start + (i / count) * extent);
  const cells: Cell[] = [];
  for (let j = 0; j < rows; j++) {
    const y0 = edge(bounds.y, bounds.height, j, rows);
    const y1 = Math.max(y0 + 1, edge(bounds.y, bounds.height, j + 1, rows));
    for (let i = 0; i < columns; i++) {
      const x0 = edge(bounds.x, bounds.width, i, columns);
      const x1 = Math.max(x0 + 1, edge(bounds.x, bounds.width, i + 1, columns));
      const mean = average(raster, x0, x1, y0, y1);
      if (mean.alpha < 0.5) continue;
      cells.push({
        ...gradeInk(mean.r, mean.g, mean.b),
        dx: (i + 0.5 - columns / 2) * pitch,
        dy: (j + 0.5 - rows / 2) * pitch,
        column: i,
        top: 1 - (j + 0.5) / rows,
      });
    }
  }
  return cells;
}
