import type { IntroFrame, IntroLayout, IntroTextTargets } from "../intro/introTypes";
import { createProjector, DOLLY, eyeLineY } from "./pose";
import { createPortraitCloud } from "./portraitCloud";
import { CHIN_Y, HAIR_Y, placePortrait } from "./portraitGrid";
import { loadPortraitMap } from "./portraitMap";
import { createTechIconCloud } from "./techIconCloud";
import { loadTechArtwork } from "./techIconSampler";
import type { SceneOverlay, TerrainEngine } from "./terrainEngine";
import { createTextCloud, sampleStoryText } from "./textCloud";

export type StoryOverlay = SceneOverlay & {
  counts: () => { text: number; portrait: number; icons: number };
};

/** The camera basis and screen the clouds move in. Filled on every rebuild. */
function createSharedUniforms({ THREE, terrainUniforms }: TerrainEngine) {
  return {
    uPixelRatio: terrainUniforms.uPixelRatio,
    uSkip: terrainUniforms.uSkip,
    uViewport: { value: new THREE.Vector2(1, 1) },
    uHead: { value: 1 },
    uYawMax: { value: 0 },
    uAxis: { value: new THREE.Vector3(0, 0, -1) },
    uRight: { value: new THREE.Vector3(1, 0, 0) },
    uUp: { value: new THREE.Vector3(0, 1, 0) },
    uForward: { value: new THREE.Vector3(0, 0, -1) },
  };
}

/** The screen the text is laid out on. Past the story it scrolls away while the canvas stays. */
function textOrigin({ greeting }: IntroTextTargets): DOMRect {
  const screen = greeting[0].closest("[data-intro-text]");
  if (!screen) throw new Error("Story text has no screen");
  return screen.getBoundingClientRect();
}

/** The point clouds of the story: the two texts, the portrait and the logos. Never detaches. */
export async function createStoryOverlay(
  engine: TerrainEngine,
  layout: IntroLayout,
  readTargets: () => IntroTextTargets,
): Promise<StoryOverlay> {
  const map = await loadPortraitMap();
  const sample = () => {
    const targets = readTargets();
    return sampleStoryText(targets, textOrigin(targets), layout);
  };
  let sampled = await sample();
  const { THREE } = engine;
  const shared = createSharedUniforms(engine);
  const portrait = createPortraitCloud(THREE, map, shared);
  const icons = createTechIconCloud(THREE, map, shared);
  const text = createTextCloud(THREE, shared);
  const object = new THREE.Group();
  object.add(icons.object, portrait.object, text.object);
  let size = { width: 0, height: 0 };
  let version = 0;
  let disposed = false;

  const rebuild = () => {
    const { width, height } = size;
    const projector = createProjector(THREE, width, height);
    shared.uForward.value.copy(projector.forward);
    shared.uRight.value.copy(projector.right);
    shared.uUp.value.copy(projector.up);
    shared.uAxis.value.copy(projector.ray(width / 2, eyeLineY(layout, height)));
    shared.uYawMax.value = DOLLY.yaw[layout];
    const place = placePortrait(layout, width, height);
    shared.uViewport.value.set(width, height);
    shared.uHead.value = place.toScreenY(CHIN_Y) - place.toScreenY(HAIR_Y);
    portrait.rebuild(layout, width, height, projector);
    icons.rebuild(layout, width, height);
    text.rebuild(sampled, projector, layout);
  };

  /** The logos are not needed before the scroll, so the story goes live without waiting for them. */
  const loadIcons = async () => {
    const artwork = await loadTechArtwork();
    if (disposed) return;
    icons.setArtwork(artwork);
    icons.rebuild(layout, size.width, size.height);
  };

  const resize = (width: number, height: number) => {
    const first = version === 0;
    size = { width, height };
    const mine = ++version;
    rebuild();
    if (first) {
      loadIcons().catch((error: unknown) => console.error("Tech logos unavailable", error));
      return;
    }
    // The text reflowed too: sample it again once the DOM has settled
    sample()
      .then((next) => {
        if (disposed || mine !== version) return;
        sampled = next;
        rebuild();
      })
      .catch((error: unknown) => console.error("Story text resample failed", error));
  };

  const update = (frame: IntroFrame | null) => {
    object.visible = frame !== null && frame.hero < 1;
    if (!frame || !object.visible) return;
    portrait.update(frame);
    icons.update(frame);
    text.update(frame);
  };

  const dispose = () => {
    disposed = true;
    portrait.dispose();
    icons.dispose();
    text.dispose();
  };

  const counts = () => ({ text: text.count(), portrait: portrait.count(), icons: icons.count() });
  return { object, resize, update, dispose, counts };
}
