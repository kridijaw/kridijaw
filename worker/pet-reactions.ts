import { MOUTH } from "./chick.ts";
import { facing, paintAll } from "./chick-poses.ts";
import {
  DOWN,
  FAINT,
  HIDDEN,
  HOP,
  held,
  type Key,
  LEVEL,
  type Motion,
  once,
  patOnce,
  SHOWN,
  type Span,
  UP,
} from "./pet-card.ts";
import type { Action, Mood } from "./pet-state.ts";
import { at, paint } from "./pixels.ts";

export const PECKS = [400, 700, 1000];
export const GULPS = [270, 420, 570];
const CROUCH_AT = 750;
const JUMP_AT = CROUCH_AT + 180;
const JITTERS = [1250, 1370, 1490];
export const CUT_MS = 90;
export const LAND_MS = 240;

const LETTERS = [
  { x: 143, y: 46, size: 33, from: 1000 },
  { x: 162, y: 24, size: 22, from: 1180 },
  { x: 176, y: 8, size: 11, from: 1360 },
];

// Times in ms, frequencies in Hz. For noise, the frequencies are the centre of its band.
export type Tone = {
  at: number;
  ms: number;
  wave: "triangle" | "pulse12" | "pulse25" | "noise";
  from: number;
  to?: number;
  gain: number;
  attack?: number;
};

function peep(at: number, from: number, to: number, gain: number, ms = 70): Tone {
  return { at, ms, wave: "triangle", from, to, gain, attack: 12 };
}

export const REACTIONS: Record<Action, { ms: number; tones: Tone[]; asleep?: Tone[] }> = {
  feed: {
    ms: 1600,
    tones: [
      ...PECKS.map((at): Tone => ({ at, ms: 60, wave: "noise", from: 2600, to: 1100, gain: 2 })),
      ...PECKS.map(
        (at, i): Tone => ({
          at,
          ms: 50,
          wave: "pulse25",
          from: 520 + 60 * i,
          to: 260 + 30 * i,
          gain: 0.9,
        }),
      ),
      { at: 1220, ms: 100, wave: "triangle", from: 620, to: 240, gain: 0.7 },
      { at: 1320, ms: 90, wave: "triangle", from: 320, to: 800, gain: 0.8 },
      peep(1450, 2300, 3200, 0.5, 90),
    ],
  },
  pat: {
    ms: 1300,
    tones: [
      peep(0, 2000, 2900, 0.6),
      peep(100, 2200, 3200, 0.6),
      peep(200, 2400, 3500, 0.6, 110),
      peep(620, 2200, 3100, 0.35),
      peep(720, 2400, 3400, 0.35, 110),
    ],
  },
  coffee: {
    ms: 1600,
    tones: [
      ...GULPS.map(
        (at, i): Tone => ({
          at,
          ms: 90,
          wave: "noise",
          from: 900 + 150 * i,
          to: 2200 + 300 * i,
          gain: 1,
          attack: 50,
        }),
      ),
      { at: 680, ms: 90, wave: "triangle", from: 560, to: 240, gain: 0.8 },
      { at: JUMP_AT, ms: 160, wave: "pulse25", from: 330, to: 1100, gain: 0.5 },
      peep(JUMP_AT + 20, 1900, 3800, 0.6, 150),
      ...JITTERS.map(
        (at, i): Tone => ({ at, ms: 60, wave: "pulse12", from: 1400 + 150 * i, gain: 0.9 }),
      ),
    ],
  },
  sleep: {
    ms: 1600,
    tones: [
      { at: 100, ms: 400, wave: "triangle", from: 1900, to: 700, gain: 0.35, attack: 120 },
      { at: 600, ms: 240, wave: "triangle", from: 659, gain: 0.4 },
      { at: 780, ms: 240, wave: "triangle", from: 523, gain: 0.45 },
      { at: 960, ms: 280, wave: "triangle", from: 392, gain: 0.55 },
      ...LETTERS.map(
        ({ from }, i): Tone => ({
          at: from,
          ms: 170,
          wave: "noise",
          from: 500,
          to: 900,
          gain: 2 - 0.4 * i,
          attack: 90,
        }),
      ),
    ],
    asleep: [
      { at: 0, ms: 450, wave: "noise", from: 500, to: 1000, gain: 1.6, attack: 320 },
      { at: 450, ms: 550, wave: "noise", from: 900, to: 400, gain: 1.6, attack: 120 },
    ],
  },
};

