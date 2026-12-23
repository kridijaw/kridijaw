import { describe, expect, it } from "vitest";
import { WALKERS, type Walker } from "./chick-side.ts";
import { PAT_LEAD } from "./pet-card.ts";
import { type RoamLayout, roamStyle, route, walks } from "./pet-roam.ts";

const LAYOUTS: RoamLayout[] = ["wide", "narrow"];
const CASES = WALKERS.flatMap((mood) => LAYOUTS.map((layout) => ({ mood, layout })));

function styleOf(mood: Walker) {
  const style = roamStyle(mood);
  if (!style) throw new Error(`${mood} does not walk`);
  return style;
}

describe("walks", () => {
  it.each(CASES)("takes $mood out and home again on $layout", ({ mood, layout }) => {
    const list = walks(mood, layout);
    const { frame } = route(mood);
    expect(list[0]).toMatchObject({ from: 0, start: 0 });
    expect(list.at(-1)?.to).toBe(0);
    for (const [i, walk] of list.entries()) {
      if (i > 0) expect(walk.from).toBe(list[i - 1].to);
      expect(walk.start % (frame * 2)).toBe(0);
      expect(walk.frames * 8).toBe(Math.abs(walk.to - walk.from));
    }
    const furthest = Math.max(...list.map((walk) => walk.to));
    const [near, far] = layout === "wide" ? [192, 384] : [96, 184];
    expect(furthest).toBe(mood === "tired" ? near : far);
  });

  it.each<[Walker, RoamLayout, [number, number][]]>([
    [
      "content",
      "wide",
      [
        [0, 3600],
        [15000, 18600],
        [30000, 37200],
      ],
    ],
    [
      "content",
      "narrow",
      [
        [0, 1800],
        [13200, 14850],
        [26400, 29850],
      ],
    ],
    [
      "happy",
      "wide",
      [
        [0, 4800],
        [12000, 16800],
        [34800, 37200],
        [44800, 47200],
      ],
    ],
    [
      "hungry",
      "wide",
      [
        [0, 3600],
        [9000, 12600],
        [18000, 25200],
      ],
    ],
    [
      "tired",
      "wide",
      [
        [0, 7200],
        [22200, 29400],
      ],
    ],
    [
      "tired",
      "narrow",
      [
        [0, 3600],
        [18600, 22200],
      ],
    ],
  ])("times %s on %s", (mood, layout, times) => {
    expect(walks(mood, layout).map(({ start, end }) => [start, end])).toEqual(times);
  });

  it.each(LAYOUTS)("is home before the pat on %s", (layout) => {
    for (const mood of ["happy", "content"] as const) {
      expect(walks(mood, layout).at(-1)?.end).toBeLessThanOrEqual(60000 - PAT_LEAD);
    }
  });
});

describe("roamStyle", () => {
  it("leaves grumpy and asleep at home", () => {
    expect(roamStyle("grumpy")).toBeNull();
    expect(roamStyle("asleep")).toBeNull();
  });

  it("prints the wide route", () => {
    const { wide } = styleOf("content");
    for (const line of [
      ".roam{animation:roam 60000ms step-end infinite}",
      "@keyframes roam{0%{transform:translateX(0);animation-timing-function:steps(24)}6%{transform:translateX(192px)}25%{transform:translateX(192px);animation-timing-function:steps(24)}31%{transform:translateX(384px)}50%{transform:translateX(384px);animation-timing-function:steps(48)}62%,100%{transform:translateX(0)}}",
      "@keyframes front{0%{opacity:0}6%{opacity:1}25%{opacity:0}31%{opacity:1}50%{opacity:0}62%,100%{opacity:1}}",
      "@keyframes turn{0%{transform:scaleX(1)}25%{transform:scaleX(1)}50%,100%{transform:scaleX(-1)}}",
    ]) {
      expect(wide).toContain(line);
    }
  });

  it("swaps in the narrow route by name", () => {
    const { narrow } = styleOf("content");
    expect(narrow).toContain(".roam{animation-name:roamnarrow}");
    expect(narrow).toContain(
      "@keyframes roamnarrow{0%{transform:translateX(0);animation-timing-function:steps(12)}3%{transform:translateX(96px)}",
    );
  });

  it.each(WALKERS)("renames every loop of %s when narrow, so all restart together", (mood) => {
    const { wide, narrow } = styleOf(mood);
    const loops = [...wide.matchAll(/^\.(\w+)\{animation:/gm)].map(([, name]) => name);
    expect(loops).toEqual(["roam", "front", "side", "turn", "stride", "pass", "gait"]);
    for (const name of loops) {
      expect(narrow).toContain(`.${name}{animation-name:${name}narrow}`);
      expect(narrow).toContain(`@keyframes ${name}narrow{`);
    }
  });

  it.each<[Walker, number, number]>([
    ["content", 300, 4],
    ["happy", 200, 8],
    ["tired", 600, 4],
  ])("steps %s every %i ms", (mood, ms, lift) => {
    const { wide } = styleOf(mood);
    expect(wide).toContain(`.gait{animation:gait ${ms}ms step-end infinite}`);
    expect(wide).toContain(`50%{transform:translateY(-${lift}px)}`);
  });

  it.each(WALKERS)("keeps %s still without motion and its names plain", (mood) => {
    const { still, wide, narrow } = styleOf(mood);
    expect(still).not.toContain("animation");
    const names = [...`${wide}\n${narrow}`.matchAll(/@keyframes ([^{]+)\{/g)].map(
      (match) => match[1],
    );
    expect(names).toHaveLength(14);
    for (const name of names) expect(name).toMatch(/^\w+$/);
  });
});
