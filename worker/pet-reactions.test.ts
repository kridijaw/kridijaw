import { describe, expect, it } from "vitest";
import { chick, MOUTH } from "./chick.ts";
import { actStyle } from "./pet-acts.ts";
import { poseStyle } from "./pet-card.ts";
import {
  CUT_MS,
  GULPS,
  LAND_MS,
  LANDINGS,
  PECKS,
  props,
  REACTIONS,
  reactionStyle,
  TICK,
} from "./pet-reactions.ts";
import { stay } from "./pet-script.ts";
import { ACTIONS, type Mood } from "./pet-state.ts";
import type { Tone } from "./pet-voice.ts";

const MOODS: Mood[] = ["asleep", "hungry", "tired", "grumpy", "happy", "content"];

function names(css: string): string[] {
  return [...css.matchAll(/@keyframes ([\w-]+)/g)].map((match) => match[1]);
}

describe("REACTIONS", () => {
  const cues: [string, number, Tone[]][] = [
    ...ACTIONS.flatMap((action): [string, number, Tone[]][] => {
      const { ms, tones, asleep } = REACTIONS[action];
      return asleep
        ? [
            [action, ms, tones],
            [`${action} on an asleep chick`, ms, asleep],
          ]
        : [[action, ms, tones]];
    }),
    ...MOODS.filter((mood) => mood !== "asleep").map((mood): [string, number, Tone[]] => [
      `the ${mood} landing`,
      400,
      LANDINGS[mood],
    ]),
    ["a meter step", 70, TICK],
  ];

  it.each(cues)("keeps the tones of %s within its time and an audible range", (_, ms, tones) => {
    expect(tones.length).toBeGreaterThan(0);
    for (const tone of tones) {
      expect(tone.at + tone.ms).toBeLessThanOrEqual(ms);
      for (const hz of tone.pitch) {
        expect(hz).toBeGreaterThanOrEqual(100);
        expect(hz).toBeLessThanOrEqual(6000);
      }
      expect(tone.gain).toBeGreaterThan(0);
      expect((tone.attack ?? 0) + (tone.hold ?? 0)).toBeLessThan(tone.ms);
    }
  });

  it("nibbles on each peck", () => {
    const starts = REACTIONS.feed.tones.map((tone) => tone.at);
    expect(starts).toEqual(expect.arrayContaining(PECKS));
  });

  it("sips on each gulp", () => {
    const starts = REACTIONS.coffee.tones.map((tone) => tone.at);
    expect(starts).toEqual(expect.arrayContaining(GULPS));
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
    for (const rule of rules)
      expect(rule).toMatch(/^#pet\.(react-(feed|pat|coffee|sleep)|cut|land) /);
    expect(rules).toHaveLength(names(motion).length);
  });

  it("cuts and lands a changed mood only behind the reduced-motion query", () => {
    const [still, motion] = reactionStyle().split("@media (prefers-reduced-motion:no-preference){");
    for (const rule of [
      `#pet.cut .hop{animation:cut-once ${CUT_MS}ms ease-in 0ms both}`,
      `#pet.land .hop{animation:land-once ${LAND_MS}ms ease-out 0ms both}`,
      "#pet.land .mood{animation:word-once 160ms step-end 0ms both}",
    ]) {
      expect(still).not.toContain(rule);
      expect(motion).toContain(rule);
    }
  });

  it("pauses the idle loops and leaves them to the poses", () => {
    const [still, motion] = reactionStyle().split("@media (prefers-reduced-motion:no-preference){");
    const pause =
      "#pet:is(.react-feed,.react-pat,.react-coffee,.react-sleep) :is(.lean,.breath){animation-play-state:paused}";
    expect(still).not.toContain(pause);
    expect(motion).toContain(pause);
    expect(motion).not.toMatch(/\.(lean|breath)\b[^{]*\{animation:/);
  });

  it("puts every part that an act moves back in its place", () => {
    const motion = reactionStyle();
    const on = "#pet:is(.react-feed,.react-pat,.react-coffee,.react-sleep)";
    expect(motion).toContain(`${on} .alt{opacity:0!important}`);
    const shown = motion.match(/:is\(([^)]+)\)\{opacity:1!important\}/)?.[1] ?? "";
    const level = motion.match(/:is\(([^)]+)\)\{transform:none!important\}/)?.[1] ?? "";
    const reset = new Set(`${shown},${level}`.split(",").map((part) => part.slice(1)));
    for (const mood of MOODS) {
      const alts = new Set(
        [...chick(mood, "#000").matchAll(/class="alt (\w+)"/g)].map((match) => match[1]),
      );
      const show = stay(mood, 1);
      // These two sit inside a hidden frame, and the vein keeps the sleep reaction's own fade.
      for (const name of names(actStyle(mood, show.acts, show.cycle)))
        if (!["first", "vein"].includes(name)) expect(alts.has(name) || reset.has(name)).toBe(true);
    }
  });

  it("drops each seed onto the beak 50 ms before its peck", () => {
    for (const [i, peck] of PECKS.entries()) {
      const css = reactionStyle();
      expect(css).toContain(
        `#pet.react-feed .seed${i}{animation:seed${i}-once ${peck}ms ease-in-out 0ms both}`,
      );
      const frames = css.match(new RegExp(`@keyframes seed${i}-once\\{(.+)\\}`))?.[1] ?? "";
      const keys = [...frames.matchAll(/([\d.]+)%\{([^}]*)\}/g)].map(([, at, style]) => ({
        ms: Math.round((Number(at) / 100) * peck),
        style,
      }));
      expect(keys.map((key) => key.ms)).toEqual([0, peck - 300, peck - 50, peck]);
      expect(keys[1].style).toContain("transform:translateY(-104px);opacity:1");
      expect(keys[2].style).toContain("transform:translateY(0);opacity:1");
      expect(keys[3].style).toContain("transform:translateY(0);opacity:0");
    }
  });

  it("hides the wings at the sides while the drawn ones hold the mug", () => {
    const css = reactionStyle();
    const keys = (name: string, ms: number) =>
      [
        ...(css.match(new RegExp(`@keyframes ${name}-once\\{(.+)\\}`))?.[1] ?? "").matchAll(
          /([\d.]+)%\{[^}]*opacity:(\d)/g,
        ),
      ].map(([, at, opacity]) => ({ ms: Math.round((Number(at) / 100) * ms), opacity }));
    const mug = keys("cup", 800);
    expect([mug[1], mug[mug.length - 1]]).toEqual([
      { ms: 50, opacity: "1" },
      { ms: 800, opacity: "0" },
    ]);
    for (const side of ["l", "r"])
      expect(keys(`start${side}`, 1270).slice(0, 3)).toEqual([
        { ms: 0, opacity: "1" },
        { ms: 50, opacity: "0" },
        { ms: 800, opacity: "1" },
      ]);
  });

  it("shares no keyframe name with the poses", () => {
    const own = names(reactionStyle());
    expect(new Set(own).size).toBe(own.length);
    const posed = new Set(MOODS.flatMap((mood) => names(poseStyle(mood, stay(mood, 1)))));
    expect(own.filter((name) => posed.has(name))).toEqual([]);
  });
});