// Played as a changed mood lands. The sleep cue already ends in snores.
export const LANDINGS: Record<Mood, Tone[]> = {
  happy: [
    { at: 0, ms: 90, wave: "pulse25", from: 784, gain: 0.5 },
    { at: 80, ms: 160, wave: "pulse25", from: 1047, gain: 0.5 },
  ],
  content: [
    { at: 0, ms: 90, wave: "triangle", from: 659, gain: 0.5 },
    { at: 80, ms: 160, wave: "triangle", from: 784, gain: 0.5 },
  ],
  hungry: [
    { at: 0, ms: 110, wave: "triangle", from: 440, to: 330, gain: 0.7 },
    { at: 130, ms: 160, wave: "triangle", from: 440, to: 294, gain: 0.7 },
  ],
  tired: [{ at: 0, ms: 300, wave: "triangle", from: 587, to: 330, gain: 0.6, attack: 30 }],
  grumpy: [
    { at: 0, ms: 90, wave: "pulse25", from: 370, gain: 0.7 },
    { at: 90, ms: 180, wave: "pulse25", from: 262, gain: 0.7 },
  ],
  asleep: [],
};

const SEED = [".##.", "#du#", "#uu#", ".##."];

const MUG = [".######.", "#cffffc#", "#cccccv#", "#cccccv#", "#ccccvv#", ".######."];
const RAISED_MUG = [".######.", "#cccccc#", "#cccccv#", "#cccccv#", "#vvvvvv#", ".######."];
const HANDLE = ["##.", "..#", "..#", "##."];
const HOLDING = [".####...", "#yyyy#..", "#yyyyy#.", ".#yyyyy#", "..#####."];
const RAISING = ["....###.", "..##yyy#", ".#yyyyy#", "#yyyyy#.", "#yyy##..", ".###...."];

export function props(mood: Mood): string {
  const mouth = MOUTH[mood];
  // The asleep look's eyes reach down to the mug.
  const grip = mood === "asleep" ? mouth + 1 : mouth;
  const seed = paint(at(21, mouth - SEED.length, ...SEED));
  return [
    ...PECKS.map((_, i) => `<g class="prop seed${i}">${seed}</g>`),
    `<g class="prop cup">${paintAll([
      at(27, mouth + 3, ...HANDLE),
      at(19, mouth + 3, ...MUG),
      ...facing(12, mouth + 4, HOLDING),
    ])}</g>`,
    `<g class="prop sip">${paintAll([
      at(19, mouth, ...RAISED_MUG),
      ...facing(12, grip + 3, RAISING),
      at(27, grip, ...HANDLE),
    ])}</g>`,
    ...LETTERS.map(
      ({ x, y, size }, i) =>
        `<text class="prop snore${i}" x="${x}" y="${y}" font-size="${size}" fill="currentColor">z</text>`,
    ),
  ].join("\n");
}

// Takes its keys in ms and lasts until the last one.
function motion(
  selector: string,
  name: string,
  keys: Key[],
  delay = 0,
  ease = "ease-in-out",
): Motion {
  const ms = keys[keys.length - 1][0];
  return {
    selector,
    name,
    ms,
    ease,
    delay,
    keys: keys.map(([time, style, easing]): Key => [(time / ms) * 100, style, easing]),
  };
}

function shown(selector: string, name: string, spans: Span[], delay?: number): Motion {
  return motion(selector, name, held(spans, HIDDEN, SHOWN), delay, "step-end");
}

function hidden(selector: string, name: string, spans: Span[], delay?: number): Motion {
  return motion(selector, name, held(spans, SHOWN, HIDDEN), delay, "step-end");
}

const ALOFT = "transform:translateY(-104px)";
const GAPES = PECKS.map((peck): Span => [peck - 130, peck]);
const CHOMPS = PECKS.map((peck): Span => [peck, peck + 110]);
const BITES = PECKS.map((peck): Span => [peck - 130, peck + 110]);

const FEED: Motion[] = [
  ...PECKS.map((peck, i) =>
    motion(`.seed${i}`, `seed${i}`, [
      [0, `${ALOFT};${HIDDEN}`, "step-end"],
      [peck - 300, `${ALOFT};${SHOWN}`, "cubic-bezier(.55,0,1,.45)"],
      [peck - 50, `${LEVEL};${SHOWN}`, "step-end"],
      [peck, `${LEVEL};${HIDDEN}`],
    ]),
  ),
  motion(
    ".tilt",
    "reach",
    [
      [0, LEVEL],
      ...PECKS.flatMap((peck): Key[] => [
        [peck - 130, DOWN],
        [peck - 40, UP],
        [peck + 80, LEVEL],
      ]),
    ],
    0,
    "step-end",
  ),
  motion(
    ".strand",
    "bob",
    [
      [0, LEVEL],
      ...PECKS.flatMap((peck): Key[] => [
        [peck - 40, DOWN],
        [peck + 20, LEVEL],
        [peck + 80, UP],
        [peck + 140, LEVEL],
      ]),
    ],
    0,
    "step-end",
  ),
  shown(".gape", "gape", GAPES),
  shown(".chomp", "chomp", CHOMPS),
  hidden(".rest", "bite", BITES),
  motion(".look", "track", held([[100, 1000]], LEVEL, UP), 0, "step-end"),
  motion(
    ".hop",
    "gulp",
    [
      [0, "transform:scale(1,1)"],
      [120, "transform:scale(1.06,.92)"],
      [240, "transform:scale(.98,1.03)"],
      [360, "transform:scale(1,1)"],
    ],
    1200,
  ),
];

