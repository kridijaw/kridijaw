import { type Cue, type FaceName, REACHING, type Slot } from "./chick-poses.ts";
import { type StepKey, stepFrames } from "./keyframes.ts";
import type { Action, Mood } from "./pet-state.ts";

type Frame = [ms: number, cue: Cue];

function repeat(times: number, ...frames: Frame[]): Frame[] {
  return Array.from({ length: times }, () => frames).flat();
}

const REST: Cue = {};
const BLINK: Frame[] = [
  [130, { face: "shut" }],
  [160, REST],
  [130, { face: "shut" }],
];
const HOP: Frame[] = [
  [100, { y: 1 }],
  [90, { face: "shine", left: "half", right: "half", up: 2 }],
  [130, { face: "shine", left: "high", right: "high", up: 4 }],
  [90, { face: "shine", left: "half", right: "half", up: 2 }],
  [120, { face: "shine", y: 1 }],
];

export const ACTS = {
  wave: [
    [140, { face: "shine", right: "half" }],
    ...repeat(
      4,
      [170, { face: "shine", right: "high", y: -1 }],
      [170, { face: "glint", right: "half" }],
    ),
    [500, { face: "joy" }],
  ],
  beam: [
    ...repeat(3, [220, { face: "shine", y: -1 }], [220, { face: "shine" }]),
    ...repeat(3, [500, { face: "glint" }], [500, { face: "shine" }]),
  ],
  cheer: [...HOP, ...HOP, ...HOP, [600, { face: "shine" }]],
  kiss: [
    [500, { face: "wink" }],
    [280, { face: "kiss", y: -1 }],
    [260, { face: "kiss", mark: "heartNear" }],
    [300, { face: "wink", mark: "heartFar" }],
    [420, { face: "wink", mark: "heartGone" }],
    [500, { face: "wink" }],
  ],
  dance: [
    ...repeat(
      4,
      [260, { cocked: 1 }],
      [130, { left: "half", right: "half", y: 1 }],
      [260, { cocked: -1 }],
      [130, { left: "half", right: "half", y: 1 }],
    ),
    [260, { left: "high", right: "high", face: "song", up: 1 }],
    [500, { left: "high", right: "high", face: "song" }],
  ],

  wink: [
    [600, { face: "shine" }],
    [420, { face: "wink", y: 1 }],
    [900, { face: "shine" }],
  ],
  curious: [
    [130, { face: "shut" }],
    [1500, { cocked: 1 }],
    [130, { face: "shut" }],
    [500, REST],
    [130, { face: "shut" }],
    [1500, { cocked: -1 }],
    [130, { face: "shut" }],
  ],
  sit: [
    [140, { y: 1 }],
    [700, { feet: "sit", y: 2 }],
    ...repeat(
      5,
      [260, { feet: "kickLeft", face: "joy", y: 2 }],
      [260, { feet: "kickRight", face: "joy", y: 2 }],
    ),
    [900, { feet: "sit", face: "shine", y: 2 }],
    [140, { y: 1 }],
  ],
  hum: [
    ...repeat(
      4,
      [280, { face: "song", y: -1 }],
      [220, { face: "nibble" }],
      [280, { face: "song", y: -1, x: 1 }],
      [220, { face: "nibble", x: 1 }],
    ),
    [500, { face: "joy" }],
  ],
  fluff: [
    [260, { face: "shut", y: 1 }],
    ...repeat(
      6,
      [80, { face: "shut", left: "half", right: "half", x: -1 }],
      [80, { face: "shut", left: "half", right: "half", x: 1 }],
    ),
    [200, { face: "joy", y: -1 }],
    [600, { face: "joy" }],
  ],
  peer: [
    [130, { face: "shut" }],
    [800, { face: "left", x: -1 }],
    [130, { face: "shut" }],
    [800, { face: "right", x: 1 }],
    ...BLINK,
    [900, { face: "shine" }],
  ],

  beg: repeat(
    2,
    ...repeat(
      4,
      [130, { face: "beg", left: "high", right: "high", up: 1 }],
      [130, { face: "beg", left: "half", right: "half" }],
    ),
    [450, { face: "puppy" }],
  ),
  plead: [
    ...repeat(2, [380, { face: "puppy" }], [380, { face: "wet" }]),
    [1300, { cocked: 1 }],
    ...repeat(2, [380, { face: "puppy", y: 1 }], [380, { face: "wet", y: 1 }]),
  ],
  rumble: [
    [500, { face: "down", hands: "pats", y: 1 }],
    ...repeat(
      2,
      [90, { face: "down", hands: "pats", x: -1, y: 1 }],
      [90, { face: "down", hands: "pats", x: 1, y: 1 }],
    ),
    ...repeat(
      3,
      [240, { face: "down", hands: "patsIn" }],
      [240, { face: "down", hands: "pats", y: 1 }],
    ),
    [900, { face: "puppy", hands: "pats" }],
  ],
  daydream: [
    ...repeat(5, [200, { face: "song" }], [200, { face: "nibble", y: 1 }]),
    [500, { face: "joy" }],
    [130, { face: "shut" }],
    [1100, { face: "puppy" }],
  ],

  yawn: [
    [350, { face: "drowse" }],
    [180, { face: "yawn" }],
    [1100, { face: "yawn", left: "half", right: "half", y: -1 }],
    [180, { face: "yawn" }],
    [600, { face: "drowse", y: 1 }],
  ],
  doze: [
    [700, { face: "drowse" }],
    [600, { face: "drowse", y: 1 }],
    [1500, { cocked: 1, other: true }],
    [500, { cocked: 1, other: true, y: 1 }],
    [110, { face: "wide", up: 3 }],
    [110, { face: "wide", up: 1 }],
    [600, { face: "wide" }],
    ...BLINK,
  ],
  rub: [
    [250, { face: "drowse" }],
    ...repeat(
      4,
      [170, { face: "drowse", hands: "rub" }],
      [170, { face: "drowse", hands: "rubUp" }],
    ),
    [160, REST],
    [130, { face: "drowse" }],
  ],
  nap: [
    [200, { face: "drowse", y: 1 }],
    [900, { face: "drowse", feet: "sit", y: 2 }],
    [700, { face: "drowse", feet: "sit", y: 3 }],
    [500, { feet: "sit", y: 2 }],
    [900, { face: "drowse", feet: "sit", y: 2 }],
    [600, { face: "drowse", feet: "sit", y: 3 }],
    [700, { feet: "sit", y: 2 }],
    [200, { face: "drowse", y: 1 }],
  ],
  sigh: [
    [600, { face: "drowse", y: -1 }],
    [260, { face: "sigh", mark: "breath", y: 1 }],
    [420, { face: "sigh", mark: "breathOut", y: 1 }],
    [500, { face: "drowse", y: 1 }],
  ],

  huff: [
    [160, { face: "puff" }],
    [900, { face: "puff", y: -1 }],
    [180, { face: "blow", mark: "steam", y: 1 }],
    [260, { face: "blow", mark: "steamUp", y: 1 }],
    [500, { face: "puff", y: -1 }],
    [180, { face: "blow", mark: "steam", y: 1 }],
    [260, { face: "blow", mark: "steamUp", y: 1 }],
  ],
  stomp: [
    ...repeat(
      4,
      [150, { feet: "stompLeft", face: "puff", x: 1 }],
      [110, { face: "puff", y: 1 }],
      [150, { feet: "stompRight", face: "puff", x: -1 }],
      [110, { face: "puff", y: 1 }],
    ),
    [500, { face: "puff" }],
  ],
  humph: [
    [120, { x: -1 }],
    [1400, { cocked: -1 }],
    [800, { cocked: -1, other: true }],
    [140, { cocked: -1, y: 1 }],
    [900, { cocked: -1 }],
  ],
  sulk: [
    [900, { face: "sulk" }],
    ...repeat(4, [90, { face: "sulk", x: -1 }], [90, { face: "sulk" }]),
    [700, { face: "sulk", y: 1 }],
  ],
  melt: [
    [500, { face: "shy" }],
    [260, { face: "shy", y: -1 }],
    [260, { face: "shy" }],
    [260, { face: "shy", y: -1 }],
    [700, { face: "shy" }],
    [300, { face: "wide" }],
    ...repeat(4, [90, { face: "puff", x: -1 }], [90, { face: "puff", x: 1 }]),
  ],

  bubble: [
    [500, { mark: "bubbleSmall" }],
    [500, { mark: "bubble" }],
    [1000, { mark: "bubbleBig" }],
    [500, { mark: "bubble" }],
    [1100, { mark: "bubbleBig" }],
    [120, { face: "wide", mark: "pop", up: 1 }],
    [450, { face: "wide" }],
    [700, { face: "awake" }],
    [500, { face: "peek", y: 1 }],
  ],
  munch: [...repeat(5, [220, { face: "munch", y: -1 }], [220, REST]), [1100, { face: "snug" }]],
  peek: [
    [1500, { face: "peek" }],
    [160, REST],
    [900, { face: "peek" }],
    [1300, { face: "snug", y: 1 }],
  ],
  slump: [
    [500, { x: 1, y: 1 }],
    [2200, { cocked: 1, x: 1 }],
    [140, { y: -1 }],
    [900, { face: "snug" }],
  ],
  paddle: [
    [300, { feet: "sit" }],
    ...repeat(
      7,
      [120, { feet: "kickLeft", face: "snug" }],
      [120, { feet: "kickRight", face: "snug", y: -1 }],
    ),
    [700, { feet: "sit", face: "snug" }],
  ],

  snack: [
    [600, { face: "shine", hands: "berry" }],
    [180, { face: "song", hands: "berry", y: 1 }],
    ...repeat(
      2,
      [170, { face: "nibble", hands: "bitten" }],
      [170, { face: "song", hands: "bitten" }],
    ),
    [180, { face: "song", hands: "bitten", y: 1 }],
    ...repeat(
      2,
      [170, { face: "nibble", hands: "lastBite" }],
      [170, { face: "song", hands: "lastBite" }],
    ),
    [180, { face: "song", hands: "lastBite", y: 1 }],
    ...repeat(3, [170, { face: "nibble" }], [170, { face: "song" }]),
    [600, { face: "joy" }],
  ],
  sip: [
    [600, { face: "shine", hands: "mug" }],
    ...repeat(
      2,
      [250, { face: "joy", hands: "mugUp" }],
      [200, { face: "joy", hands: "mugUp", y: -1 }],
      [250, { face: "joy", hands: "mugUp" }],
      [200, { face: "joy", hands: "mugUp", y: -1 }],
      [250, { face: "joy", hands: "mugUp" }],
      [700, { face: "joy", hands: "mug" }],
    ),
    [600, { face: "shine", hands: "mug" }],
  ],
  cuddle: [
    ...repeat(
      3,
      [110, { face: "joy", y: 1 }],
      [90, { face: "joy", up: 2, mark: "heartFar" }],
      [130, { face: "joy", up: 3, mark: "heartFar" }],
      [90, { face: "joy", up: 2, mark: "heartFar" }],
      [120, { face: "joy", y: 1, mark: "heartGone" }],
      [260, { face: "joy", mark: "heartGone" }],
    ),
    [600, { face: "joy" }],
  ],
} satisfies Record<string, Frame[]>;
export type ActName = keyof typeof ACTS;

