import type * as ThreeModule from "three";
import type { IntroFrame, IntroLayout, IntroTextTargets } from "../intro/introTypes";
import { dollyAt, type Projector } from "./pose";
import { createSeededRandom } from "./terrainMath";
import type { Three } from "./terrainScene";
import { pairText, type TextPair } from "./textPairing";
import { sampleText, type TextPoint } from "./textPoints";
import { TEXT_FRAGMENT_SHADER, TEXT_VERTEX_SHADER } from "./textShaders";

/** Every look value of the two texts. */
export const TEXT_LOOK = {
  pitch: { desktop: 2.6, compact: 1.5 },
  discPerPitch: 1.1,
  maxDiameter: { desktop: 14, compact: 9 },
  greetingDepth: 12,
  /**
   * One depth per sentence line. Line 1 leaves upward; line 3 is nearer than line 2, so it clears
   * downward before line 2 can grow over it, and line 2 passes last.
   */
  lineDepths: [10, 15, 12],
  depthJitter: 0.1,
  /** Writing wipe, as fractions of `form`. */
  releaseSpan: 0.54,
  flight: 0.3,
  flightPerLine: 0.08,
  lift: 0.06,
  /** Size and alpha lost in mid-flight. */
  dip: 0.35,
  vanishDepth: 0.9,
  fadeDepth: 3,
} as const;

type Shared = Record<string, ThreeModule.IUniform>;

export interface StorySampled {
  greeting: TextPoint[];
  sentence: TextPoint[];
}

export async function sampleStoryText(
  targets: IntroTextTargets,
  origin: DOMRect,
  layout: IntroLayout,
): Promise<StorySampled> {
  const pitch = TEXT_LOOK.pitch[layout];
  const [greeting, sentence] = await Promise.all([
    sampleText(targets.greeting, origin, pitch),
    sampleText(targets.sentence, origin, pitch),
  ]);
  if (!greeting.length || !sentence.length) throw new Error("Story text produced no points");
  return { greeting, sentence };
}

function buildGeometry(THREE: Three, pairs: TextPair[], projector: Projector) {
  const make = (size: number) => new Float32Array(pairs.length * size);
  const [position, sentence, write] = [make(3), make(3), make(3)];
  const [fromInk, toInk] = [make(4), make(4)];
  const { lineDepths, greetingDepth, depthJitter } = TEXT_LOOK;
  const rand = createSeededRandom(1100);

  pairs.forEach(({ from, to, along }, i) => {
    const lineDepth = lineDepths[Math.min(to.line, lineDepths.length - 1)];
    position.set([...projector.slope(from.x, from.y), greetingDepth], i * 3);
    const depth = lineDepth + (rand() - 0.5) * 2 * depthJitter;
    sentence.set([...projector.slope(to.x, to.y), depth], i * 3);
    fromInk.set([...from.rgb, from.opacity], i * 4);
    toInk.set([...to.rgb, to.opacity], i * 4);
    write.set([along, to.line, lineDepth], i * 3);
  });

  const geometry = new THREE.BufferGeometry();
  const attributes: Array<[string, Float32Array, number]> = [
    ["position", position, 3],
    ["aSentence", sentence, 3],
    ["aFromInk", fromInk, 4],
    ["aToInk", toInk, 4],
    ["aWrite", write, 3],
  ];
  for (const [name, array, size] of attributes) {
    geometry.setAttribute(name, new THREE.BufferAttribute(array, size));
  }
  return geometry;
}

function createMaterial(THREE: Three, shared: Shared) {
  const look = TEXT_LOOK;
  return new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uDolly: { value: 0 },
      uGreet: { value: 0 },
      uForm: { value: 0 },
      uWrite: {
        value: new THREE.Vector4(look.releaseSpan, look.flight, look.flightPerLine, look.lift),
      },
      uLens: { value: new THREE.Vector3(look.vanishDepth, look.fadeDepth, 14) },
      uDip: { value: look.dip },
      uDiameter: { value: 3 },
    },
    vertexShader: TEXT_VERTEX_SHADER,
    fragmentShader: TEXT_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
}

export function createTextCloud(THREE: Three, shared: Shared) {
  const material = createMaterial(THREE, shared);
  const points = new THREE.Points(new THREE.BufferGeometry(), material);
  points.frustumCulled = false;
  // Above the portrait: the words stay readable while the face is still approaching
  points.renderOrder = 11;
  let count = 0;

  const rebuild = (sampled: StorySampled, projector: Projector, layout: IntroLayout) => {
    const pairs = pairText(sampled.greeting, sampled.sentence);
    points.geometry.dispose();
    points.geometry = buildGeometry(THREE, pairs, projector);
    material.uniforms.uDiameter.value = TEXT_LOOK.pitch[layout] * TEXT_LOOK.discPerPitch;
    material.uniforms.uLens.value.z = TEXT_LOOK.maxDiameter[layout];
    count = pairs.length;
  };

  const update = (frame: IntroFrame) => {
    material.uniforms.uGreet.value = frame.greet;
    material.uniforms.uForm.value = frame.form;
    material.uniforms.uDolly.value = dollyAt(frame.depart);
    points.visible = frame.greet > 0 && frame.depart < 1;
  };

  const dispose = () => {
    points.geometry.dispose();
    material.dispose();
  };

  return { object: points, rebuild, update, dispose, count: () => count };
}