const [CROUCH, LAUNCH, FALL, , , SETTLE] = HOP.map((key) => key[5]);

const COFFEE: Motion[] = [
  motion(
    ".cup",
    "cup",
    [
      [0, `${DOWN};${HIDDEN}`],
      [50, `${DOWN};${SHOWN}`],
      [100, `${LEVEL};${SHOWN}`],
      [220, `${LEVEL};${HIDDEN}`],
      [660, `${LEVEL};${SHOWN}`],
      [750, `${DOWN};${SHOWN}`],
      [800, `${DOWN};${HIDDEN}`],
    ],
    0,
    "step-end",
  ),
  motion(
    ".sip",
    "sip",
    [
      [0, `${LEVEL};${HIDDEN}`],
      [220, `${LEVEL};${SHOWN}`],
      ...GULPS.flatMap((gulp): Key[] => [
        [gulp, `${UP};${SHOWN}`],
        [gulp + 75, `${LEVEL};${SHOWN}`],
      ]),
      [660, `${LEVEL};${HIDDEN}`],
    ],
    0,
    "step-end",
  ),
  motion(
    ".tilt",
    "swig",
    [
      ...held(
        GULPS.map((gulp): Span => [gulp, gulp + 75]),
        LEVEL,
        UP,
      ),
      ...JITTERS.flatMap((time): Key[] => [
        [time, "transform:translateX(4px)"],
        [time + 60, "transform:translateX(0)"],
      ]),
    ],
    0,
    "step-end",
  ),
  shown(".shut", "savor", [[220, JUMP_AT]]),
  shown(".wide", "stare", [[JUMP_AT, 1600]]),
  hidden(".open", "perk", [[220, 1600]]),
  hidden(".arc", "wake", [[JUMP_AT, 1600]]),
  hidden(".z", "rouse", [[JUMP_AT, 1600]]),
  motion(
    ".hop",
    "jolt",
    [
      [0, "transform:scale(1,1)", CROUCH],
      [180, "transform:scale(1.07,.92)", LAUNCH],
      [300, "transform:translateY(-14px) scale(.95,1.08)", FALL],
      [420, "transform:translateY(0) scale(1.08,.92)", SETTLE],
      [520, "transform:scale(1,1)"],
    ],
    CROUCH_AT,
  ),
  motion(
    ".shadow",
    "shade",
    [
      [0, `transform:scale(1,1);opacity:${FAINT}`, CROUCH],
      [180, `transform:scale(1.07,1);opacity:${FAINT}`, LAUNCH],
      [300, "transform:scale(.8,.85);opacity:.15", FALL],
      [420, `transform:scale(1.08,1);opacity:${FAINT}`, SETTLE],
      [520, `transform:scale(1,1);opacity:${FAINT}`],
    ],
    CROUCH_AT,
  ),
  motion(
    ".whip",
    "frizz",
    [
      [0, "transform:rotate(0deg)"],
      [120, "transform:rotate(-10deg)"],
      [240, "transform:rotate(12deg)"],
      [330, "transform:rotate(-6deg)"],
      [420, "transform:rotate(0deg)"],
    ],
    JUMP_AT,
  ),
  ...[
    { side: "l", turn: 1 },
    { side: "r", turn: -1 },
  ].map(({ side, turn }) =>
    motion(`.wing.${side}`, `start${side}`, [
      [0, `transform:rotate(0deg);${SHOWN}`, "step-end"],
      [50, `transform:rotate(0deg);${HIDDEN}`, "step-end"],
      [800, `transform:rotate(0deg);${SHOWN}`],
      [JUMP_AT, `transform:rotate(0deg);${SHOWN}`],
      [JUMP_AT + 100, `transform:rotate(${30 * turn}deg);${SHOWN}`],
      [JUMP_AT + 240, `transform:rotate(${-8 * turn}deg);${SHOWN}`],
      [JUMP_AT + 340, `transform:rotate(0deg);${SHOWN}`],
    ]),
  ),
];