// Drawn by weight. The first of each mood greets the visitor.
export const REPERTOIRE: Record<Mood, [act: ActName, weight: number][]> = {
  happy: [
    ["wave", 3],
    ["beam", 4],
    ["cheer", 2],
    ["kiss", 3],
    ["dance", 3],
    ["wink", 2],
    ["sit", 2],
  ],
  content: [
    ["wave", 2],
    ["wink", 3],
    ["curious", 3],
    ["sit", 3],
    ["hum", 2],
    ["fluff", 2],
    ["peer", 2],
  ],
  hungry: [
    ["beg", 3],
    ["plead", 4],
    ["rumble", 3],
    ["daydream", 3],
    ["peer", 1],
  ],
  tired: [
    ["yawn", 3],
    ["doze", 3],
    ["rub", 3],
    ["nap", 2],
    ["sigh", 2],
  ],
  grumpy: [
    ["huff", 3],
    ["humph", 3],
    ["stomp", 2],
    ["sulk", 3],
    ["melt", 2],
  ],
  asleep: [
    ["peek", 2],
    ["bubble", 3],
    ["munch", 3],
    ["slump", 2],
    ["paddle", 2],
  ],
};

// What the chick does for a while after an action. Sleep needs none, the mood shows it.
export const AFTER: Partial<Record<Action, ActName>> = {
  feed: "snack",
  pat: "cuddle",
  coffee: "sip",
};
const AFTER_WEIGHT = 4;

