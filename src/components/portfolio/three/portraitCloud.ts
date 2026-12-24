import type * as ThreeModule from "three";
import type { IntroFrame, IntroLayout } from "../intro/introTypes";
import { drip } from "./dripNoise";
import { dollyAt, type Projector } from "./pose";
import {
  buildGrid,
  CHIN_Y,
  EYE_Y,
  HAIR_Y,
  placePortrait,
  type GridPoint,
  type Placement,
} from "./portraitGrid";
import type { PortraitMap } from "./portraitMap";
import { meltAdvance, PORTRAIT_MELT, releaseOrder } from "./portraitMelt";
import { PORTRAIT_FRAGMENT_SHADER, PORTRAIT_VERTEX_SHADER } from "./portraitShaders";
import { createSeededRandom } from "./terrainMath";
import type { Three } from "./terrainScene";

/** Every look value of the portrait at rest. The approach is DOLLY in pose.ts. */
export const PORTRAIT_LOOK = {
  planeDepth: 12,
  /** Pseudo depth in world units. Projection at rest does not depend on it. */
  relief: 0.8,
  /** Largest dot while he passes the lens, in css px. */
  dotCap: { desktop: 12, compact: 8 },
} as const;

type Shared = Record<string, ThreeModule.IUniform>;

interface BuildInput {
  grid: GridPoint[];
  place: Placement;
  projector: Projector;
  width: number;
}

function buildAttributes({ grid, place, projector, width }: BuildInput) {
  const position = new Float32Array(grid.length * 3);
  const look = new Float32Array(grid.length * 2);
  const melt = new Float32Array(grid.length * 2);
  const rand = createSeededRandom(518);
  const head = place.toScreenY(CHIN_Y) - place.toScreenY(HAIR_Y);
  const eyeY = place.toScreenY(EYE_Y);

  grid.forEach((point, i) => {
    const depth = PORTRAIT_LOOK.planeDepth - point.depth * PORTRAIT_LOOK.relief;
    projector.unproject(point.x, point.y, depth).toArray(position, i * 3);
    look.set([point.tone, point.fade], i * 2);
    const x = (point.x - width / 2) / head;
    const y = (point.y - eyeY) / head;
    const column = drip(Math.round(point.x / place.pitch));
    const fall =
      PORTRAIT_MELT.drop +
      PORTRAIT_MELT.dropColumn * column * column +
      PORTRAIT_MELT.dropRandom * rand();
    melt.set([releaseOrder(x, y, point.tone), fall], i * 2);
  });

  return [
    ["position", position, 3],
    ["aLook", look, 2],
    ["aMelt", melt, 2],
  ] as const;
}

function createMaterial(THREE: Three, shared: Shared) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uDolly: { value: 0 },
      uMelt: { value: 0 },
      uAdvance: { value: 0 },
      uMaxDiameter: { value: 3.4 },
      uDotCap: { value: 12 },
    },
    vertexShader: PORTRAIT_VERTEX_SHADER,
    fragmentShader: PORTRAIT_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
}

/** The LiDAR-style portrait: approaches out of the depth, later passes the lens and runs down. */
export function createPortraitCloud(THREE: Three, map: PortraitMap, shared: Shared) {
  const material = createMaterial(THREE, shared);
  const points = new THREE.Points(new THREE.BufferGeometry(), material);
  points.frustumCulled = false;
  points.renderOrder = 10;
  let count = 0;

  const rebuild = (layout: IntroLayout, width: number, height: number, projector: Projector) => {
    const place = placePortrait(layout, width, height);
    const grid = buildGrid(map, place);
    const geometry = new THREE.BufferGeometry();
    for (const [name, array, size] of buildAttributes({ grid, place, projector, width })) {
      geometry.setAttribute(name, new THREE.BufferAttribute(array, size));
    }
    points.geometry.dispose();
    points.geometry = geometry;
    material.uniforms.uMaxDiameter.value = place.maxDiameter;
    material.uniforms.uDotCap.value = PORTRAIT_LOOK.dotCap[layout];
    count = grid.length;
  };

  const update = (frame: IntroFrame) => {
    material.uniforms.uDolly.value = dollyAt(frame.arrive);
    material.uniforms.uMelt.value = frame.melt;
    material.uniforms.uAdvance.value = meltAdvance(frame.melt);
    points.visible = frame.arrive > 0 && frame.melt < 1;
  };

  const dispose = () => {
    points.geometry.dispose();
    material.dispose();
  };

  return { object: points, rebuild, update, dispose, count: () => count };
}
