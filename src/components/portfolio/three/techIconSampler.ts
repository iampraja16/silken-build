import { ROW_ONE, ROW_TWO } from "../LogoMarquee";
import { inkBounds, type InkBounds, type Raster } from "./techIconCells";
import { TECH_ICONS, type TechIcon } from "./techIconData";

/** Several cells per halftone dot at the largest mark. */
const RASTER_SIZE = 256;
/** A stalled download costs its own logo, never the others. */
const FETCH_TIMEOUT_MS = 6000;

export interface TechArtwork {
  icon: TechIcon;
  raster: Raster;
  bounds: InkBounds;
}

/**
 * Several files only have a view box, or size themselves in `em`. An image of those has no
 * intrinsic size, so the root gets an explicit square one; the view box keeps the proportions.
 */
function sizedSvg(source: string): string {
  const svg = new DOMParser().parseFromString(source, "image/svg+xml").documentElement;
  if (svg.localName !== "svg") throw new Error("Not an SVG document");
  if (!svg.hasAttribute("viewBox")) {
    const width = parseFloat(svg.getAttribute("width") ?? "");
    const height = parseFloat(svg.getAttribute("height") ?? "");
    if (width > 0 && height > 0) svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  }
  svg.setAttribute("width", String(RASTER_SIZE));
  svg.setAttribute("height", String(RASTER_SIZE));
  return new XMLSerializer().serializeToString(svg);
}

async function rasterise(url: string): Promise<Raster> {
  // Fetching works for files and for the data URIs Vite inlines
  const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Logo failed to load (${response.status})`);
  const blob = new Blob([sizedSvg(await response.text())], { type: "image/svg+xml" });
  const objectUrl = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = RASTER_SIZE;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("2D context unavailable");
    context.drawImage(image, 0, 0, RASTER_SIZE, RASTER_SIZE);
    const { data } = context.getImageData(0, 0, RASTER_SIZE, RASTER_SIZE);
    return { data, size: RASTER_SIZE };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const cache = new Map<string, Promise<Raster>>();
const reported = new Set<string>();

function loadRaster(url: string): Promise<Raster> {
  let pending = cache.get(url);
  if (!pending) {
    pending = rasterise(url).catch((error: unknown) => {
      cache.delete(url);
      throw error;
    });
    cache.set(url, pending);
  }
  return pending;
}

async function loadArtwork(icon: TechIcon, url: string | undefined): Promise<TechArtwork | null> {
  try {
    if (!url) throw new Error("No artwork in the tech list");
    const raster = await loadRaster(url);
    const bounds = inkBounds(raster);
    if (!bounds) throw new Error("Logo rasterised empty");
    return { icon, raster, bounds };
  } catch (error) {
    if (!reported.has(icon.name)) console.error(`Tech logo skipped: ${icon.name}`, error);
    reported.add(icon.name);
    return null;
  }
}

/** Every logo that could be drawn. Never rejects: the story runs without a broken one. */
export async function loadTechArtwork(): Promise<TechArtwork[]> {
  const urls = new Map([...ROW_ONE, ...ROW_TWO].map((item) => [item.name, item.logo]));
  const loaded = await Promise.all(
    TECH_ICONS.map((icon) => loadArtwork(icon, urls.get(icon.name))),
  );
  return loaded.filter((artwork): artwork is TechArtwork => artwork !== null);
}