export function repertoire(mood: Mood, last?: Action): [act: ActName, weight: number][] {
  const act = last && AFTER[last];
  return act ? [[act, AFTER_WEIGHT], ...REPERTOIRE[mood]] : REPERTOIRE[mood];
}

export function actsOf(mood: Mood, last?: Action): ActName[] {
  return repertoire(mood, last).map(([act]) => act);
}

export function lasts(act: ActName): number {
  return ACTS[act].reduce((sum, [ms]) => sum + ms, 0);
}

const SLOTS: Slot[] = ["face", "left", "right", "hands", "feet", "mark"];

export function framesOf(acts: ActName[], slot: Slot): string[] {
  const names = acts.flatMap((act) => (ACTS[act] as Frame[]).flatMap(([, cue]) => cue[slot] ?? []));
  return [...new Set(names)];
}

export function frameClass(slot: Slot, name: string): string {
  return `${slot}${name[0].toUpperCase()}${name.slice(1)}`;
}

export type Turn = { act: ActName; start: number };

const PIXEL = 4;
// The grumpy look forgets to be angry with these.
const CALMED: FaceName[] = ["shy", "sulk", "joy", "shine", "song", "nibble"];

function move(x: number, y: number): string {
  if (x === 0 && y === 0) return "transform:none";
  const px = (pixels: number) => (pixels === 0 ? "0" : `${pixels * PIXEL}px`);
  return `transform:translate(${px(x)},${px(y)})`;
}

