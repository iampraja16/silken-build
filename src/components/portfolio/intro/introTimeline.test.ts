/// <reference types="node" />
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { INITIAL_INTRO_STATE, SKIP_MS, type IntroState } from "./introMachine.ts";
import {
  AUTO_MS,
  HERO_FRAME,
  START_FRAME,
  TRACK_SVH,
  sampleIntro,
  sampleStory,
  staggered,
} from "./introTimeline.ts";
import type { IntroFrame, IntroLayout } from "./introTypes.ts";

type Channel = Exclude<keyof IntroFrame, "skip">;
type Windows = [Channel, [number, number]][];

const LAYOUTS: IntroLayout[] = ["desktop", "compact"];

const AUTO: Record<IntroLayout, Windows> = {
  desktop: [
    ["greet", [900, 1150]],
    ["form", [1150, 2850]],
    ["cue", [3050, 3550]],
  ],
  compact: [
    ["greet", [800, 1020]],
    ["form", [1020, 2450]],
    ["cue", [2650, 3050]],
  ],
};

const TRAVEL: Record<IntroLayout, Windows> = {
  desktop: [
    ["depart", [0, 0.345]],
    ["arrive", [0, 0.345]],
    ["emerge", [0.385, 0.62]],
    ["melt", [0.645, 0.79]],
    ["rain", [0.7, 0.925]],
    ["terrain", [0.86, 0.97]],
    ["headline", [0.92, 0.985]],
    ["hero", [0.955, 1]],
  ],
  compact: [
    ["depart", [0, 0.332]],
    ["arrive", [0, 0.332]],
    ["emerge", [0.375, 0.615]],
    ["melt", [0.64, 0.79]],
    ["rain", [0.7, 0.925]],
    ["terrain", [0.86, 0.97]],
    ["headline", [0.92, 0.985]],
    ["hero", [0.955, 1]],
  ],
};

/** Where the scroll cue lands, `REST_TRAVEL` in the hero stage. */
const REST = 0.362;
/** Length in svh of the first camera move before the track grew, which it keeps. */
const EARLY_BEAT_SVH: Record<IntroLayout, number> = { desktop: 179.2, compact: 145.8 };
/** The icon beats, which wait for the portrait. */
const BEATS = ["emerge", "melt", "rain"] as const;

const windowOf = (layout: IntroLayout, channel: Channel): [number, number] => {
  const found = TRAVEL[layout].find(([name]) => name === channel);
  assert.ok(found, channel);
  return found[1];
};

const CHANNELS = Object.keys(HERO_FRAME).filter((name) => name !== "skip") as Channel[];
const steps = (to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, index) => (to * index) / count);

const assertInRange = (frame: IntroFrame): void => {
  for (const name of CHANNELS) assert.ok(frame[name] >= 0 && frame[name] <= 1, name);
  assert.equal(frame.skip, 0);
};

describe("constants", () => {
  it("matches the storyboard and is frozen", () => {
    assert.deepEqual(AUTO_MS, { desktop: 3550, compact: 3050 });
    assert.deepEqual(TRACK_SVH, { desktop: 520, compact: 440 });
    for (const value of [AUTO_MS, TRACK_SVH, HERO_FRAME, START_FRAME]) {
      assert.ok(Object.isFrozen(value));
    }
  });

  it("defines the plain hero and the start frame", () => {
    assert.equal(CHANNELS.length, 11);
    for (const name of CHANNELS) {
      assert.equal(HERO_FRAME[name], name === "cue" ? 0 : 1, name);
      assert.equal(START_FRAME[name], 0, name);
    }
    assert.equal(HERO_FRAME.skip, 0);
    assert.equal(START_FRAME.skip, 0);
  });
});

