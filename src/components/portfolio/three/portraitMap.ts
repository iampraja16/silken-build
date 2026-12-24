import scanUrl from "@/assets/praja-scan.png";

/** R = graded tone, G = pseudo depth, B = coverage. A crop of the 896x1200 source photo. */
export interface PortraitMap {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export const CROP = { x: 110, y: 140, width: 680, height: 660 } as const;

async function decode(): Promise<PortraitMap> {
  const response = await fetch(scanUrl);
  if (!response.ok) throw new Error(`Portrait map failed to load (${response.status})`);
  // The channels are data, not colour: no premultiply and no colour management
  const bitmap = await createImageBitmap(await response.blob(), {
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
  const { width, height } = bitmap;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("2D context unavailable");
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  return { data: context.getImageData(0, 0, width, height).data, width, height };
}

let cached: Promise<PortraitMap> | null = null;

export function loadPortraitMap(): Promise<PortraitMap> {
  cached ??= decode().catch((error: unknown) => {
    cached = null;
    throw error;
  });
  return cached;
}

/** Bilinear sample at a photo coordinate, as [tone, depth, coverage] in 0..1. */
export function samplePortrait(
  map: PortraitMap,
  photoX: number,
  photoY: number,
): [number, number, number] {
  const u = Math.min(
    map.width - 1,
    Math.max(0, ((photoX - CROP.x) / CROP.width) * map.width - 0.5),
  );
  const v = Math.min(
    map.height - 1,
    Math.max(0, ((photoY - CROP.y) / CROP.height) * map.height - 0.5),
  );
  const x0 = Math.floor(u);
  const y0 = Math.floor(v);
  const x1 = Math.min(map.width - 1, x0 + 1);
  const y1 = Math.min(map.height - 1, y0 + 1);
  const fx = u - x0;
  const fy = v - y0;
  const at = (x: number, y: number, c: number) => map.data[(y * map.width + x) * 4 + c];
  const channel = (c: number) =>
    ((at(x0, y0, c) * (1 - fx) + at(x1, y0, c) * fx) * (1 - fy) +
      (at(x0, y1, c) * (1 - fx) + at(x1, y1, c) * fx) * fy) /
    255;
  return [channel(0), channel(1), channel(2)];
}
