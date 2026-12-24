import { useEffect, type MutableRefObject } from "react";
import type { CanvasIntroBinding, IntroTextTargets } from "../intro/introTypes";
import type { SceneOverlay, TerrainEngine } from "./terrainEngine";

const TARGET_WAIT_FRAMES = 120;

/** The text mounts with the story, which can be a few frames after the binding appears. */
function waitForTargets(
  read: () => IntroTextTargets | null,
  isCancelled: () => boolean,
): Promise<void> {
  return new Promise((resolve, reject) => {
    let frames = 0;
    const check = () => {
      const targets = read();
      if (isCancelled() || (targets?.greeting.length && targets.sentence.length)) resolve();
      else if (++frames > TARGET_WAIT_FRAMES) reject(new Error("Story text never mounted"));
      else window.requestAnimationFrame(check);
    };
    check();
  });
}

/** Attaches the story to a live engine once per run, and reports readiness or loss. */
export function useStoryIntro(
  engine: TerrainEngine | null,
  introRef: MutableRefObject<CanvasIntroBinding | null>,
  intro: CanvasIntroBinding | null | undefined,
  unavailable: boolean,
) {
  const runId = intro?.runId;
  const generation = intro?.generation;
  const layout = intro?.layout;

  useEffect(() => {
    if (unavailable && generation !== undefined) introRef.current?.onLost(generation);
  }, [unavailable, generation, runId, introRef]);

  useEffect(() => {
    if (!engine || runId === undefined || generation === undefined || !layout) return;
    let cancelled = false;
    let rafId = 0;
    let overlay: SceneOverlay | null = null;

    const read = () => introRef.current?.readTextTargets() ?? null;
    const readMounted = () => {
      const targets = read();
      if (!targets) throw new Error("Story text unmounted");
      return targets;
    };
    const attach = async () => {
      // Dynamic import: the story code and its image only cost bytes when a story runs
      const { createStoryOverlay } = await import("./storyOverlay");
      await waitForTargets(read, () => cancelled);
      if (cancelled) return;
      const created = await createStoryOverlay(engine, layout, readMounted);
      if (cancelled) {
        created.dispose();
        return;
      }
      overlay = created;
      engine.attach(created);
      rafId = window.requestAnimationFrame(() => introRef.current?.onReady(generation));
    };
    attach().catch((error: unknown) => {
      // Once the story has moved on there is no binding left to read the text through, so a
      // setup still under way ends here: a timeout or a skip, not a fault
      if (cancelled) return;
      console.error("Intro story unavailable", error);
      if (overlay) engine.detach(overlay);
      introRef.current?.onLost(generation);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (overlay) engine.detach(overlay);
    };
  }, [engine, runId, generation, layout, introRef]);
}
