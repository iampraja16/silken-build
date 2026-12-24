/// <reference types="node" />
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ARRIVED_TRAVEL,
  MAX_RATE_PAST_PORTRAIT,
  MAX_STEP_S,
  PORTRAIT_TRAVEL,
  TRAVEL_TIME_CONSTANT_S,
  followTravel,
} from "./travelFollower.ts";

/** Seconds until `until` holds, at a given frame rate. */
function secondsTo(from: number, target: number, fps: number, until: (value: number) => boolean) {
  let value = from;
  for (let frame = 1; frame <= fps * 30; frame++) {
    value = followTravel(value, target, 1 / fps);
    if (until(value)) return frame / fps;
  }
  throw new Error("never got there");
}

describe("followTravel", () => {
  it("takes at least 1.7 s from the melt to the hero", () => {
    const seconds = secondsTo(0.645, 1, 60, (value) => value >= ARRIVED_TRAVEL);
    assert.ok(seconds >= 1.7 && seconds < 2.1, String(seconds));
  });

  it("never exceeds the top speed, in either direction", () => {
    for (const [from, to] of [
      [PORTRAIT_TRAVEL, 1],
      [1, PORTRAIT_TRAVEL],
    ]) {
      const step = Math.abs(followTravel(from, to, 1 / 60) - from);
      assert.ok(step <= MAX_RATE_PAST_PORTRAIT / 60 + 1e-12, String(step));
    }
  });

  it("is a plain exponential ease near the target", () => {
    const next = followTravel(0.5, 0.51, 0.02);
    assert.ok(Math.abs(next - (0.51 - 0.01 * Math.exp(-0.02 / TRAVEL_TIME_CONSTANT_S))) < 1e-12);
  });

  it("is independent of the frame rate", () => {
    const at = (fps: number) => {
      let value = 0.4;
      for (let frame = 0; frame < fps; frame++) value = followTravel(value, 0.9, 1 / fps);
      return value;
    };
    assert.ok(Math.abs(at(30) - at(120)) < 1e-9);
  });

  it("lands exactly on the target", () => {
    for (const target of [0, 0.362, 1]) {
      let value = target === 0 ? 1 : 0;
      for (let frame = 0; frame < 1200; frame++) value = followTravel(value, target, 1 / 60);
      assert.equal(value, target);
    }
  });

  it("clamps the time step, and ignores a negative one", () => {
    assert.equal(followTravel(0.5, 1, 60), followTravel(0.5, 1, MAX_STEP_S));
    assert.equal(followTravel(0.5, 1, -1), 0.5);
  });
});
