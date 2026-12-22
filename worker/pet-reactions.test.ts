import { describe, expect, it } from "vitest";
import { poseStyle } from "./pet-card.ts";
import { PECKS, props, REACTIONS, reactionStyle } from "./pet-reactions.ts";
import { ACTIONS, type Mood } from "./pet-state.ts";

const MOODS: Mood[] = ["asleep", "hungry", "tired", "grumpy", "happy", "content"];

function names(css: string): string[] {
  return [...css.matchAll(/@keyframes ([\w-]+)/g)].map((match) => match[1]);
}

describe("REACTIONS", () => {
  it.each(ACTIONS)("keeps the tones of %s within its time and an audible range", (action) => {
    const { ms, tones } = REACTIONS[action];
    expect(tones.length).toBeGreaterThan(0);
    for (const tone of tones) {
      expect(tone.at + tone.ms).toBeLessThanOrEqual(ms);
      for (const hz of [tone.from, tone.to ?? tone.from]) {
        expect(hz).toBeGreaterThanOrEqual(100);
        expect(hz).toBeLessThanOrEqual(4000);
      }
    }
  });

  it("ticks on each peck", () => {
    const starts = REACTIONS.feed.tones.map((tone) => tone.at);
    expect(starts.slice(0, PECKS.length)).toEqual(PECKS);
  });
});

describe("reactionStyle", () => {
  it.each(ACTIONS)("ends every motion of %s within its time", (action) => {
    const rules = [
      ...reactionStyle().matchAll(
        new RegExp(
          `^#pet\\.react-${action} \\.[^{]+\\{animation:[\\w-]+ (\\d+)ms .+ (\\d+)ms both\\}$`,
          "gm",
        ),
      ),
    ];
    expect(rules.length).toBeGreaterThan(0);
    const ends = rules.map(([, ms, delay]) => Number(ms) + Number(delay));
    expect(Math.max(...ends)).toBeLessThanOrEqual(REACTIONS[action].ms);
  });

  it("scopes every animation and keeps it behind the reduced-motion query", () => {
    const [still, motion] = reactionStyle().split("@media (prefers-reduced-motion:no-preference){");
    expect(still).not.toContain("animation");
    const rules = motion.split("\n").filter((line) => line.includes("{animation:"));
    for (const rule of rules) expect(rule).toMatch(/^#pet\.react-(feed|pat|coffee|sleep) /);
    expect(rules).toHaveLength(names(motion).length);
  });

  it("shares no keyframe name with the poses", () => {
    const own = names(reactionStyle());
    expect(new Set(own).size).toBe(own.length);
    const posed = new Set(MOODS.flatMap((mood) => names(poseStyle(mood))));
    expect(own.filter((name) => posed.has(name))).toEqual([]);
  });
});

describe("props", () => {
  it("draws seeds, a cup and three letters on the chick's grid", () => {
    const svg = props();
    expect(svg.match(/class="prop seed\d"/g)).toHaveLength(3);
    expect(svg.match(/class="prop cup"/g)).toHaveLength(1);
    expect(svg.match(/fill="currentColor">z</g)).toHaveLength(3);
    const paths = [...svg.matchAll(/ d="([^"]+)"/g)].map((match) => match[1]);
    expect(paths.length).toBeGreaterThan(3);
    for (const d of paths) {
      expect(d).toMatch(/^(M\d+ \d+h\d+v\d+h-\d+z)+$/);
      for (const [number] of d.matchAll(/\d+/g)) expect(Number(number) % 4).toBe(0);
    }
  });

  it("hides every prop at rest and reuses no pose class", () => {
    const classes = [...props().matchAll(/class="([^"]+)"/g)].map((match) => match[1].split(" "));
    expect(reactionStyle()).toContain(".prop{opacity:0;");
    for (const each of classes) {
      expect(each).toContain("prop");
      for (const name of each) expect(name).not.toMatch(/^(z\d?|note|n\d)$/);
    }
  });
});
