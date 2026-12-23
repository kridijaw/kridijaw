import { describe, expect, it } from "vitest";
import { isWalker, sideChick, WALKERS } from "./chick-side.ts";

const FRONT_CLASSES =
  "hop breath tilt lean wing strand whip eye open shut wide look blush beak rest gape chomp foot vein small big note drool rise drift".split(
    " ",
  );

describe("WALKERS", () => {
  it("leaves out grumpy and asleep", () => {
    expect(WALKERS).toEqual(["happy", "content", "hungry", "tired"]);
    expect(WALKERS.every(isWalker)).toBe(true);
    expect(isWalker("grumpy")).toBe(false);
    expect(isWalker("asleep")).toBe(false);
  });
});

describe("sideChick", () => {
  it.each(WALKERS)("draws %s as pixel runs inside the box", (mood) => {
    const paths = [...sideChick(mood).matchAll(/ d="([^"]*)"/g)].map((match) => match[1]);
    expect(paths.length).toBeGreaterThan(0);
    for (const d of paths) {
      expect(d).toMatch(/^(M\d+ \d+h\d+v\d+h-\d+z)+$/);
      for (const [, x, y, width, height] of d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)/g)) {
        expect(Number(x) + Number(width)).toBeLessThanOrEqual(184);
        expect(Number(y) + Number(height)).toBeLessThanOrEqual(140);
      }
    }
  });

  it.each(WALKERS)("gives %s one of each walk group", (mood) => {
    const svg = sideChick(mood);
    for (const name of ["stride", "pass", "gait"]) {
      expect(svg.split(`<g class="${name}">`)).toHaveLength(2);
    }
  });

  it.each(WALKERS)("keeps the front view's classes off %s", (mood) => {
    const names = [...sideChick(mood).matchAll(/class="([^"]*)"/g)].flatMap((match) =>
      match[1].split(/\s+/),
    );
    expect(names.filter((name) => FRONT_CLASSES.includes(name))).toEqual([]);
  });

  it("draws every walker differently", () => {
    expect(new Set(WALKERS.map(sideChick)).size).toBe(WALKERS.length);
  });

  it.each(WALKERS)("lets the beak of %s pass the outline", (mood) => {
    const ends = [...sideChick(mood).matchAll(/fill="#f58a1f" d="([^"]*)"/g)].flatMap((match) =>
      [...match[1].matchAll(/M(\d+) \d+h(\d+)/g)].map((run) => Number(run[1]) + Number(run[2])),
    );
    expect(Math.max(...ends)).toBeGreaterThan(144);
  });
});
