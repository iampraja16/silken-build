/// <reference types="node" />
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { drip } from "./dripNoise.ts";

describe("drip", () => {
  it("stays in 0..1, also left of column zero", () => {
    for (let column = -900; column < 900; column += 7) {
      const value = drip(column);
      assert.ok(value >= 0 && value <= 1, `${column}: ${value}`);
    }
  });

  it("is smooth: neighbouring columns share a length", () => {
    for (let column = 0; column < 300; column++) {
      assert.ok(Math.abs(drip(column + 1) - drip(column)) <= 0.51);
    }
  });

  it("is deterministic", () => {
    assert.equal(drip(41), drip(41));
  });
});
