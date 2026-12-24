/// <reference types="node" />
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  INITIAL_INTRO_STATE,
  READY_TIMEOUT_MS,
  SEEN_TRAVEL,
  SKIP_MS,
  introReducer,
  type IntroEvent,
  type IntroState,
} from "./introMachine.ts";
import { AUTO_MS, START_FRAME, sampleIntro, sampleStory } from "./introTimeline.ts";

const run = (events: IntroEvent[], from: IntroState = INITIAL_INTRO_STATE): IntroState =>
  events.reduce(introReducer, from);

const tick = (dtMs: number, travel = 0): IntroEvent => ({ type: "TICK", dtMs, travel });
const skip = (travel = 0): IntroEvent => ({ type: "SKIP", travel });
const lost = (state: IntroState): IntroEvent => ({
  type: "CANVAS_LOST",
  generation: state.generation,
});
const ready = (state: IntroState): IntroEvent => ({
  type: "CANVAS_READY",
  generation: state.generation,
});

const waiting = (): IntroState => run([{ type: "START", layout: "desktop" }]);
const live = (): IntroState => run([ready(waiting())], waiting());
const skipping = (): IntroState => run([tick(1000), skip(0.3)], live());
const handover = (): IntroState => run([lost(waiting())], waiting());

const assertNoop = (state: IntroState, event: IntroEvent): void => {
  assert.equal(introReducer(state, event), state, `${event.type} in ${state.phase}`);
};

describe("START and REPLAY", () => {
  it("starts from a frozen off state", () => {
    assert.ok(Object.isFrozen(INITIAL_INTRO_STATE));
    assert.equal(INITIAL_INTRO_STATE.phase, "off");
    assert.equal(INITIAL_INTRO_STATE.skipMs, null);
    assert.equal(INITIAL_INTRO_STATE.frozen, null);
  });

  it("starts waiting from off", () => {
    const state = waiting();
    assert.equal(state.phase, "waiting");
    assert.equal(state.layout, "desktop");
    assert.equal(state.runId, 1);
    assert.equal(state.generation, 1);
    assert.equal(state.outcome, "none");
  });

  it("ignores START anywhere but off", () => {
    for (const state of [waiting(), live(), skipping(), handover()]) {
      assertNoop(state, { type: "START", layout: "compact" });
    }
  });

  it("replays from any phase except waiting", () => {
    for (const state of [INITIAL_INTRO_STATE, live(), skipping(), handover()]) {
      const next = introReducer(state, { type: "REPLAY", layout: "compact" });
      assert.equal(next.phase, "waiting");
      assert.equal(next.layout, "compact");
      assert.equal(next.runId, state.runId + 1);
      assert.equal(next.generation, state.generation + 1);
      assert.equal(next.autoMs, 0);
      assert.equal(next.waitedMs, 0);
      assert.equal(next.skipMs, null);
      assert.equal(next.frozen, null);
      assert.equal(next.outcome, "none");
    }
    assertNoop(waiting(), { type: "REPLAY", layout: "compact" });
  });
});

describe("waiting", () => {
  it("goes live once the current generation is ready", () => {
    assert.equal(live().phase, "live");
    assert.equal(live().autoMs, 0);
  });

  it("ignores stale generations", () => {
    for (const state of [waiting(), live(), skipping()]) {
      assertNoop(state, { type: "CANVAS_READY", generation: state.generation - 1 });
      assertNoop(state, { type: "CANVAS_LOST", generation: state.generation - 1 });
    }
  });

  it("hands over after the ready timeout", () => {
    assert.equal(READY_TIMEOUT_MS, 5000);
    const almost = run([tick(READY_TIMEOUT_MS - 1)], waiting());
    assert.equal(almost.phase, "waiting");
    assert.equal(almost.waitedMs, READY_TIMEOUT_MS - 1);
    const late = run([tick(1)], almost);
    assert.equal(late.phase, "handover");
    assert.equal(late.outcome, "fallback");
    assert.equal(late.skipMs, 0);
    assert.deepEqual(late.frozen, START_FRAME);
    assertNoop(late, ready(late));
  });

  it("counts the time the greeting was readable before START", () => {
    const late = run([{ type: "START", layout: "desktop", shownMs: READY_TIMEOUT_MS - 10 }]);
    assert.equal(run([tick(10)], late).phase, "handover");
  });

  it("hands over when the canvas is lost", () => {
    assert.equal(handover().phase, "handover");
    assert.equal(handover().outcome, "fallback");
  });

  it("counts a skip as seen", () => {
    const next = introReducer(waiting(), skip());
    assert.equal(next.phase, "handover");
    assert.equal(next.outcome, "seen");
    assert.deepEqual(sampleIntro(next, 0), START_FRAME);
  });
});

describe("handover", () => {
  it("crossfades for SKIP_MS and then turns off", () => {
    assert.equal(SKIP_MS, 240);
    const half = run([tick(SKIP_MS / 2)], handover());
    assert.equal(half.phase, "handover");
    assert.deepEqual(sampleIntro(half, 0), { ...START_FRAME, skip: 0.5 });
    const end = run([tick(SKIP_MS / 2)], half);
    assert.equal(end.phase, "off");
    assert.equal(end.skipMs, null);
    assert.equal(end.frozen, null);
    assert.equal(end.outcome, "fallback");
  });

  it("ignores skips and canvas events", () => {
    const state = handover();
    for (const event of [skip(), ready(state), lost(state)]) assertNoop(state, event);
  });
});