const AWAKE = ".chick:not(.asleep)";
const YAWN: Span[] = [[100, 500]];
const SINK: Key[] = [
  [0, LEVEL],
  [100, UP],
  [500, LEVEL],
  [600, DOWN],
  [780, "transform:translateY(8px)"],
];

const SLEEP: Motion[] = [
  // These marks sit where the letters appear.
  motion(".vein", "hush-vein", [[300, HIDDEN]]),
  // Gone from the start: once its loop is replaced, the content look's still note would show and fade.
  motion(".note", "hush-note", [
    [0, HIDDEN],
    [300, HIDDEN],
  ]),
  shown(`${AWAKE} .gape`, "yawn", YAWN),
  hidden(`${AWAKE} .rest`, "part", YAWN),
  motion(
    `${AWAKE} .shut`,
    "close",
    [
      [0, HIDDEN],
      [100, SHOWN],
    ],
    0,
    "step-end",
  ),
  motion(
    `${AWAKE} .open`,
    "drowse",
    [
      [0, SHOWN],
      [100, HIDDEN],
    ],
    0,
    "step-end",
  ),
  motion(`${AWAKE} .tilt`, "sink", [...SINK, [960, "transform:translateY(12px)"]], 0, "step-end"),
  // The tired look already sinks a row.
  motion(".chick.tired .tilt", "sink-tired", SINK, 0, "step-end"),
  motion(
    `${AWAKE} .foot`,
    "tuck",
    [
      [0, SHOWN],
      [960, HIDDEN],
    ],
    0,
    "step-end",
  ),
  ...[
    { side: "l", x: 4 },
    { side: "r", x: -4 },
  ].map(({ side, x }) =>
    motion(
      `${AWAKE}:not(.tired) .wing.${side}`,
      `fold-${side}`,
      [
        [0, "transform:translate(0,0)"],
        [780, `transform:translate(${x}px,4px)`],
      ],
      0,
      "step-end",
    ),
  ),
  motion(
    `${AWAKE} .shadow`,
    "spread",
    [
      [0, "transform:scale(1,1)"],
      [960, "transform:scale(1.3,1)"],
    ],
    0,
    "step-end",
  ),
  ...LETTERS.map(({ from }, i) =>
    motion(
      `${AWAKE} .snore${i}`,
      `snore${i}`,
      [
        [0, "transform:translate(-3px,4px);opacity:0"],
        [120, "transform:translate(0,0);opacity:1"],
      ],
      from,
    ),
  ),
  motion(".chick.asleep .hop", "sigh", [
    [0, "transform:scale(1,1)"],
    [450, "transform:scale(1.04,.95)"],
    [900, "transform:scale(1,1)"],
  ]),
];

const SQUASHED = "transform:scale(1.1,.88)";

const CUT: Motion = {
  selector: ".hop",
  name: "cut",
  ms: CUT_MS,
  ease: "ease-in",
  keys: [
    [0, "transform:scale(1,1)"],
    [100, SQUASHED],
  ],
};

const LAND: Motion[] = [
  {
    selector: ".hop",
    name: "land",
    ms: LAND_MS,
    ease: "ease-out",
    keys: [
      [0, SQUASHED],
      [45, "transform:scale(.96,1.05)"],
      [100, "transform:scale(1,1)"],
    ],
  },
  {
    selector: ".mood",
    name: "word",
    ms: 160,
    ease: "step-end",
    keys: [
      [0, UP],
      [50, LEVEL],
    ],
  },
];

function play(action: Action, motions: Motion[]): string {
  return motions.map((each) => once(`#pet.react-${action}`, each)).join("\n");
}

export function reactionStyle(): string {
  return `.prop{opacity:0;transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion:no-preference){
#pet:is(.react-feed,.react-pat,.react-coffee,.react-sleep) :is(.lean,.breath){animation-play-state:paused}
#pet:is(.react-feed,.react-pat,.react-coffee,.react-sleep) .alt{opacity:0!important}
#pet:is(.react-feed,.react-pat,.react-coffee,.react-sleep) :is(.upright,.face,.left,.right,.feet){opacity:1!important}
#pet:is(.react-feed,.react-pat,.react-coffee,.react-sleep) :is(.leap,.duck){transform:none!important}
${play("feed", FEED)}
${patOnce("#pet.react-pat")}
${play("coffee", COFFEE)}
${play("sleep", SLEEP)}
${once("#pet.cut", CUT)}
${LAND.map((each) => once("#pet.land", each)).join("\n")}
}`;
}