function opacity(shown: boolean): string {
  return `opacity:${shown ? 1 : 0}`;
}

type Track = { name: string; style: (cue: Cue) => string };

const VEIN: Track = {
  name: "vein",
  style: ({ face }) => opacity(!face || !CALMED.includes(face)),
};

function tracksOf(mood: Mood, acts: ActName[]): Track[] {
  const swaps = SLOTS.flatMap((slot): Track[] => {
    const names = framesOf(acts, slot);
    const frames = names.map((name) => ({
      name: frameClass(slot, name),
      style: (cue: Cue) => opacity(cue[slot] === name),
    }));
    if (slot === "hands" || slot === "mark") return frames;
    const away = ({ hands, [slot]: name }: Cue) =>
      name !== undefined || (hands !== undefined && REACHING[hands].some((side) => side === slot));
    return [{ name: slot, style: (cue) => opacity(!away(cue)) }, ...frames];
  });
  return [
    { name: "leap", style: ({ up = 0 }) => move(0, -up) },
    { name: "duck", style: ({ x = 0, y = 0 }) => move(x, y) },
    { name: "upright", style: ({ cocked }) => opacity(!cocked) },
    {
      name: "cocked",
      style: ({ cocked }) => `${opacity(cocked !== undefined)};transform:scaleX(${cocked ?? 1})`,
    },
    { name: "first", style: ({ other }) => opacity(!other) },
    { name: "other", style: ({ other }) => opacity(other === true) },
    ...(mood === "grumpy" ? [VEIN] : []),
    ...swaps,
  ];
}

export function actStyle(mood: Mood, turns: Turn[], cycle: number): string {
  const cues = turns.flatMap(({ act, start }) => {
    let now = start;
    const timed = (ACTS[act] as Frame[]).map(([ms, cue]): Frame => {
      const at = now;
      now += ms;
      return [at, cue];
    });
    return [...timed, [now, REST] as Frame];
  });
  return tracksOf(
    mood,
    turns.map(({ act }) => act),
  )
    .flatMap(({ name, style }) => {
      const keys: StepKey[] = [[0, style(REST)]];
      for (const [at, cue] of cues) {
        const now = style(cue);
        if (now !== keys[keys.length - 1][1]) keys.push([at, now]);
      }
      if (keys.length === 1) return [];
      return `.${name}{animation:${name} ${cycle}ms step-end infinite}\n${stepFrames(name, cycle, keys)}`;
    })
    .join("\n");
}
