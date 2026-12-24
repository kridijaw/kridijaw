import { describe, expect, it } from "vitest";
import { chick } from "./chick.ts";
import { flip, tilt } from "./chick-poses.ts";
import type { Mood } from "./pet-state.ts";
import { at } from "./pixels.ts";

const MOODS: Mood[] = ["asleep", "hungry", "tired", "grumpy", "happy", "content"];

describe("flip", () => {
  it("mirrors a sprite about the middle of the chick", () => {
    expect(flip(at(4, 7, "#y.", "##."))).toEqual(at(39, 7, ".y#", ".##"));
    expect(flip(flip(at(4, 7, "#y.")))).toEqual(at(4, 7, "#y."));
  });
});

describe("tilt", () => {
  it("moves a part either way without turning it", () => {
    const strand = at(21, 0, "..###.", ".#hhh#", "#hh##.", "#h#...", "#h#...", "#h#...", "###...");
    expect(tilt(strand)).toEqual({ ...strand, x: 17, y: -1 });
    expect(tilt(strand, -1)).toEqual({ ...strand, x: 24, y: 0 });
  });
});

describe("the drawn frames", () => {
  it.each(MOODS)("lie on the grid for %s and near the chick", (mood) => {
    const paths = [...chick(mood, "#000").matchAll(/ d="([^"]*)"/g)].map((match) => match[1]);
    for (const d of paths) {
      expect(d).toMatch(/^(M\d+ -?\d+h\d+v\d+h-\d+z)+$/);
      for (const [, x, y, width] of d.matchAll(/M(\d+) (-?\d+)h(\d+)/g)) {
        expect(Number(x) + Number(width)).toBeLessThanOrEqual(184);
        expect(Number(y)).toBeGreaterThanOrEqual(-4);
        expect(Number(y)).toBeLessThanOrEqual(136);
      }
    }
  });

  it.each(MOODS)("hides every one of %s at rest", (mood) => {
    const svg = chick(mood, "#000");
    const frames = [...svg.matchAll(/<g class="([^"]*)">/g)].map((match) => match[1]);
    const named = frames.filter((name) =>
      /(?:face|left|right|hands|feet|mark)[A-Z]|cocked|other/.test(name),
    );
    expect(named.length).toBeGreaterThan(5);
    for (const name of named) expect(name).toMatch(/^alt /);
  });
});
