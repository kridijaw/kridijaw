import { describe, expect, it } from "vitest";
import { chick } from "./chick.ts";
import { isWalker, sideChick, VIEWS, WALKERS } from "./chick-side.ts";
import { STRIDE } from "./pet-roam.ts";

const FRONT_CLASSES =
  "alt leap duck upright cocked hop breath tilt lean wing strand whip eye open shut wide look blush beak rest gape chomp foot vein small big note drool rise drift".split(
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

describe("VIEWS", () => {
  it("lets only happy show its back, and every walker waddle", () => {
    expect(WALKERS.filter((mood) => VIEWS[mood].includes("back"))).toEqual(["happy"]);
    expect(WALKERS.filter((mood) => VIEWS[mood].includes("waddle"))).toEqual([...WALKERS]);
  });

  it("lets only content and hungry bow", () => {
    expect(WALKERS.filter((mood) => VIEWS[mood].includes("bow"))).toEqual(["content", "hungry"]);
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

  it.each(WALKERS)("gives %s one group per view", (mood) => {
    const svg = sideChick(mood);
    const count = (name: string) => svg.split(`<g class="${name}">`).length - 1;
    for (const view of ["walk", "dash", "skip", "waddle", "stand", "bow", "back"] as const) {
      expect(count(view)).toBe(VIEWS[mood].includes(view) ? 1 : 0);
    }
    expect(count("turn")).toBe(1);
    expect(svg.match(/<g class="\w+"><path class="shadow"/g)).toHaveLength(VIEWS[mood].length);
    expect(svg.match(/class="shadow"/g)).toHaveLength(VIEWS[mood].length);
    const gaits = VIEWS[mood].filter((view) => view === "walk" || view === "dash");
    expect(count("gait")).toBe(gaits.length);
    for (const name of ["stride", "pass"]) expect(count(name)).toBe(gaits.length + 1);
    expect(count("bounce")).toBe(mood === "happy" ? 1 : 0);
  });

  it.each(WALKERS)(
    "draws the profile of %s once for every view from the side but the bow",
    (mood) => {
      const svg = sideChick(mood);
      expect(svg.split(`id="side-${mood}"`)).toHaveLength(2);
      const upright = VIEWS[mood].filter((view) => !["bow", "waddle", "back"].includes(view));
      expect(svg.split(`<use href="#side-${mood}"/>`)).toHaveLength(upright.length + 1);
    },
  );

  it.each(WALKERS)("borrows only drawings that the front view of %s has", (mood) => {
    const both = `${chick(mood, "#000")}${sideChick(mood)}`;
    const ids = [...both.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, id] of sideChick(mood).matchAll(/href="#([^"]+)"/g)) expect(ids).toContain(id);
  });

  it.each(WALKERS)("keeps the front view's classes off %s", (mood) => {
    const names = [...sideChick(mood).matchAll(/class="([^"]*)"/g)].flatMap((match) =>
      match[1].split(/\s+/),
    );
    expect(names.filter((name) => FRONT_CLASSES.includes(name))).toEqual([]);
  });

  it.each(WALKERS)("waddles %s outside the mirrored group, upright between two leans", (mood) => {
    const [turned, waddle] = sideChick(mood).split('<g class="waddle">');
    expect(turned.trimEnd()).toMatch(/<\/g>\n<defs>.*<\/defs>$/);
    for (const part of ["stride", "pass"]) expect(waddle).toContain(`<g class="${part}">`);
    for (const part of ["heel", "level", "land"])
      expect(waddle.split(`<g class="${part}">`)).toHaveLength(3);
    expect(waddle.match(/matrix\(-1/g)).toHaveLength(1);
    expect(waddle).toContain(`<use href="#ball-${mood}" transform="matrix(-1 0 0 1 184 0)"/>`);
  });

  it.each(WALKERS)("lands each foot of %s where it stands in the next step", (mood) => {
    const waddle = sideChick(mood).split('<g class="waddle">')[1];
    const planted = [...waddle.matchAll(/<\/g><use href="#toes" x="(\d+)"\/>/g)];
    const landed = [
      ...waddle.matchAll(/translate\((\d+) 0\)"><g class="land"><use href="#foot" x="(-?\d+)"/g),
    ];
    const [left, right] = planted.map(([, x]) => Number(x));
    const [ahead, next] = landed.map(([, x, from]) => Number(x) + Number(from));
    expect([ahead, next]).toEqual([right + STRIDE, left + STRIDE]);
  });

  it("sinks only tired in the waddle, as at rest", () => {
    const sunk = WALKERS.filter((mood) =>
      sideChick(mood).split('<g class="waddle">')[1].includes('<g transform="translate(0 4)">'),
    );
    expect(sunk).toEqual(["tired"]);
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