describe("props", () => {
  it.each(MOODS)("draws the %s look's seeds, mugs and letters on the chick's grid", (mood) => {
    const svg = props(mood);
    expect(svg.match(/class="prop seed\d"/g)).toHaveLength(3);
    expect(svg.match(/class="prop cup"/g)).toHaveLength(1);
    expect(svg.match(/class="prop sip"/g)).toHaveLength(1);
    expect(Number(svg.match(/class="prop seed0"><path[^>]* d="M\d+ (\d+)/)?.[1])).toBe(
      (MOUTH[mood] - 4) * 4,
    );
    expect(svg.match(/fill="currentColor">z</g)).toHaveLength(3);
    const paths = [...svg.matchAll(/ d="([^"]+)"/g)].map((match) => match[1]);
    expect(paths.length).toBeGreaterThan(3);
    for (const d of paths) {
      expect(d).toMatch(/^(M\d+ \d+h\d+v\d+h-\d+z)+$/);
      for (const [number] of d.matchAll(/\d+/g)) expect(Number(number) % 4).toBe(0);
    }
  });

  it("hides every prop at rest and reuses no pose class", () => {
    const classes = [...props("content").matchAll(/class="([^"]+)"/g)].map((match) =>
      match[1].split(" "),
    );
    expect(reactionStyle()).toContain(".prop{opacity:0;");
    for (const each of classes) {
      expect(each).toContain("prop");
      for (const name of each) expect(name).not.toMatch(/^(z\d?|note|n\d)$/);
    }
  });
});
