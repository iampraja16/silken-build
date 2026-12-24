import type * as ThreeModule from "three";
import type { IntroFrame } from "../intro/introTypes";
import { clamp01, smoothstep01 } from "./terrainMath";
import type { createTerrainScene } from "./terrainScene";

export interface ChoreographyInputs {
  readZoom: () => number;
  isInteractive: () => boolean;
  /** Current storyboard sample, or null when no intro owns the stage. */
  readIntroFrame: () => IntroFrame | null;
}

type TerrainScene = ReturnType<typeof createTerrainScene>;

const SCAN_SPAN = 26.0;
const SCAN_ALT_OFFSET = 13.0;
/** Mid-sweep, so a first frame without an intro already shows a cyan arc. */
const SCAN_START = 8.2;
/**
 * With a story on the page the ground holds still until the hero arrives: time does not advance,
 * the drift is zero and the scan waits at its origin, so it opens the same way in both
 * directions. The drift is then a bounded sway, weighted by `hero`.
 */
const STORY_SWAY = { amplitude: 1.5, rate: 0.32 } as const;

/** Advances the terrain uniforms and the camera pose by one frame. */
export function createChoreography(
  terrain: TerrainScene,
  camera: ThreeModule.PerspectiveCamera,
  isHero: boolean,
  { readZoom, isInteractive, readIntroFrame }: ChoreographyInputs,
  pointerTarget: { x: number; y: number },
) {
  const { particleMaterial, sharedRingUniforms, lidarGroup, emitterMesh, emitterMaterial } =
    terrain;
  const uniforms = particleMaterial.uniforms;
  const pointerCurrent = { x: 0, y: 0 };
  let currentZoom = readZoom();
  let elapsed = 0;
  let scanAccum = SCAN_START;
  let driftAccum = 0;

  const poseHero = (flySmooth: number, lockSmooth: number, diveSurge: number) => {
    const interactive = isInteractive();
    const parallaxAtten = 1 - flySmooth * 0.65;
    const px = interactive ? pointerCurrent.x * 0.975 * parallaxAtten : 0;
    const py = interactive ? -pointerCurrent.y * 0.425 * parallaxAtten : 0;

    // Idle (6.4, 17.8) -> Explosive Low Plunge (1.35, 4.8) -> Calm Spatial Lock (13.4, 8.4)
    const diveCamY = 6.4 * (1 - flySmooth) + 1.35 * flySmooth;
    const camY = diveCamY * (1 - lockSmooth) + 13.4 * lockSmooth + py;
    const diveCamZ = 17.8 * (1 - flySmooth) + 4.8 * flySmooth;
    const camZ = diveCamZ * (1 - lockSmooth) + 8.4 * lockSmooth;
    camera.position.set(px, camY, camZ);

    // Look-at plunges into glowing terrain corridor then locks cleanly overhead
    const lookY =
      (-0.72 * (1 - flySmooth) - 0.35 * flySmooth) * (1 - lockSmooth) - 0.9 * lockSmooth;
    const lookZ = (-5.5 * (1 - flySmooth) - 18.5 * flySmooth) * (1 - lockSmooth) - 3.5 * lockSmooth;
    camera.lookAt(px * 0.25, lookY, lookZ);

    // Dramatic FOV warp: 46deg idle -> 78deg plunge peak -> 46deg spatial lock
    const targetFov = 46 + diveSurge * 32 * (1 - lockSmooth * 0.88);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    // Fine-pointer camera banking + slight kinetic dive cant
    const pointerBank = interactive ? -pointerCurrent.x * 0.0275 * parallaxAtten : 0;
    lidarGroup.rotation.z = pointerBank + diveSurge * 0.032 * (1 - lockSmooth);
  };

  /** High-oblique LiDAR topographic horizon (Experience + FAQ). */
  const poseAmbient = () => {
    const interactive = isInteractive();
    const px = interactive ? pointerCurrent.x * 1.1 : 0;
    const py = interactive ? -pointerCurrent.y * 0.6 : 0;
    camera.position.set(0.75 + px, 11.4 + py, 13.0);
    camera.lookAt(0, -0.75, -3.4);
    lidarGroup.rotation.z = -0.028 - (interactive ? pointerCurrent.x * 0.02 : 0);
  };

  const poseEmitter = (lockSmooth: number) => {
    if (!emitterMesh || !emitterMaterial) return;
    emitterMaterial.uniforms.uTime.value = elapsed;
    emitterMaterial.uniforms.uZoom.value = currentZoom;
    const divePeak = Math.exp(-Math.pow((currentZoom - 0.49) / 0.135, 2));
    const emitterScale = 1.05 + divePeak * 2.4 - lockSmooth * 0.35;
    emitterMesh.scale.setScalar(Math.max(0.55, emitterScale));
    // Upright billboard tilt during dive peak so aperture faces camera cleanly
    emitterMesh.rotation.x = -Math.PI * 0.5 * (1 - divePeak * 0.72);
    emitterMesh.rotation.z = elapsed * (0.22 + divePeak * 0.9);
  };

  return (dt: number) => {
    const frame = readIntroFrame();
    // With a story, time and parallax stand still until the hero has arrived (or is skipped to)
    const motionGate = frame ? smoothstep01(Math.max(frame.hero, frame.skip)) : 1;
    // The reveal radius far exceeds the visible ground: the power keeps it from popping in early
    const reveal = frame ? Math.max(Math.pow(frame.terrain, 1.5), frame.skip) : 1;
    const held = frame !== null && motionGate <= 0;
    // The clock rewinds only while no ground is on screen, so scrolling back never makes it jump
    elapsed = held && frame.terrain <= 0 ? 0 : elapsed + dt * motionGate;

    // Smoothly track scroll-driven zoomProgress (direct MotionValue read avoids React re-renders)
    currentZoom += (readZoom() - currentZoom) * Math.min(1, dt * 14.0);
    if (motionGate <= 0) {
      pointerCurrent.x = 0;
      pointerCurrent.y = 0;
    } else {
      const follow = Math.min(1, dt * 3.8 * motionGate);
      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * follow;
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * follow;
    }

    // 0.00..0.14 idle scan, 0.14..0.62 kinetic plunge, 0.62..1.00 overhead spatial lock
    const flyRaw = clamp01((currentZoom - 0.14) / 0.48);
    const lockRaw = clamp01((currentZoom - 0.62) / 0.38);
    const flySmooth = smoothstep01(flyRaw);
    const lockSmooth = smoothstep01(lockRaw);
    const diveSurge = Math.pow(Math.sin(flyRaw * Math.PI), 1.35);

    // Radial sweep, surging during the dive
    const sweepSpeed = isHero ? 5.6 * (1 + diveSurge * 2.5) * (1 - lockSmooth * 0.32) : 4.1;
    scanAccum = held ? 0 : (scanAccum + dt * sweepSpeed) % SCAN_SPAN;
    const scanAlt = (scanAccum + SCAN_ALT_OFFSET) % SCAN_SPAN;

    const baseDrift = isHero ? 0.52 * (1 - lockSmooth * 0.48) : 0.34;
    const driftSpeed = isHero ? baseDrift * (1 + diveSurge * 7.5) : baseDrift;
    driftAccum += dt * driftSpeed;
    const drift = frame
      ? motionGate * STORY_SWAY.amplitude * Math.sin(elapsed * STORY_SWAY.rate)
      : driftAccum;
    const scrollFlyDistance = isHero ? flySmooth * 38.0 + lockSmooth * 5.0 : 0;

    uniforms.uTime.value = elapsed;
    uniforms.uZoom.value = currentZoom;
    uniforms.uTravelZ.value = drift + scrollFlyDistance;
    uniforms.uScanRadius.value = scanAccum;
    uniforms.uScanRadiusAlt.value = scanAlt;
    uniforms.uReveal.value = reveal;
    uniforms.uSkip.value = frame ? frame.skip : 0;
    sharedRingUniforms.uScanRadius.value = scanAccum;
    sharedRingUniforms.uScanRadiusAlt.value = scanAlt;
    sharedRingUniforms.uAltWeight.value = isHero ? smoothstep01((currentZoom - 0.1) / 0.2) : 1;

    if (isHero) {
      poseHero(flySmooth, lockSmooth, diveSurge);
      poseEmitter(lockSmooth);
    } else {
      poseAmbient();
    }
  };
}
