import type * as ThreeModule from "three";
import type { IntroFrame } from "../intro/introTypes";
import { createChoreography, type ChoreographyInputs } from "./sceneChoreography";
import { createTerrainScene, type Three } from "./terrainScene";

/** A layer drawn over the terrain: the story's text and portrait. */
export interface SceneOverlay {
  object: ThreeModule.Object3D;
  resize: (width: number, height: number) => void;
  /** Every value it draws must follow from `frame`, so that scrubbing backwards is exact. */
  update: (frame: IntroFrame | null) => void;
  dispose: () => void;
}

export interface TerrainEngine {
  THREE: Three;
  terrainUniforms: Record<string, ThreeModule.IUniform>;
  attach: (overlay: SceneOverlay) => void;
  detach: (overlay: SceneOverlay) => void;
  dispose: () => void;
}

export interface TerrainEngineOptions extends ChoreographyInputs {
  container: HTMLElement;
  variant: "hero" | "ambient";
  onContextLost: () => void;
}

const MAX_PIXEL_RATIO = 2;
const MOBILE_BREAKPOINT_PX = 768;

const currentPixelRatio = () => Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

function createRenderer(THREE: Three, container: HTMLElement) {
  const rect = container.getBoundingClientRect();
  const width = Math.max(1, Math.floor(rect.width || window.innerWidth));
  const height = Math.max(1, Math.floor(rect.height || window.innerHeight));
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(currentPixelRatio());
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x06070b, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const canvas = renderer.domElement;
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.display = "block";
  canvas.setAttribute("aria-hidden", "true");
  container.appendChild(canvas);
  return { renderer, canvas, width, height };
}

/** Runs `frame` on rAF only while the container is on screen and the tab is visible. */
function createVisibleLoop(container: HTMLElement, frame: (dt: number) => void) {
  let rafId = 0;
  let lastTime = 0;
  let isVisible = true;
  let stopped = false;

  const tick = (now: number) => {
    rafId = window.requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    frame(dt);
  };
  const pause = () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = 0;
  };
  const resume = () => {
    if (stopped || rafId || !isVisible || document.hidden) return;
    lastTime = performance.now();
    rafId = window.requestAnimationFrame(tick);
  };
  const handleVisibility = () => (document.hidden ? pause() : resume());
  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((e) => e.isIntersecting);
      if (isVisible) resume();
      else pause();
    },
    { threshold: 0.01 },
  );
  observer.observe(container);
  document.addEventListener("visibilitychange", handleVisibility);

  const stop = () => {
    stopped = true;
    pause();
    observer.disconnect();
    document.removeEventListener("visibilitychange", handleVisibility);
  };
  return { resume, stop };
}

/** Fine-pointer position in -1..1, for parallax. */
function trackPointer(isInteractive: () => boolean) {
  const target = { x: 0, y: 0 };
  const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const handleMove = (e: PointerEvent) => {
    if (!isInteractive()) return;
    target.x = (e.clientX / window.innerWidth - 0.5) * 2;
    target.y = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  if (hasFinePointer) window.addEventListener("pointermove", handleMove, { passive: true });
  return { target, stop: () => window.removeEventListener("pointermove", handleMove) };
}

export function createTerrainEngine(THREE: Three, options: TerrainEngineOptions): TerrainEngine {
  const { container, variant, onContextLost } = options;
  const disposers: Array<() => void> = [];
  const dispose = () => {
    while (disposers.length) disposers.pop()?.();
  };

  try {
    const { renderer, canvas, width, height } = createRenderer(THREE, container);
    disposers.push(() => {
      renderer.dispose();
      canvas.remove();
    });
    let size = { width, height };
    let overlay: SceneOverlay | null = null;

    const isHero = variant === "hero";
    const terrain = createTerrainScene(THREE, {
      isHero,
      isMobile: window.innerWidth < MOBILE_BREAKPOINT_PX,
      pixelRatio: currentPixelRatio(),
      zoom: options.readZoom(),
    });
    disposers.push(terrain.dispose);
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 120);

    const pointer = trackPointer(options.isInteractive);
    disposers.push(pointer.stop);
    const update = createChoreography(terrain, camera, isHero, options, pointer.target);

    const detach = (target: SceneOverlay) => {
      if (overlay !== target) return;
      terrain.lidarGroup.remove(target.object);
      target.dispose();
      overlay = null;
    };
    const draw = (dt: number) => {
      update(dt);
      overlay?.update(options.readIntroFrame());
      renderer.render(terrain.scene, camera);
    };
    const attach = (next: SceneOverlay) => {
      if (overlay) detach(overlay);
      overlay = next;
      terrain.lidarGroup.add(next.object);
      next.resize(size.width, size.height);
      // Uniforms must already reflect the current frame before the first visible render
      update(0.001);
      next.update(options.readIntroFrame());
      renderer.compile(terrain.scene, camera);
      renderer.render(terrain.scene, camera);
    };
    disposers.push(() => {
      if (overlay) detach(overlay);
    });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        const dpr = currentPixelRatio();
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        terrain.particleMaterial.uniforms.uPixelRatio.value = dpr;
        if (w !== size.width || h !== size.height) overlay?.resize(w, h);
        size = { width: w, height: h };
      }
    });
    resizeObserver.observe(container);
    disposers.push(() => resizeObserver.disconnect());

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      onContextLost();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);
    disposers.push(() => canvas.removeEventListener("webglcontextlost", handleContextLost));

    // Pose the camera and uniforms before the first frame so there is no pop
    draw(0.016);
    const loop = createVisibleLoop(container, draw);
    disposers.push(loop.stop);
    loop.resume();

    return {
      THREE,
      terrainUniforms: terrain.particleMaterial.uniforms,
      attach,
      detach,
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
