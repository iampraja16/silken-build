import type * as ThreeModule from "three";
import type { IntroFrame, IntroLayout } from "../intro/introTypes";
import { drip } from "./dripNoise";
import { PORTRAIT_LOOK } from "./portraitCloud";
import { CHIN_Y, EYE_Y, HAIR_Y, placePortrait, type Placement } from "./portraitGrid";
import type { PortraitMap } from "./portraitMap";
import { meltAdvance } from "./portraitMelt";
import { sampleCells, type Cell } from "./techIconCells";
import { placeIcon, type PlacedIcon, type Stage } from "./techIconLayout";
import type { TechArtwork } from "./techIconSampler";
import { ICON_FRAGMENT_SHADER, ICON_VERTEX_SHADER } from "./techIconShaders";
import { createSeededRandom, smoothstep01 } from "./terrainMath";
import type { Three } from "./terrainScene";

/** Finer than the face's grid, or marks under 60 px would be unreadable. */
export const ICON_LOOK = {
  pitch: { desktop: 3, compact: 2.1 },
  maxDiameter: { desktop: 14, compact: 9 },
} as const;

/** Only seen when the logos finish loading after the visitor has already scrolled to them. */
const LATE_FADE_MS = 400;

/** Lifted black turns the small lettering of these marks into debris. */
const DROP_DARK_INK = new Set(["scikit-learn"]);

type Shared = Record<string, ThreeModule.IUniform>;

const ATTRIBUTES = {
  position: 3,
  aPlace: 4,
  aFall: 4,
  aStart: 2,
  aShape: 3,
  aScatter: 2,
  aInk: 4,
} as const;

type Buffers = Record<keyof typeof ATTRIBUTES, number[]>;

interface Mark {
  artwork: TechArtwork;
  placed: PlacedIcon;
  cells: Cell[];
}

function toStage(layout: IntroLayout, width: number, height: number, place: Placement): Stage {
  return {
    layout,
    width,
    height: Math.min(height, window.innerHeight),
    head: place.toScreenY(CHIN_Y) - place.toScreenY(HAIR_Y),
    eyeY: place.toScreenY(EYE_Y),
  };
}

function toMark(artwork: TechArtwork, stage: Stage): Mark {
  const { icon, raster, bounds } = artwork;
  const placed = placeIcon(icon, stage, bounds.width / bounds.height);
  const cells = sampleCells(
    raster,
    bounds,
    placed.width,
    placed.height,
    ICON_LOOK.pitch[stage.layout],
  );
  const kept = DROP_DARK_INK.has(icon.name) ? cells.filter((cell) => !cell.dark) : cells;
  return { artwork, placed, cells: kept };
}

function pushMark(buffers: Buffers, { artwork, placed, cells }: Mark, rand: () => number) {
  const { icon } = artwork;
  const alongX = placed.x - placed.fromX;
  const alongY = placed.y - placed.fromY;
  const length = Math.hypot(alongX, alongY) || 1;
  for (const cell of cells) {
    // 0 at the leading edge of the slide, 1 at the trailing one
    const ahead = (cell.dx * alongX + cell.dy * alongY) / length / placed.size;
    const trail = Math.min(1, Math.max(0, 0.5 - ahead));
    buffers.position.push(cell.dx, cell.dy, 0);
    buffers.aPlace.push(placed.x, placed.y, placed.fromX, placed.fromY);
    buffers.aFall.push(placed.exitX, placed.exitY, placed.depth, placed.size);
    buffers.aStart.push(icon.emergeStart, icon.rainStart);
    buffers.aShape.push(trail, cell.top, drip(cell.column * 1.4 + icon.rainOrder * 40));
    buffers.aScatter.push(rand(), rand());
    buffers.aInk.push(...cell.rgb, cell.tone);
  }
}

