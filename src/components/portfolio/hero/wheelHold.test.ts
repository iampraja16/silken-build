/// <reference types="node" />
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { GESTURE_GAP_MS, MAX_TAIL_MS, holdWheel, type HoldLatch } from "./wheelHold.ts";

const held = (size: number, atMs = 0): HoldLatch => ({ atMs, size, tailFromMs: null });
const event = (delta: number, atMs: number, remaining = 0, arrived = true) => ({
  delta,
  atMs,
  remaining,
  arrived,
});

describe("holdWheel", () => {
  it("lets a scroll that stays short of the hero start through", () => {
    assert.deepEqual(holdWheel(event(95, 0, 500, false), null), { delta: 95, latch: null });
  });

  it("cuts a scroll off at the hero start", () => {
    assert.equal(holdWheel(event(95, 0, 30, false), null).delta, 30);
    assert.equal(holdWheel(event(95, 0, -0.4, false), null).delta, 0);
  });

  it("never holds a backward scroll", () => {
    assert.deepEqual(holdWheel(event(-95, 0, 0, false), held(95)), { delta: -95, latch: null });
  });

  it("swallows the fading inertia of a held flick", () => {
    let latch: HoldLatch | null = held(30);
    for (const [index, delta] of [28, 25, 25, 20].entries()) {
      const verdict = holdWheel(event(delta, (index + 1) * 16), latch);
      assert.equal(verdict.delta, 0);
      latch = verdict.latch;
    }
  });

  it("scrolls on for a new push, a pause or a mouse wheel notch", () => {
    assert.equal(holdWheel(event(50, 16), held(20)).delta, 50);
    assert.equal(holdWheel(event(10, GESTURE_GAP_MS), held(20)).delta, 10);
    assert.equal(holdWheel(event(95, 100), held(95)).delta, 95);
  });

  it("stops swallowing after a while", () => {
    const latch: HoldLatch = { atMs: MAX_TAIL_MS, size: 10, tailFromMs: 0 };
    assert.equal(holdWheel(event(9, MAX_TAIL_MS + 16), latch).delta, 9);
  });
});
