/// <reference types="node" />
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import vm from "node:vm";

import { INTRO_GATE_SCRIPT, INTRO_SEEN_KEY, isIntroEligible } from "./introGate.ts";

type Input = Parameters<typeof isIntroEligible>[0];

const ELIGIBLE: Input = {
  gated: true,
  pathname: "/",
  hash: "",
  seen: false,
  reducedMotion: false,
  scrollY: 0,
};

const CASES: [string, Partial<Input>, boolean][] = [
  ["fresh visit to the home page", {}, true],
  ["another path", { pathname: "/about" }, false],
  ["deep link with a hash", { hash: "#work" }, false],
  ["already seen", { seen: true }, false],
  ["reduced motion", { reducedMotion: true }, false],
  ["scroll at the tolerance", { scrollY: 8 }, true],
  ["scrolled away", { scrollY: 9 }, false],
];

interface Env {
  storageThrows?: boolean;
  noWebGL?: boolean;
  noMatchMedia?: boolean;
}

function runGate(input: Input, env: Env = {}): Map<string, string> {
  const attributes = new Map<string, string>();
  const document = {
    documentElement: {
      setAttribute: (name: string, value: string) => attributes.set(name, value),
    },
  };
  const window = {
    location: { pathname: input.pathname, hash: input.hash },
    scrollY: input.scrollY,
    WebGLRenderingContext: env.noWebGL ? undefined : function WebGLRenderingContext() {},
    matchMedia: env.noMatchMedia
      ? undefined
      : (query: string) => ({
          matches: query === "(prefers-reduced-motion: reduce)" && input.reducedMotion,
        }),
    get sessionStorage() {
      if (env.storageThrows) throw new Error("SecurityError");
      return { getItem: (key: string) => (input.seen && key === INTRO_SEEN_KEY ? "1" : null) };
    },
  };
  vm.runInNewContext(INTRO_GATE_SCRIPT, { window, document });
  return attributes;
}

describe("intro gate", () => {
  it("uses the agreed session key", () => {
    assert.equal(INTRO_SEEN_KEY, "praja:intro-seen");
  });

  for (const [label, override, expected] of CASES) {
    it(`${label}: ${expected ? "eligible" : "not eligible"}`, () => {
      const input = { ...ELIGIBLE, ...override };
      assert.equal(isIntroEligible(input), expected);
      assert.equal(runGate(input).get("data-intro"), expected ? "pending" : undefined);
    });
  }

  it("never starts without the pre-paint gate, or after its failsafe took over", () => {
    assert.equal(isIntroEligible({ ...ELIGIBLE, gated: false }), false);
  });

  it("does not set pending when storage, WebGL or matchMedia is unavailable", () => {
    for (const env of [{ storageThrows: true }, { noWebGL: true }, { noMatchMedia: true }]) {
      assert.doesNotThrow(() => assert.equal(runGate(ELIGIBLE, env).size, 0));
    }
  });

  it("is safe to inline in a script tag", () => {
    assert.ok(!INTRO_GATE_SCRIPT.includes("</"));
    assert.ok(!/\bimport\b/.test(INTRO_GATE_SCRIPT));
  });
});
