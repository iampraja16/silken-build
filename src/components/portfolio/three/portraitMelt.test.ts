/// <reference types="node" />
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { meltAdvance, releaseOrder } from "./portraitMelt.ts";

describe("meltAdvance", () => {
  it("is 0 at rest and the full distance at the end", () => {
    assert.equal(meltAdvance(0), 0);
    assert.ok(Math.abs(meltAdvance(1) - 11.4) < 1e-9);
  });

  it("only moves forwards", () => {
    for (let m = 0; m < 1; m += 0.01) assert.ok(meltAdvance(m + 0.01) > meltAdvance(m));
  });

  it("has grown him to about 1.4x at 0.45", () => {
    assert.ok(Math.abs(12 / (12 - meltAdvance(0.45)) - 1.42) < 0.03);
  });
});

describe("releaseOrder", () => {
  it("runs the shoulders before the eyes", () => {
    assert.ok(releaseOrder(1.2, 1.1, 0.3) < releaseOrder(0.1, 0, 0.3));
  });

  it("stays in 0..1", () => {
    assert.equal(releaseOrder(5, 5, 0), 0);
    assert.equal(releaseOrder(0, 0, 1), 1);
  });
});
