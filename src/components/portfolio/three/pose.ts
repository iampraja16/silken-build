import type * as ThreeModule from "three";
import type { IntroLayout } from "../intro/introTypes";
import type { Three } from "./terrainScene";

/** The resting hero camera. Text and portrait are projected back from it, so it must match. */
const POSE = { fov: 46, position: [0, 6.4, 17.8], lookAt: [0, -0.72, -5.5] } as const;

/**
 * The one camera move of the story. The real camera never leaves the hero pose: points are
 * translated towards it along the ray through (50%, eye line), by `distance` of view depth.
 */
export const DOLLY = {
  /** Sets how long the words take to pass: shorter is slower over the same scroll. */
  distance: 18,
  /** Fractions of the move spent speeding up and slowing down; constant speed between. */
  easeIn: 0.18,
  easeOut: 0.25,
  /** Eye line as a fraction of the viewport height: the sentence opens around it. */
  eyeLine: { desktop: 0.44, compact: 0.4 },
  /** Yaw at the middle of the move, zero at both ends. */
  yaw: { desktop: (-6 * Math.PI) / 180, compact: (-4 * Math.PI) / 180 },
} as const;

/** Trapezoidal velocity: the middle stays slow and even, the landing is long and soft. */
export function dollyAt(progress: number) {
  const { distance, easeIn, easeOut } = DOLLY;
  const speed = 1 / (1 - (easeIn + easeOut) / 2);
  if (progress < easeIn) return (distance * speed * progress * progress) / (2 * easeIn);
  if (progress <= 1 - easeOut) return distance * speed * (progress - easeIn / 2);
  const left = 1 - progress;
  return distance * (1 - (speed * left * left) / (2 * easeOut));
}

export interface Projector {
  forward: ThreeModule.Vector3;
  right: ThreeModule.Vector3;
  up: ThreeModule.Vector3;
  /** Camera-plane offsets at unit view depth for canvas CSS pixel (x, y). */
  slope: (x: number, y: number) => [number, number];
  /** World vector from the lens through (x, y) with one unit of view depth. */
  ray: (x: number, y: number) => ThreeModule.Vector3;
  /** World position that shows at (x, y), `viewDepth` units ahead of the lens. */
  unproject: (x: number, y: number, viewDepth: number) => ThreeModule.Vector3;
}

export function createProjector(THREE: Three, width: number, height: number): Projector {
  const camera = new THREE.PerspectiveCamera(POSE.fov, width / height, 0.1, 120);
  camera.position.set(...POSE.position);
  camera.lookAt(...POSE.lookAt);
  const tan = Math.tan((POSE.fov * Math.PI) / 360);
  const basis = (x: number, y: number, z: number) =>
    new THREE.Vector3(x, y, z).applyQuaternion(camera.quaternion);
  const slope = (x: number, y: number): [number, number] => [
    ((x / width) * 2 - 1) * tan * camera.aspect,
    (1 - (y / height) * 2) * tan,
  ];
  const ray = (x: number, y: number) => basis(...slope(x, y), -1);
  const unproject = (x: number, y: number, viewDepth: number) =>
    ray(x, y).multiplyScalar(viewDepth).add(camera.position);
  return {
    forward: basis(0, 0, -1),
    right: basis(1, 0, 0),
    up: basis(0, 1, 0),
    slope,
    ray,
    unproject,
  };
}

/** The eye line in canvas pixels. The canvas may be taller than the viewport. */
export const eyeLineY = (layout: IntroLayout, height: number) =>
  DOLLY.eyeLine[layout] * Math.min(height, window.innerHeight);

export const DOLLY_GLSL = /* glsl */ `
  uniform float uDolly;
  uniform float uYawMax;
  uniform vec3 uAxis;     // lens -> (50%, eye line), one unit of view depth
  uniform vec3 uRight;
  uniform vec3 uUp;
  uniform vec3 uForward;

  // Turn about the upright line through the axis at \`pivotDepth\`
  vec3 dollyYaw(vec3 pos, float pivotDepth) {
    float yaw = uYawMax * sin(3.14159265 * uDolly / ${DOLLY.distance.toFixed(1)});
    vec3 v = pos - (cameraPosition + uAxis * pivotDepth);
    float r = dot(v, uRight);
    float f = dot(v, uForward);
    return pos + uRight * (r * cos(yaw) + f * sin(yaw) - r) +
      uForward * (f * cos(yaw) - r * sin(yaw) - f);
  }
`;