describe("live autoplay", () => {
  it("advances to the end of autoplay and stops there", () => {
    for (const layout of ["desktop", "compact"] as const) {
      const start = run([{ type: "START", layout }]);
      const state = run([ready(start), tick(100)], start);
      assert.equal(state.autoMs, 100);
      const end = run([tick(AUTO_MS[layout])], state);
      assert.equal(end.phase, "live");
      assert.equal(end.autoMs, AUTO_MS[layout]);
      assertNoop(end, tick(16));
      assertNoop(end, tick(16, 0.5));
    }
  });

  it("hurries four times once the visitor scrolls", () => {
    assert.equal(run([tick(100, 0.002)], live()).autoMs, 100);
    assert.equal(run([tick(100, 0.003)], live()).autoMs, 400);
  });

  it("marks the story seen once the hero is on screen, and stays live", () => {
    assert.equal(run([tick(16, SEEN_TRAVEL - 0.01)], live()).outcome, "none");
    const end = run([tick(AUTO_MS.desktop), tick(16, SEEN_TRAVEL)], live());
    assert.equal(end.phase, "live");
    assert.equal(end.outcome, "seen");
    const back = run([tick(16, 0.2)], end);
    assert.equal(back, end);
    assert.deepEqual(sampleIntro(back, 0), sampleStory("desktop", AUTO_MS.desktop, 0));
  });

  it("ignores ticks that do not advance", () => {
    assertNoop(INITIAL_INTRO_STATE, tick(16));
    for (const dtMs of [0, -16, Number.NaN, Number.POSITIVE_INFINITY]) {
      for (const state of [waiting(), live(), skipping(), handover()]) {
        assertNoop(state, tick(dtMs, 1));
      }
    }
  });
});

describe("live skip", () => {
  it("freezes what was on screen and jumps autoplay to the end", () => {
    const before = run([tick(1000)], live());
    const state = introReducer(before, skip(0.3));
    assert.equal(state.phase, "live");
    assert.equal(state.skipMs, 0);
    assert.equal(state.autoMs, AUTO_MS.desktop);
    assert.equal(state.outcome, "seen");
    assert.deepEqual(state.frozen, sampleIntro(before, 0.3));
  });

  it("crossfades from the frozen frame, then samples live again", () => {
    const state = skipping();
    const half = run([tick(SKIP_MS / 2, 1)], state);
    assert.deepEqual(sampleIntro(half, 1), { ...state.frozen, skip: 0.5 });
    const end = run([tick(SKIP_MS / 2, 1)], half);
    assert.equal(end.phase, "live");
    assert.equal(end.skipMs, null);
    assert.equal(end.frozen, null);
    assert.deepEqual(sampleIntro(end, 1), sampleStory("desktop", AUTO_MS.desktop, 1));
  });

  it("ignores a second skip during the crossfade", () => {
    assertNoop(skipping(), skip(0.9));
  });

  it("is ignored while off", () => {
    assertNoop(INITIAL_INTRO_STATE, skip());
  });
});

describe("leaving the story", () => {
  it("turns off when the context is lost while live", () => {
    for (const state of [live(), skipping()]) {
      const next = introReducer(state, lost(state));
      assert.equal(next.phase, "off");
      assert.equal(next.skipMs, null);
      assert.equal(next.frozen, null);
    }
    assert.equal(run([lost(live())], live()).outcome, "fallback");
    assert.equal(run([lost(skipping())], skipping()).outcome, "seen");
  });

  it("turns off from anywhere on LEAVE, keeping the outcome", () => {
    for (const state of [waiting(), live(), skipping(), handover()]) {
      const next = introReducer(state, { type: "LEAVE" });
      assert.equal(next.phase, "off");
      assert.equal(next.outcome, state.outcome);
      assert.equal(next.runId, state.runId);
      assert.equal(next.frozen, null);
    }
    assertNoop(INITIAL_INTRO_STATE, { type: "LEAVE" });
  });
});

describe("layout changes", () => {
  const compact: IntroEvent = { type: "LAYOUT_CHANGED", layout: "compact" };

  it("keeps the readiness wait running under a new generation", () => {
    const before = run([tick(900)], waiting());
    const after = introReducer(before, compact);
    assert.equal(after.phase, "waiting");
    assert.equal(after.layout, "compact");
    assert.equal(after.generation, before.generation + 1);
    assert.equal(after.runId, before.runId);
    assert.equal(after.waitedMs, 900);
  });

  it("stays live with autoplay finished while the canvas remounts", () => {
    const before = run([tick(500)], live());
    const after = introReducer(before, compact);
    assert.equal(after.phase, "live");
    assert.equal(after.generation, before.generation + 1);
    assert.equal(after.autoMs, AUTO_MS.compact);
    assertNoop(after, ready(after));
    assertNoop(after, lost(before));
  });

  it("is a no-op for the same layout or without a story", () => {
    assertNoop(live(), { type: "LAYOUT_CHANGED", layout: "desktop" });
    assertNoop(INITIAL_INTRO_STATE, compact);
    assertNoop(handover(), compact);
  });
});

describe("purity", () => {
  it("never mutates the incoming state", () => {
    const state = Object.freeze(run([tick(500)], live()));
    const copy = { ...state };
    for (const event of [tick(100, 1), skip(0.5), lost(state)]) introReducer(state, event);
    assert.deepEqual(state, copy);
  });
});
