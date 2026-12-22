import { at, MOUTH, paint } from "./chick.ts";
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

export const PECKS = [400, 700, 1000];
export const CUT_MS = 90;
export const LAND_MS = 240;

// Times in ms, frequencies in Hz.
export type Tone = {
  at: number;
  ms: number;
  wave: "square" | "triangle" | "sawtooth";
  from: number;
  to?: number;
};

export const REACTIONS: Record<Action, { ms: number; tones: Tone[] }> = {
  feed: {
    ms: 1600,
    tones: [
      ...PECKS.map((at): Tone => ({ at, ms: 40, wave: "square", from: 1200 })),
      { at: 1250, ms: 120, wave: "square", from: 660, to: 990 },
    ],
  },
  pat: {
    ms: 1300,
    tones: [
      { at: 0, ms: 80, wave: "square", from: 880 },
      { at: 90, ms: 110, wave: "square", from: 1320 },
    ],
  },
  coffee: {
    ms: 1600,
    tones: [
      { at: 150, ms: 350, wave: "sawtooth", from: 500, to: 250 },
      { at: 700, ms: 60, wave: "square", from: 523 },
      { at: 760, ms: 60, wave: "square", from: 659 },
      { at: 820, ms: 60, wave: "square", from: 784 },
      { at: 880, ms: 60, wave: "square", from: 1047 },
    ],
  },
  sleep: {
    ms: 1600,
    tones: [
      { at: 0, ms: 260, wave: "triangle", from: 659 },
      { at: 300, ms: 260, wave: "triangle", from: 523 },
      { at: 600, ms: 260, wave: "triangle", from: 392 },
    ],
  },
};

const SEED = [".##.", "#gg#", ".##."];

const CUP = ["#######..", "#kkkkk###", "#ccccc#.#", "#ccccc###", "#ccccc#..", ".#####..."];

const LEANING_CUP = [
  "#######....",
  "#kkkkk###..",
  ".#ccccc#.#.",
  ".#ccccc###.",
  "..#ccccc#..",
  "...#####...",
];

const LETTERS = [
  { x: 143, y: 46, size: 33, from: 1000 },
  { x: 162, y: 24, size: 22, from: 1180 },
  { x: 176, y: 8, size: 11, from: 1360 },
];

export function props(mood: Mood): string {
  const mouth = MOUTH[mood];
  const seed = paint(at(21, mouth - 3, ...SEED));
  return [
    ...PECKS.map((_, i) => `<g class="prop seed${i}">${seed}</g>`),
    `<g class="prop cup">${paint(at(24, mouth, ...CUP))}</g>`,
    `<g class="prop sip">${paint(at(22, mouth - 1, ...LEANING_CUP))}</g>`,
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
      [0, `transform:translateY(8px);${HIDDEN}`],
      [40, `transform:translateY(8px);${SHOWN}`],
      [90, `${DOWN};${SHOWN}`],
      [140, `${LEVEL};${SHOWN}`],
      [150, `${LEVEL};${HIDDEN}`],
      [500, `${DOWN};${SHOWN}`],
      [700, `${DOWN};${HIDDEN}`],
    ],
    0,
    "step-end",
  ),
  shown(".sip", "sip", [[150, 500]]),
  motion(
    ".tilt",
    "swig",
    [
      ...held([[150, 500]], LEVEL, UP),
      ...[1000, 1120, 1240].flatMap((time): Key[] => [
        [time, "transform:translateX(4px)"],
        [time + 60, "transform:translateX(0)"],
      ]),
    ],
    0,
    "step-end",
  ),
  shown(".shut", "savor", [[150, 700]]),
  shown(".wide", "stare", [[700, 1350]]),
  hidden(".open", "perk", [[150, 1350]]),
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
    500,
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
    500,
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
    680,
  ),
  ...[
    { side: "l", turn: 1 },
    { side: "r", turn: -1 },
  ].map(({ side, turn }) =>
    motion(
      `.wing.${side}`,
      `start${side}`,
      [
        [0, "transform:rotate(0deg)"],
        [100, `transform:rotate(${30 * turn}deg)`],
        [240, `transform:rotate(${-8 * turn}deg)`],
        [340, "transform:rotate(0deg)"],
      ],
      680,
    ),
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
${play("feed", FEED)}
${patOnce("#pet.react-pat")}
${play("coffee", COFFEE)}
${play("sleep", SLEEP)}
${once("#pet.cut", CUT)}
${LAND.map((each) => once("#pet.land", each)).join("\n")}
}`;
}
