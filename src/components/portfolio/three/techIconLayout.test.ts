/// <reference types="node" />
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { TECH_ICONS } from "./techIconData.ts";
import { mapX, placeIcon, tableFor, spreadFactor, type Stage } from "./techIconLayout.ts";

const stage = (layout: Stage["layout"], width: number, height: number): Stage => {
  const compact = layout === "compact";
  const head = Math.min((compact ? 0.36 : 0.46) * height, (compact ? 0.82 : 0.66) * width);
  return { layout, width, height, head, eyeY: (compact ? 0.4 : 0.44) * height };
};

const STAGES = [
  stage("desktop", 1440, 900),
  stage("desktop", 1920, 1080),
  stage("desktop", 1024, 768),
  stage("desktop", 768, 1024),
  stage("compact", 390, 844),
  stage("compact", 390, 664),
  stage("compact", 360, 800),
];

describe("TECH_ICONS", () => {
  it("holds 23 marks, each with its own place in both orders", () => {
    assert.equal(TECH_ICONS.length, 23);
    assert.equal(new Set(TECH_ICONS.map((icon) => icon.name)).size, 23);
    assert.equal(new Set(TECH_ICONS.map((icon) => icon.emergeStart)).size, 23);
    assert.equal(new Set(TECH_ICONS.map((icon) => icon.rainOrder)).size, 23);
  });

  it("names exactly the marks of the marquee, which owns the artwork", () => {
    const marquee = readFileSync(new URL("../LogoMarquee.tsx", import.meta.url), "utf8");
    const names = [...marquee.matchAll(/\{ name: "([^"]+)", logo:/g)].map((match) => match[1]);
    assert.deepEqual(TECH_ICONS.map((icon) => icon.name).sort(), names.sort());
  });

  it("finishes every emerge and rain inside its channel", () => {
    for (const icon of TECH_ICONS) {
      assert.ok(icon.emergeStart + 0.26 <= 1 + 1e-9, icon.name);
      assert.ok(icon.rainStart + 0.24 <= 1 + 1e-9, icon.name);
    }
  });
});

describe("tableFor", () => {
  it("picks by layout, then by the room beside the head", () => {
    assert.equal(tableFor(stage("desktop", 1440, 900)), "wide");
    assert.equal(tableFor(stage("desktop", 768, 1024)), "mid");
    assert.equal(tableFor(stage("compact", 390, 844)), "tall");
  });
});

describe("spreadFactor and mapX", () => {
  it("is 1 at the reference size", () => {
    assert.ok(Math.abs(spreadFactor(stage("desktop", 1440, 900)) - 1) < 0.01);
  });

  it("never moves what is attached to the body", () => {
    assert.equal(mapX(0.4, 2), 0.4);
    assert.equal(mapX(-1.45, 2), -2.45);
  });
});

describe("placeIcon", () => {
  it("keeps every mark inside the screen margin", () => {
    for (const at of STAGES) {
      for (const icon of TECH_ICONS) {
        const placed = placeIcon(icon, at, 1);
        const half = placed.size / 2;
        const label = `${icon.name} at ${at.width}x${at.height}`;
        assert.ok(placed.x - half >= 8 - 1e-6 && placed.x + half <= at.width - 8 + 1e-6, label);
        assert.ok(placed.y - half >= 8 - 1e-6 && placed.y + half <= at.height - 8 + 1e-6, label);
      }
    }
  });

  it("never sits under Skip intro on compact screens", () => {
    for (const at of STAGES.filter((s) => s.layout === "compact")) {
      for (const icon of TECH_ICONS) {
        const placed = placeIcon(icon, at, 1);
        const under =
          placed.x + placed.size / 2 > at.width - 120 && placed.y - placed.size / 2 < 64;
        assert.equal(under, false, `${icon.name} at ${at.width}x${at.height}`);
      }
    }
  });

  it("does not pile marks up, also in tall desktop windows", () => {
    const tall = [stage("desktop", 1080, 1920), stage("desktop", 768, 1400)];
    for (const at of [...STAGES, ...tall]) {
      const placed = TECH_ICONS.map((icon) => ({ icon, box: placeIcon(icon, at, 1) }));
      placed.forEach(({ icon, box: a }, i) => {
        for (const { icon: other, box: b } of placed.slice(i + 1)) {
          const x =
            Math.min(a.x + a.size / 2, b.x + b.size / 2) -
            Math.max(a.x - a.size / 2, b.x - b.size / 2);
          const y =
            Math.min(a.y + a.size / 2, b.y + b.size / 2) -
            Math.max(a.y - a.size / 2, b.y - b.size / 2);
          const shared = (Math.max(0, x) * Math.max(0, y)) / Math.min(a.size, b.size) ** 2;
          assert.ok(
            shared < 0.15,
            `${icon.name} and ${other.name}: ${shared} at ${at.width}x${at.height}`,
          );
        }
      });
    }
  });

  it("keeps the ink aspect and the minimum size", () => {
    const placed = placeIcon(TECH_ICONS[0], stage("compact", 360, 640), 4);
    assert.ok(Math.abs(placed.width / placed.height - 4) < 1e-9);
    assert.ok(placed.size >= 28);
  });

  it("exits below the rest position", () => {
    for (const icon of TECH_ICONS) {
      const at = stage("desktop", 1440, 900);
      const placed = placeIcon(icon, at, 1);
      assert.ok(placed.exitY > placed.y, icon.name);
    }
  });
});