for (const layout of LAYOUTS) {
  const end = AUTO_MS[layout];

  describe(`sampleStory ${layout}`, () => {
    it("runs from the start frame to the hero frame", () => {
      assert.deepEqual(sampleStory(layout, 0, 0), START_FRAME);
      assert.deepEqual(sampleStory(layout, end, 1), HERO_FRAME);
    });

    it("is exactly 0 and 1 at the autoplay window edges", () => {
      for (const [name, [from, to]] of AUTO[layout]) {
        assert.equal(sampleStory(layout, from, 0)[name], 0, `${name} at ${from}`);
        assert.ok(sampleStory(layout, from + 20, 0)[name] > 0, name);
        assert.ok(sampleStory(layout, to - 20, 0)[name] < 1, name);
        assert.equal(sampleStory(layout, to, 0)[name], 1, `${name} at ${to}`);
      }
    });

    it("is exactly 0 and 1 at the travel window edges", () => {
      for (const [name, [from, to]] of TRAVEL[layout]) {
        assert.equal(sampleStory(layout, end, from)[name], 0, `${name} at ${from}`);
        assert.ok(sampleStory(layout, end, from + 0.005)[name] > 0, name);
        assert.ok(sampleStory(layout, end, to - 0.005)[name] < 1, name);
        assert.equal(sampleStory(layout, end, to)[name], 1, `${name} at ${to}`);
      }
    });

    it("holds the sentence still until the visitor scrolls", () => {
      const held = sampleStory(layout, end, 0);
      assert.equal(held.form, 1);
      assert.equal(held.cue, 1);
      assert.deepEqual(sampleStory(layout, end * 10, 0), held);
    });

    it("holds the face still between arriving and the first icon", () => {
      const arrived = windowOf(layout, "arrive")[1];
      const emerging = windowOf(layout, "emerge")[0];
      assert.ok(arrived < REST && REST < emerging, "the cue lands in the rest");
      const held = sampleStory(layout, end, REST);
      assert.equal(held.arrive, 1);
      for (const name of BEATS) assert.equal(held[name], 0, name);
      for (const travel of [arrived, emerging]) {
        assert.deepEqual(sampleStory(layout, end, travel), held);
      }
    });

    it("holds the icons still between emerging and the melt", () => {
      const out = windowOf(layout, "emerge")[1];
      const melting = windowOf(layout, "melt")[0];
      assert.ok(out < melting);
      const held = sampleStory(layout, end, out);
      assert.equal(held.emerge, 1);
      assert.equal(held.melt, 0);
      assert.equal(held.rain, 0);
      for (const travel of [(out + melting) / 2, melting]) {
        assert.deepEqual(sampleStory(layout, end, travel), held);
      }
    });

    it("keeps the pixel length of the first camera move", () => {
      const svh = windowOf(layout, "arrive")[1] * TRACK_SVH[layout];
      assert.ok(Math.abs(svh - EARLY_BEAT_SVH[layout]) < 1, `${svh}svh`);
    });

    it("never brings out an icon before the portrait has arrived", () => {
      const beforeTerrain = windowOf(layout, "terrain")[0];
      for (const autoMs of steps(end, 140)) {
        for (const travel of steps(beforeTerrain, 86)) {
          const frame = sampleStory(layout, autoMs, travel);
          if (frame.arrive < 1) {
            for (const name of BEATS) assert.equal(frame[name], 0, `${name} ${autoMs} ${travel}`);
          }
          assert.ok(frame.melt <= frame.emerge && frame.rain <= frame.emerge, "beats in order");
        }
      }
    });

    it("eases the icons in after a scroll that outran the sentence", () => {
      const formed = AUTO[layout].find(([name]) => name === "form")?.[1][1] ?? 0;
      assert.equal(sampleStory(layout, formed, 0.8).emerge, 0);
      assert.equal(sampleStory(layout, (formed + end) / 2, 0.8).emerge, 0.5);
      assert.equal(sampleStory(layout, end, 0.8).emerge, 1);
    });

    it("leaves no portrait or icon on page 1, even while the sentence is forming", () => {
      const frame = sampleStory(layout, 0, 1);
      for (const name of BEATS) assert.equal(frame[name], 1, name);
    });

    it("fades the cue out with the first scroll", () => {
      assert.equal(sampleStory(layout, end, 0.0125).cue, 0.5);
      assert.equal(sampleStory(layout, end, 0.025).cue, 0);
    });

    it("keeps every channel but the cue monotonic in both inputs", () => {
      for (const travel of steps(1, 20)) {
        let previous = sampleStory(layout, 0, travel);
        for (const autoMs of steps(end, 140)) {
          const frame = sampleStory(layout, autoMs, travel);
          assertInRange(frame);
          for (const name of CHANNELS) assert.ok(frame[name] >= previous[name], name);
          previous = frame;
        }
      }
      for (const autoMs of steps(end, 20)) {
        let previous = sampleStory(layout, autoMs, 0);
        for (const travel of steps(1, 200)) {
          const frame = sampleStory(layout, autoMs, travel);
          for (const name of CHANNELS) {
            if (name !== "cue") assert.ok(frame[name] >= previous[name], name);
            else assert.ok(frame.cue <= previous.cue, "cue only fades with scroll");
          }
          previous = frame;
        }
      }
    });

    it("never moves the camera before the sentence has formed", () => {
      for (const autoMs of steps(end, 70)) {
        const frame = sampleStory(layout, autoMs, 1);
        assert.ok(frame.depart <= frame.form, `at ${autoMs}`);
        assert.equal(frame.arrive, frame.depart, "one camera, one move");
      }
      assert.equal(sampleStory(layout, 0, 1).depart, 0);
    });

    it("clamps travel and time outside their range", () => {
      assert.deepEqual(sampleStory(layout, -50, -1), START_FRAME);
      assert.deepEqual(sampleStory(layout, Number.NaN, Number.NaN), START_FRAME);
      assert.deepEqual(sampleStory(layout, end + 1, 4), HERO_FRAME);
    });
  });
}

