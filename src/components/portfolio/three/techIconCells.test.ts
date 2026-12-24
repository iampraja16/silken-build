/// <reference types="node" />
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { inkBounds, sampleCells, type Raster } from "./techIconCells.ts";

/** A raster of `size` pixels with one filled rectangle. */
function raster(size: number, rect: [number, number, number, number], rgb = [255, 0, 0]): Raster {
  const data = new Uint8ClampedArray(size * size * 4);
  const [x0, y0, width, height] = rect;
  for (let y = y0; y < y0 + height; y++) {
    for (let x = x0; x < x0 + width; x++) data.set([...rgb, 255], (y * size + x) * 4);
  }
  return { data, size };
}

describe("inkBounds", () => {
  it("measures the ink, not the view box", () => {
    assert.deepEqual(inkBounds(raster(64, [8, 16, 40, 20])), {
      x: 8,
      y: 16,
      width: 40,
      height: 20,
    });
  });

  it("returns null for an empty raster", () => {
    assert.equal(inkBounds(raster(8, [0, 0, 0, 0])), null);
  });
});

describe("sampleCells", () => {
  const source = raster(64, [8, 16, 40, 20]);
  const bounds = { x: 8, y: 16, width: 40, height: 20 };

  it("lays a centred regular grid over the ink", () => {
    const cells = sampleCells(source, bounds, 30, 15, 3);
    assert.equal(cells.length, 10 * 5);
    assert.equal(cells[0].dx, -13.5);
    assert.equal(cells[0].dy, -6);
    assert.equal(cells.at(-1)?.dx, 13.5);
  });

  it("marks the top row 1 side up", () => {
    const cells = sampleCells(source, bounds, 30, 15, 3);
    assert.ok(cells[0].top > (cells.at(-1)?.top ?? 1));
  });

  it("drops cells that are less than half covered", () => {
    const half = raster(64, [0, 0, 64, 64]);
    for (let i = 3; i < half.data.length; i += 4) half.data[i] = 100;
    assert.equal(sampleCells(half, { x: 0, y: 0, width: 64, height: 64 }, 30, 30, 3).length, 0);
  });
});
