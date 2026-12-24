/**
 * Brand colours, graded for the dark stage in OKLCH: black becomes the portrait's shadow slate,
 * white becomes the portrait's white, and every hue is pulled into one lightness band so that no
 * mark shouts over the face.
 */
export interface Ink {
  rgb: [number, number, number];
  /** Drives the dot diameter, like the portrait's tone. */
  tone: number;
  /** Lifted black. Some fine details are better dropped than lifted. */
  dark: boolean;
}

type Rgb = [number, number, number];

const DARK = { lightness: 0.4, chroma: 0.05, from: "#738CB3", to: "#99ADCC" } as const;
const NEUTRAL = { chroma: 0.03, from: "#9EB0CC", to: "#F4F5F8" } as const;
const BAND = { pivot: 0.7, slope: 0.55, min: 0.6, max: 0.86, chroma: 0.82, maxChroma: 0.15 };

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const fromHex = (hex: string): Rgb =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
const mixRgb = (a: string, b: string, t: number): Rgb => {
  const [from, to] = [fromHex(a), fromHex(b)];
  return [mix(from[0], to[0], t), mix(from[1], to[1], t), mix(from[2], to[2], t)];
};

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** sRGB 0..1 to [lightness, chroma, hue in radians]. */
export function toOklch(r: number, g: number, b: number): Rgb {
  const [lr, lg, lb] = [linear(r), linear(g), linear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const yellow = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [lightness, Math.hypot(a, yellow), Math.atan2(yellow, a)];
}

function fromOklch(lightness: number, chroma: number, hue: number): Rgb {
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => clamp(gamma(clamp(c)))) as Rgb;
}

export function gradeInk(r: number, g: number, b: number): Ink {
  const [lightness, chroma, hue] = toOklch(r, g, b);
  if (lightness < DARK.lightness && chroma < DARK.chroma) {
    const k = clamp(lightness / DARK.lightness);
    return { rgb: mixRgb(DARK.from, DARK.to, k), tone: 0.45 + 0.1 * k, dark: true };
  }
  if (chroma < NEUTRAL.chroma) {
    const t = clamp((lightness - 0.5) / 0.5);
    const k = t * t * (3 - 2 * t);
    return { rgb: mixRgb(NEUTRAL.from, NEUTRAL.to, k), tone: mix(0.6, 1, k), dark: false };
  }
  const banded = clamp(BAND.pivot + (lightness - BAND.pivot) * BAND.slope, BAND.min, BAND.max);
  const capped = Math.min(chroma * BAND.chroma, BAND.maxChroma);
  const tone = clamp((banded - 0.45) / 0.42, 0.45, 1);
  return { rgb: fromOklch(banded, capped, hue), tone, dark: false };
}