describe("sampleIntro", () => {
  const live: IntroState = {
    ...INITIAL_INTRO_STATE,
    phase: "live",
    layout: "desktop",
    autoMs: 2000,
  };
  const frozen = sampleStory("desktop", 2000, 0.3);

  it("shows the hero when off and the start frame while waiting", () => {
    assert.deepEqual(sampleIntro(INITIAL_INTRO_STATE, 0.5), HERO_FRAME);
    assert.deepEqual(sampleIntro({ ...live, phase: "waiting" }, 0.5), START_FRAME);
  });

  it("samples the story while live", () => {
    assert.deepEqual(sampleIntro(live, 0.3), frozen);
  });

  it("crossfades the frozen frame while skipping or handing over", () => {
    for (const phase of ["live", "handover"] as const) {
      const at = (skipMs: number) => sampleIntro({ ...live, phase, frozen, skipMs }, 0.9);
      assert.deepEqual(at(0), frozen);
      assert.deepEqual(at(SKIP_MS / 2), { ...frozen, skip: 0.5 });
      assert.deepEqual(at(SKIP_MS * 2), { ...frozen, skip: 1 });
    }
  });
});

describe("staggered", () => {
  it("offsets items and runs each linearly", () => {
    const item = (progress: number, index: number) => staggered(progress, index, 3, 600, 480, 60);
    assert.equal(item(0, 0), 0);
    assert.equal(item(240 / 600, 0), 0.5);
    assert.equal(item(60 / 600, 1), 0);
    assert.equal(item(300 / 600, 1), 0.5);
    assert.equal(item(480 / 600, 0), 1);
    for (const index of [0, 1, 2]) assert.equal(item(1, index), 1);
  });

  it("compresses into a window that is too short", () => {
    const item = (progress: number, index: number) => staggered(progress, index, 3, 500, 560, 70);
    assert.equal(item(100 / 500, 2), 0);
    assert.ok(item(0.99, 2) < 1);
    for (const index of [0, 1, 2]) assert.equal(item(1, index), 1);
  });

  it("finishes early and holds when the window has slack", () => {
    assert.equal(staggered(700 / 715, 2, 3, 715, 560, 70), 1);
  });

  it("clamps progress outside 0..1 and survives an empty window", () => {
    assert.equal(staggered(-1, 0, 3, 600, 480, 60), 0);
    assert.equal(staggered(2, 2, 3, 600, 480, 60), 1);
    assert.equal(staggered(0.5, 0, 3, 0, 480, 60), 0);
    assert.equal(staggered(1, 0, 3, 0, 480, 60), 1);
  });
});
