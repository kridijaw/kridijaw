import { describe, expect, it } from "vitest";
import { WALKERS } from "./chick-side.ts";
import { type RoamLayout, roamStyle, SLOT, stages } from "./pet-roam.ts";
import { CYCLE, GAITS, type Gait, type Pause, type Script, script } from "./pet-script.ts";

const LAYOUTS: RoamLayout[] = ["wide", "narrow"];
const CASES = WALKERS.flatMap((mood) => LAYOUTS.map((layout) => ({ mood, layout })));
const SEEDS = Array.from({ length: 50 }, (_, seed) => seed);

function acts(kind: Pause["kind"], spans: Pause["spans"]): Script {
  return {
    mood: "content",
    cycle: CYCLE,
    beats: [
      { kind: "walk", start: 0, end: 1200, from: 0, to: 4 },
      { kind, start: 1200, end: 3000, at: 4, spans },
      { kind: "walk", start: 3000, end: 4200, from: 4, to: 0 },
      { kind: "rest", start: 4200, end: CYCLE, at: 0, spans: [] },
    ],
    pats: [],
  };
}

const PECK = acts("peck", [
  [1650, 1800],
  [2100, 2250],
]);

describe("stages", () => {
  it.each(CASES)("follow the script of $mood on $layout", ({ mood, layout }) => {
    const far = (mood === "tired" ? 12 : 23) * SLOT[layout];
    for (const seed of SEEDS) {
      const list = stages(script(mood, seed), layout);
      expect(list[0].start).toBe(0);
      expect(list.at(-1)).toMatchObject({ end: CYCLE, view: "front", to: list[0].from });
      for (const [i, { start, end, view, from, to, faces }] of list.entries()) {
        if (i > 0) expect(start).toBe(list[i - 1].end);
        if (i > 0) expect(from).toBe(list[i - 1].to);
        expect(end).toBeGreaterThan(start);
        for (const place of [from, to]) {
          expect(place % 8).toBe(0);
          expect(place).toBeGreaterThanOrEqual(0);
          expect(place).toBeLessThanOrEqual(far);
        }
        const gait = GAITS[mood][view as Gait];
        expect(from !== to).toBe(gait !== undefined);
        if (!gait) continue;
        expect(end - start).toBe((Math.abs(to - from) / 8) * gait.frame);
        expect(start % (gait.frame * 2)).toBe(0);
        expect(faces).toBe(Math.sign(to - from));
      }
    }
  });

  it.each(WALKERS)("show the same pauses of %s on both layouts", (mood) => {
    for (const seed of SEEDS) {
      const acts = script(mood, seed);
      const [wide, narrow] = LAYOUTS.map((layout) => stages(acts, layout));
      expect(narrow).toHaveLength(wide.length);
      for (const [i, stage] of wide.entries()) {
        expect(narrow[i].to).toBe(stage.to / 2);
        if (stage.from !== stage.to) continue;
        const middle = (stage.start + stage.end) / 2;
        const same = narrow.find(({ start, end }) => start <= middle && middle < end);
        expect(same).toMatchObject({ view: stage.view, faces: stage.faces });
      }
    }
  });
});

describe("roamStyle", () => {
  it("prints the wide script", () => {
    const { wide } = roamStyle(PECK);
    for (const line of [
      ".roam{animation:roam 180000ms step-end infinite}",
      "@keyframes roam{0%{transform:translateX(0);animation-timing-function:steps(8)}0.6667%{transform:translateX(64px)}1.6667%{transform:translateX(64px);animation-timing-function:steps(8)}2.3333%,100%{transform:translateX(0)}}",
      "@keyframes front{0%{opacity:0}2.3333%,100%{opacity:1}}",
      "@keyframes walk{0%{opacity:1}0.6667%{opacity:0}1.6667%{opacity:1}2.3333%,100%{opacity:0}}",
      "@keyframes stand{0%{opacity:0}0.6667%{opacity:1}0.9167%{opacity:0}1%{opacity:1}1.1667%{opacity:0}1.25%{opacity:1}1.6667%,100%{opacity:0}}",
      "@keyframes bow{0%{opacity:0}0.9167%{opacity:1}1%{opacity:0}1.1667%{opacity:1}1.25%,100%{opacity:0}}",
      "@keyframes turn{0%{transform:scaleX(1)}1.6667%,100%{transform:scaleX(-1)}}",
      ".walk .gait{animation:gait 300ms step-end infinite}",
      "50%{transform:translateY(-4px)}",
    ]) {
      expect(wide).toContain(line);
    }
  });

  it("swaps in the narrow script by name", () => {
    const { narrow } = roamStyle(PECK);
    for (const line of [
      ".roam{animation-name:roamnarrow}",
      "@keyframes roamnarrow{0%{transform:translateX(0);animation-timing-function:steps(4)}0.3333%{transform:translateX(32px)}1.6667%{transform:translateX(32px);animation-timing-function:steps(4)}2%,100%{transform:translateX(0)}}",
      "@keyframes frontnarrow{0%{opacity:0}2%,100%{opacity:1}}",
    ]) {
      expect(narrow).toContain(line);
    }
  });

  it("mirrors the chick for a look back", () => {
    expect(roamStyle(acts("look", [[1650, 2550]])).wide).toContain(
      "@keyframes turn{0%{transform:scaleX(1)}0.9167%{transform:scaleX(-1)}1.4167%{transform:scaleX(1)}1.6667%,100%{transform:scaleX(-1)}}",
    );
  });

  it.each(WALKERS)("renames every loop of %s when narrow, so all restart together", (mood) => {
    for (const seed of SEEDS) {
      const { still, wide, narrow } = roamStyle(script(mood, seed));
      expect(still).not.toContain("animation");
      const loops = [...wide.matchAll(/^(\.[\w .]+)\{animation:(\w+) /gm)];
      expect(loops).toHaveLength(wide.split("{animation:").length - 1);
      for (const [, selector, name] of loops) {
        expect(narrow).toContain(`${selector}{animation-name:${name}narrow}`);
        expect(narrow).toContain(`@keyframes ${name}narrow{`);
      }
    }
  });

  it.each(WALKERS)("keeps the keys of %s in order and their names plain", (mood) => {
    for (const seed of SEEDS) {
      const { wide, narrow } = roamStyle(script(mood, seed));
      const css = `${wide}\n${narrow}`;
      const blocks = [...css.matchAll(/^@keyframes ([^{]+)\{(.*)\}$/gm)];
      expect(blocks).toHaveLength(css.split("@keyframes ").length - 1);
      for (const [, name, body] of blocks) {
        expect(name).toMatch(/^\w+$/);
        const keys = [...body.matchAll(/([^{}]+)\{/g)].map(([, key]) => key);
        // A gait's two frames share their first key with the end of the loop.
        if (keys[0] === "0%,100%") {
          expect(keys).toEqual(["0%,100%", "50%"]);
          continue;
        }
        expect(keys[0]).toBe("0%");
        expect(keys.at(-1)).toMatch(/100%$/);
        const at = keys.flatMap((key) => key.split(",")).map(Number.parseFloat);
        expect(at).toEqual(at.toSorted((a, b) => a - b));
      }
    }
  });

  it("steps every gait of happy on its own time", () => {
    const { wide } = roamStyle(script("happy", 1));
    for (const line of [
      ".skip .bounce{animation:bounce 240ms step-end infinite}\n@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}",
      ".dash .gait{animation:dashgait 100ms step-end infinite}",
      ".walk .gait{animation:gait 200ms step-end infinite}\n@keyframes gait{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}",
    ]) {
      expect(wide).toContain(line);
    }
  });
});
