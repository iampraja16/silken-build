/// <reference types="node" />
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { gradeInk, toOklch } from "./techIconColor.ts";

const hex = (rgb: readonly number[]) =>
  rgb
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

describe("gradeInk", () => {
  it("lifts black into the portrait's slate", () => {
    const ink = gradeInk(0, 0, 0);
    assert.equal(hex(ink.rgb), "738cb3");
    assert.equal(ink.dark, true);
    assert.ok(Math.abs(ink.tone - 0.45) < 1e-6);
  });

  it("turns white into the portrait's white", () => {
    const ink = gradeInk(1, 1, 1);
    assert.equal(hex(ink.rgb), "f4f5f8");
    assert.ok(Math.abs(ink.tone - 1) < 1e-6);
    assert.equal(ink.dark, false);
  });

  it("keeps the hue of a brand colour and pulls it into one band", () => {
    const sources: [number, number, number][] = [
      [0, 1, 1],
      [0.82, 0, 0],
      [0.19, 0.64, 1],
      [1, 0.83, 0.23],
    ];
    for (const source of sources) {
      const [lightness, chroma, hue] = toOklch(...gradeInk(...source).rgb);
      const [, , sourceHue] = toOklch(...source);
      assert.ok(lightness > 0.58 && lightness < 0.88, `L ${lightness}`);
      assert.ok(chroma <= 0.155, `C ${chroma}`);
      assert.ok(Math.abs(Math.atan2(Math.sin(hue - sourceHue), Math.cos(hue - sourceHue))) < 0.2);
    }
  });
});
