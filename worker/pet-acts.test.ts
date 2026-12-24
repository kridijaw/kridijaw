import { describe, expect, it } from "vitest";
import { chick } from "./chick.ts";
import type { Cue, Slot } from "./chick-poses.ts";
import {
  ACTS,
  type ActName,
  actStyle,
  frameClass,
  framesOf,
  lasts,
  REPERTOIRE,
  type Turn,
} from "./pet-acts.ts";
import type { Mood } from "./pet-state.ts";

const MOODS = Object.keys(REPERTOIRE) as Mood[];
const SLOTS: Slot[] = ["face", "left", "right", "hands", "feet", "mark"];

function cues(act: ActName): Cue[] {
  return (ACTS[act] as [number, Cue][]).map(([, cue]) => cue);
}

// Every act of the mood in a row, a second apart.
function parade(mood: Mood): { acts: Turn[]; cycle: number } {
  let now = 1000;
  const acts = REPERTOIRE[mood].map(([act]): Turn => {
    const start = now;
    now += lasts(act) + 1000;
    return { act, start };
  });
  return { acts, cycle: now };
}

describe("REPERTOIRE", () => {
  it("gives every mood at least five acts and leaves none unused", () => {
    for (const mood of MOODS) expect(REPERTOIRE[mood].length).toBeGreaterThanOrEqual(5);
    const used = new Set(MOODS.flatMap((mood) => REPERTOIRE[mood].map(([act]) => act)));
    expect(used).toEqual(new Set(Object.keys(ACTS)));
  });

  it("shares no act between grumpy or asleep and another mood", () => {
    const acts = (moods: Mood[]) => moods.flatMap((mood) => REPERTOIRE[mood].map(([act]) => act));
    const others = acts(["happy", "content", "hungry", "tired"]);
    expect(acts(["grumpy", "asleep"]).filter((act) => others.includes(act))).toEqual([]);
  });
});

describe("ACTS", () => {
  it.each(Object.keys(ACTS) as ActName[])("keeps %s short and its poses readable", (act) => {
    expect(lasts(act)).toBeGreaterThanOrEqual(1500);
    expect(lasts(act)).toBeLessThanOrEqual(6000);
    for (const [ms] of ACTS[act]) expect(ms).toBeGreaterThanOrEqual(80);
  });

  it("keeps the chick inside the card", () => {
    for (const act of Object.keys(ACTS) as ActName[])
      for (const { x = 0, y = 0, up = 0 } of cues(act)) {
        expect(Math.abs(x)).toBeLessThanOrEqual(1);
        expect(y).toBeGreaterThanOrEqual(-1);
        expect(y).toBeLessThanOrEqual(3);
        expect(up).toBeGreaterThanOrEqual(0);
        expect(up).toBeLessThanOrEqual(4);
      }
  });

  it("shows a second tilted face only where the mood has one", () => {
    for (const mood of MOODS) {
      const wants = REPERTOIRE[mood].some(([act]) => cues(act).some(({ other }) => other));
      expect(chick(mood, "#000").includes('class="alt other"')).toBe(wants);
    }
  });
});

describe("actStyle", () => {
  it("shows a frame for its time and its own part again after it", () => {
    const css = actStyle("content", [{ act: "wink", start: 1000 }], 10000);
    expect(css).toContain(".face{animation:face 10000ms step-end infinite}");
    expect(css).toContain("@keyframes face{0%,29.2%,100%{opacity:1}10%{opacity:0}}");
    expect(css).toContain("@keyframes faceWink{0%,20.2%,100%{opacity:0}16%{opacity:1}}");
    expect(css).toContain(
      "@keyframes duck{0%,20.2%,100%{transform:none}16%{transform:translate(0,4px)}}",
    );
    expect(css).not.toContain(".leap{");
  });

  it("takes the wings from the sides while they reach over the body", () => {
    const css = actStyle("hungry", [{ act: "rumble", start: 1000 }], 10000);
    const { left, right } = { left: "@keyframes left{", right: "@keyframes right{" };
    for (const part of [left, right])
      expect(css).toContain(`${part}0%,42%,100%{opacity:1}10%{opacity:0}}`);
  });

  it.each(MOODS)("animates only what the %s chick has", (mood) => {
    const { acts, cycle } = parade(mood);
    const svg = chick(mood, "#000");
    const classes = new Set(
      [...svg.matchAll(/class="([^"]+)"/g)].flatMap((match) => match[1].split(" ")),
    );
    const names = [...actStyle(mood, acts, cycle).matchAll(/@keyframes (\w+)\{/g)].map(
      (match) => match[1],
    );
    expect(names.length).toBeGreaterThan(5);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(classes).toContain(name);
    for (const slot of SLOTS)
      for (const frame of framesOf(mood, slot)) expect(names).toContain(frameClass(slot, frame));
  });

  it("writes nothing without acts", () => {
    for (const mood of MOODS) expect(actStyle(mood, [], 1000)).toBe("");
  });
});
