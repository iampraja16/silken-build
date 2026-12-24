/** Rasterises DOM text lines and samples them on a regular screen grid. */

export const TEXT_SAMPLING = {
  /** Mean cell coverage, relative to the ink's own opacity, below this is left empty. */
  minCoverage: 0.43,
  supersample: 2,
} as const;

export interface TextPoint {
  /** Canvas CSS pixels. */
  x: number;
  y: number;
  /** Opacity of the ink (the text colour's alpha). */
  opacity: number;
  rgb: [number, number, number];
  line: number;
}

interface Glyph {
  char: string;
  rect: DOMRect;
  style: CSSStyleDeclaration;
}

const fontOf = (s: CSSStyleDeclaration) =>
  `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;

/** One entry per visible character, at the position the browser laid it out. */
function collectGlyphs(element: HTMLElement): Glyph[] {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const glyphs: Glyph[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? "";
    const style = getComputedStyle(node.parentElement ?? element);
    for (let i = 0; i < text.length; i++) {
      if (/\s/.test(text[i])) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getClientRects()[0];
      const char = style.textTransform === "uppercase" ? text[i].toUpperCase() : text[i];
      if (rect) glyphs.push({ char, rect, style });
    }
  }
  return glyphs;
}

function paintLine(glyphs: Glyph[], left: number, top: number, width: number, height: number) {
  const { supersample } = TEXT_SAMPLING;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * supersample);
  canvas.height = Math.ceil(height * supersample);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("2D context unavailable");
  context.scale(supersample, supersample);
  for (const { char, rect, style } of glyphs) {
    context.font = fontOf(style);
    context.fillStyle = style.color;
    const m = context.measureText(char);
    const leading = (rect.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    context.fillText(char, rect.left - left, rect.top + leading + m.fontBoundingBoxAscent - top);
  }
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** Mean coverage of one grid cell, with the colour of its most opaque pixel. */
function readCell(image: ImageData, x0: number, y0: number, size: number) {
  let sum = 0;
  let best = 0;
  let strongest = 0;
  for (let y = y0; y < y0 + size; y++) {
    for (let x = x0; x < x0 + size; x++) {
      if (x >= image.width || y >= image.height) continue;
      const at = (y * image.width + x) * 4;
      const alpha = image.data[at + 3];
      sum += alpha;
      if (alpha > strongest) [strongest, best] = [alpha, at];
    }
  }
  const rgb: [number, number, number] = [
    image.data[best] / 255,
    image.data[best + 1] / 255,
    image.data[best + 2] / 255,
  ];
  const coverage = strongest ? sum / (size * size * strongest) : 0;
  return { coverage, opacity: strongest / 255, rgb };
}

function sampleLine(glyphs: Glyph[], line: number, origin: DOMRect, pitch: number) {
  const { minCoverage, supersample } = TEXT_SAMPLING;
  // Room for italic overhang and descenders outside the character boxes
  const pad = parseFloat(glyphs[0].style.fontSize) * 0.3;
  const left = Math.min(...glyphs.map((g) => g.rect.left)) - pad;
  const top = Math.min(...glyphs.map((g) => g.rect.top)) - pad;
  const width = Math.max(...glyphs.map((g) => g.rect.right)) + pad - left;
  const height = Math.max(...glyphs.map((g) => g.rect.bottom)) + pad - top;
  const image = paintLine(glyphs, left, top, width, height);
  const size = Math.round(pitch * supersample);
  const points: TextPoint[] = [];
  for (let gy = 0; gy * pitch < height; gy++) {
    for (let gx = 0; gx * pitch < width; gx++) {
      const x0 = Math.round(gx * pitch * supersample);
      const y0 = Math.round(gy * pitch * supersample);
      const { coverage, opacity, rgb } = readCell(image, x0, y0, size);
      if (coverage < minCoverage) continue;
      const x = left + (gx + 0.5) * pitch - origin.left;
      const y = top + (gy + 0.5) * pitch - origin.top;
      points.push({ x, y, opacity, rgb, line });
    }
  }
  return points;
}

export async function sampleText(
  elements: HTMLElement[],
  origin: DOMRect,
  pitch: number,
): Promise<TextPoint[]> {
  const lines = elements.map(collectGlyphs);
  const fonts = new Set(lines.flat().map((g) => fontOf(g.style)));
  await Promise.all([...fonts].map((font) => document.fonts.load(font)));
  await document.fonts.ready;
  return lines.flatMap((glyphs, line) =>
    glyphs.length ? sampleLine(glyphs, line, origin, pitch) : [],
  );
}