function buildGeometry(THREE: Three, artwork: TechArtwork[], stage: Stage) {
  const buffers = Object.fromEntries(
    Object.keys(ATTRIBUTES).map((name) => [name, [] as number[]]),
  ) as Buffers;
  const rand = createSeededRandom(2304);
  // Latest rain first: the logo that falls first is drawn last, on top
  [...artwork]
    .sort((a, b) => b.icon.rainStart - a.icon.rainStart)
    .forEach((entry) => pushMark(buffers, toMark(entry, stage), rand));

  const geometry = new THREE.BufferGeometry();
  for (const [name, size] of Object.entries(ATTRIBUTES)) {
    const array = new Float32Array(buffers[name as keyof Buffers]);
    geometry.setAttribute(name, new THREE.BufferAttribute(array, size));
  }
  return geometry;
}

/** The portrait map as raw data: no colour management, no mipmaps. */
function createMaskTexture(THREE: Three, { data, width, height }: PortraitMap) {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.length);
  const texture = new THREE.DataTexture(bytes, width, height);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function createMaterial(THREE: Three, shared: Shared, mask: ThreeModule.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uMask: { value: mask },
      uPlane: { value: PORTRAIT_LOOK.planeDepth },
      uEmerge: { value: 0 },
      uMelt: { value: 0 },
      uRain: { value: 0 },
      uAdvance: { value: 0 },
      uPresence: { value: 0 },
      uEye: { value: new THREE.Vector2() },
      uPhoto: { value: new THREE.Vector3() },
      uPitch: { value: 3 },
      uDotCap: { value: 14 },
    },
    vertexShader: ICON_VERTEX_SHADER,
    fragmentShader: ICON_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
}

/** The tool logos: out from behind the portrait, then falling towards the lens. */
export function createTechIconCloud(THREE: Three, map: PortraitMap, shared: Shared) {
  const mask = createMaskTexture(THREE, map);
  const material = createMaterial(THREE, shared, mask);
  const points = new THREE.Points(new THREE.BufferGeometry(), material);
  points.frustumCulled = false;
  // Under the portrait and the text
  points.renderOrder = 9;
  let count = 0;
  let artwork: TechArtwork[] = [];
  let artworkAt = 0;

  /** Shows from the next rebuild on. The material exists before, so it compiles with the story. */
  const setArtwork = (loaded: TechArtwork[]) => {
    artwork = loaded;
    artworkAt = performance.now();
  };

  const rebuild = (layout: IntroLayout, width: number, height: number) => {
    const place = placePortrait(layout, width, height);
    const stage = toStage(layout, width, height, place);
    const geometry = buildGeometry(THREE, artwork, stage);
    points.geometry.dispose();
    points.geometry = geometry;
    count = geometry.getAttribute("position").count;
    const { uEye, uPhoto, uPitch, uDotCap } = material.uniforms;
    uEye.value.set(width / 2, stage.eyeY);
    uPhoto.value.set(
      place.toScreenX(0),
      place.toScreenY(0),
      place.toScreenX(1) - place.toScreenX(0),
    );
    uPitch.value = ICON_LOOK.pitch[layout];
    uDotCap.value = ICON_LOOK.maxDiameter[layout];
  };

  const update = (frame: IntroFrame) => {
    // A scroll that outran the sentence can move these channels before he has arrived
    const arrived = smoothstep01((frame.arrive - 0.9) / 0.1);
    const presence = arrived * Math.min(1, (performance.now() - artworkAt) / LATE_FADE_MS);
    const { uniforms } = material;
    uniforms.uEmerge.value = frame.emerge;
    uniforms.uMelt.value = frame.melt;
    uniforms.uRain.value = frame.rain;
    uniforms.uAdvance.value = meltAdvance(frame.melt);
    uniforms.uPresence.value = presence;
    points.visible = count > 0 && presence > 0 && frame.emerge > 0 && frame.rain < 1;
  };

  const dispose = () => {
    points.geometry.dispose();
    material.dispose();
    mask.dispose();
  };

  return { object: points, setArtwork, rebuild, update, dispose, count: () => count };
}
