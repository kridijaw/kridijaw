import { at, paint } from "./chick.ts";
import { type Key, type Motion, once, patOnce } from "./pet-card.ts";
import type { Action } from "./pet-state.ts";

export const PECKS = [400, 700, 1000];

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

// In pecking order, the nearest to the feet first.
const SEEDS = [12, 8, 4].map((x) => at(x, 33, "g"));

const CUP = at(
  39,
  22,
  "#######..",
  "#kkkkk###",
  "#ccccc#.#",
  "#ccccc###",
  "#ccccc#..",
  ".#####...",
);

const LETTERS = [
  { x: 143, y: 46, size: 33, from: 400 },
  { x: 162, y: 24, size: 22, from: 650 },
  { x: 176, y: 8, size: 11, from: 900 },
];

export function props(): string {
  return [
    ...SEEDS.map((seed, i) => `<g class="prop seed${i}">${paint(seed)}</g>`),
    `<g class="prop cup">${paint(CUP)}</g>`,
    ...LETTERS.map(
      ({ x, y, size }, i) =>
        `<text class="prop snore${i}" x="${x}" y="${y}" font-size="${size}" fill="currentColor">z</text>`,
    ),
  ].join("\n");
}

// Takes its keys in ms and lasts until the last one.
function motion(selector: string, name: string, keys: Key[], delay = 0): Motion {
  const ms = keys[keys.length - 1][0];
  return {
    selector,
    name,
    ms,
    ease: "ease-in-out",
    delay,
    keys: keys.map(([time, style, ease]): Key => [(time / ms) * 100, style, ease]),
  };
}

// Down on each peck, held for a moment, then back up before the next.
function pecks(up: string, down: string): Key[] {
  return PECKS.flatMap((peck): Key[] => [
    [peck - 90, `transform:${up}`, "ease-in"],
    [peck, `transform:${down}`],
    [peck + 120, `transform:${down}`, "ease-out"],
    [peck + 200, `transform:${up}`],
  ]);
}

const FEED: Motion[] = [
  ...SEEDS.map((_, i) =>
    motion(`.seed${i}`, `seed${i}`, [
      [0, "transform:translateY(-80px);opacity:0", "ease-in"],
      [i * 50, "transform:translateY(-80px);opacity:1", "ease-in"],
      [200 + i * 50, "transform:translateY(0);opacity:1", "step-end"],
      [PECKS[i] + 120, "transform:translateY(0);opacity:0"],
    ]),
  ),
  motion(".lean", "peck", [
    [0, "transform:rotate(0deg)"],
    ...pecks("rotate(0deg)", "rotate(-16deg)"),
  ]),
  motion(".beak", "bite", [[0, "transform:scale(1)"], ...pecks("scale(1)", "scale(1.2,1.7)")]),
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

const SIP = "transform:translate(-66px,-6px) rotate(-24deg)";
const JITTER = Array.from(
  { length: 14 },
  (_, i): Key => [(i + 1) * 50, `transform:translateX(${i === 13 ? 0 : i % 2 ? -1 : 1}px)`],
);

const COFFEE: Motion[] = [
  motion(".cup", "sip", [
    [0, "transform:translate(0,0) rotate(0deg);opacity:0"],
    [100, "transform:translate(0,0) rotate(0deg);opacity:1"],
    [350, "transform:translate(-66px,-6px) rotate(0deg);opacity:1"],
    [500, `${SIP};opacity:1`],
    [1300, `${SIP};opacity:1`],
    [1550, `${SIP};opacity:0`],
  ]),
  motion(
    ".eye",
    "widen",
    [
      [0, "transform:scale(1)"],
      [100, "transform:scale(1.25)"],
    ],
    500,
  ),
  motion(".hop", "jitter", [[0, "transform:translateX(0)"], ...JITTER], 700),
];

const SLEEP: Motion[] = [
  motion(".eye", "close", [
    [0, "transform:scaleY(1)"],
    [400, "transform:scaleY(.1)"],
  ]),
  motion(".lean", "sink", [
    [0, "transform:translateY(0)"],
    [900, "transform:translateY(8px)"],
  ]),
  motion(".hop", "settle", [
    [0, "transform:scale(1,1)"],
    [900, "transform:scale(1.05,.93)"],
  ]),
  // These marks sit where the letters appear.
  motion(".vein", "hush-vein", [[300, "opacity:0"]]),
  // Gone from the start: once its loop is replaced, the content look's still note would show and fade.
  motion(".note", "hush-note", [
    [0, "opacity:0"],
    [300, "opacity:0"],
  ]),
  ...LETTERS.map(({ from }, i) =>
    motion(
      `.snore${i}`,
      `snore${i}`,
      [
        [0, "transform:translate(-3px,4px);opacity:0"],
        [120, "transform:translate(0,0);opacity:1"],
      ],
      from,
    ),
  ),
];

function play(action: Action, motions: Motion[]): string {
  return motions.map((each) => once(`#pet.react-${action}`, each)).join("\n");
}

export function reactionStyle(): string {
  return `.prop{opacity:0;transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion:no-preference){
${play("feed", FEED)}
${patOnce("#pet.react-pat")}
${play("coffee", COFFEE)}
${play("sleep", SLEEP)}
}`;
}
