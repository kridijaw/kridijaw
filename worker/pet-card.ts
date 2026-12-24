import { THEMES, type Theme } from "../scripts/hero.ts";
import { timeAgo } from "./activity.ts";
import { chick } from "./chick.ts";
import { isWalker, sideChick } from "./chick-side.ts";
import { type StepKey, stepFrames } from "./keyframes.ts";
import { METERS_W, meters } from "./meters.ts";
import { actStyle, actsOf } from "./pet-acts.ts";
import { roamStyle } from "./pet-roam.ts";
import { PAT_LEAD, type Show, script, stay, takesPats } from "./pet-script.ts";
import { type Action, type Mood, moodOf, type PetState, recentAction } from "./pet-state.ts";
import { CHICK_H, CHICK_W } from "./pixels.ts";

export const PET_WIDTH = 846;
export const PET_HEIGHT = 168;
const CREATURE_X = 8;
// Where the feet land, 14px above the card's bottom edge.
const GROUND = PET_HEIGHT - 14;
// The pat is slopmachine's, sized in CSS px on a 43.3px-wide creature, so 1px there is this many units.
const UNIT = CHICK_W / 43.3;

const HEART_INK = "#e5819b";
// The hearts leave from above the right earcup.
const HEARTS_X = 156;
const HEARTS_BOTTOM = 62;
// The heart glyph fills 7 of the font's 11 pixels, from the baseline up.
const HEART_EM = 7 / 11;
const HEARTS = [
  { vx: -7, size: 44, delay: 0 },
  { vx: 5, size: 33, delay: 140 },
  { vx: -2, size: 22, delay: 300 },
].map((heart) => ({ ...heart, cy: HEARTS_BOTTOM - (heart.size * HEART_EM) / 2 }));

export type Key = [at: number, style: string, ease?: string];
export type Motion = {
  selector: string;
  name: string;
  ms: number;
  ease: string;
  keys: Key[];
  delay?: number;
  // The styles of an open and a blinking eye, for the time between the pats.
  idle?: [open: string, blinking: string];
};
type RiseKey = [at: number, y: number, scale: number, opacity: number, ease?: string];
type HopKey = [at: number, y: number, sx: number, sy: number, deg: number, ease?: string];

export const FAINT = 0.25;
// An empty meter has no outline, so it needs more ink than the shadow to hold its shape on paper.
export const EMPTY = 0.4;

function num(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

function px(value: number): string {
  return `${num(value * UNIT)}px`;
}

export const HOP: HopKey[] = [
  [0, 0, 1, 1, 0, "cubic-bezier(0.7,0,0.9,0.4)"],
  [10, 0, 1.11, 0.88, 0, "cubic-bezier(0.15,0.8,0.4,1)"],
  [30, -4.4, 0.94, 1.08, -5, "cubic-bezier(0.5,0,0.9,0.45)"],
  [46, 0, 1.08, 0.92, 0, "cubic-bezier(0.15,0.8,0.4,1)"],
  [62, -2.4, 0.97, 1.04, 5, "cubic-bezier(0.5,0,0.9,0.45)"],
  [78, 0, 1.05, 0.95, 0, "cubic-bezier(0.2,0.75,0.4,1)"],
  [100, 0, 1, 1, 0],
];
const HOP_PEAK = 4.4;

function hop([, y, sx, sy, deg]: HopKey): string {
  return `transform:translateY(${px(y)}) scale(${sx},${sy}) rotate(${deg}deg)`;
}

// The shadow keeps the body's width on the ground, then shrinks and fades as the chick lifts off.
function cast([, y, sx]: HopKey): string {
  const lift = -y / HOP_PEAK;
  return `transform:scale(${num(sx * (1 - 0.22 * lift))},${num(1 - 0.2 * lift)});opacity:${num(FAINT * (1 - 0.42 * lift))}`;
}

function rise([, y, scale, opacity]: RiseKey): string {
  return `transform:translateY(${px(y)}) scale(${num(scale)});opacity:${num(opacity)}`;
}

const RISE: RiseKey[] = [
  [0, 3, 0.2, 0, "cubic-bezier(0.2,0.9,0.4,1)"],
  [16, -1, 1.18, 1, "cubic-bezier(0.35,0,0.5,1)"],
  [28, -4, 1, 1, "linear"],
  [100, -24, 0.72, 0],
];

export type Span = [from: number, to: number];

// Holds `hit` inside each span and `rest` outside them.
export function held(spans: Span[], rest: string, hit: string): Key[] {
  return [
    [0, rest],
    ...spans.flatMap(([from, to]): Key[] => [
      [from, hit],
      [to, rest],
    ]),
  ];
}

function share(spans: Span[], cycle: number): Span[] {
  return spans.map(([from, to]): Span => [(from / cycle) * 100, (to / cycle) * 100]);
}

// An idle loop of held poses, its keys in % of the cycle.
function steps(selector: string, name: string, cycle: number, keys: Key[]): string {
  const frames = keys.map(([at, style]) => `${at === 0 ? "0%,100%" : `${num(at)}%`}{${style}}`);
  return `${selector}{animation:${name} ${cycle}ms step-end infinite}\n@keyframes ${name}{${frames.join("")}}`;
}

export const SHOWN = "opacity:1";
export const HIDDEN = "opacity:0";
export const LEVEL = "transform:translateY(0)";
export const DOWN = "transform:translateY(4px)";
export const UP = "transform:translateY(-4px)";

type Blinks = { every: number; at: number[] };
const BLINKS: Blinks = { every: 9700, at: [2900, 7400, 7700] };
const DROWSY_BLINKS: Blinks = { every: 6400, at: [2300, 5890, 6190] };
const SHUT_MS = 130;

function shut(at: number[]): Span[] {
  return at.map((from): Span => [from, from + SHUT_MS]);
}

function blink({ every, at }: Blinks): string {
  const spans = share(shut(at), every);
  return `${steps(".open", "blink", every, held(spans, SHOWN, HIDDEN))}\n${steps(".shut", "wink", every, held(spans, HIDDEN, SHOWN))}`;
}

// The wings and the strand stay where they were for a moment when the body moves.
const BREATH_MS = 4300;
const DRAG = `drag ${BREATH_MS}ms step-end infinite`;
const BREATH = `${steps(".breath", "breath", BREATH_MS, [
  [0, LEVEL],
  [55, DOWN],
])}
${steps(".wing,.strand", "drag", BREATH_MS, [
  [0, DOWN],
  [3.5, LEVEL],
  [55, UP],
  [58.5, LEVEL],
])}`;

const NOTE_STILL = ".n0{opacity:1;transform:translate(-6px,-14px)}";
const MUSIC = `${steps(".lean", "sway", 4000, [
  [0, "transform:translate(-4px,4px)"],
  [4.5, "transform:translate(-4px,0)"],
  [25, "transform:translate(0,4px)"],
  [29.5, "transform:translate(0,0)"],
  [50, "transform:translate(4px,4px)"],
  [54.5, "transform:translate(4px,0)"],
  [75, "transform:translate(0,4px)"],
  [79.5, "transform:translate(0,0)"],
])}
${steps(".strand", "trail", 4000, [
  [0, "transform:translateX(4px)"],
  [3, "transform:translateX(0)"],
  [25, "transform:translateX(-4px)"],
  [28, "transform:translateX(0)"],
  [50, "transform:translateX(-4px)"],
  [53, "transform:translateX(0)"],
  [75, "transform:translateX(4px)"],
  [78, "transform:translateX(0)"],
])}
.note{animation:note 4000ms linear infinite}
.n1{animation-delay:-2000ms}
@keyframes note{0%{transform:translate(0,0) scale(.3);opacity:0}10%{transform:translate(-2px,-5px) scale(1);opacity:1}45%{transform:translate(-8px,-20px) scale(1);opacity:1}70%,100%{transform:translate(-12px,-32px) scale(.85);opacity:0}}`;

// One Z after another on each out-breath, the nearest first.
const ZS = [0, 1, 2]
  .map((i) => {
    const out = 22 + i * 4;
    const back = 50 + i * 12;
    return `.z${i}{animation:z${i} 4s ease-in-out infinite}\n@keyframes z${i}{0%,${out}%,${back + 10}%,100%{transform:translate(0,0) scale(1);opacity:1}${out + 15}%{transform:translate(3px,-5px) scale(1);opacity:0}${back}%{transform:translate(-3px,4px) scale(.5);opacity:0}}`;
  })
  .join("\n");

const PULSES: Span[] = [
  [9, 18],
  [27, 36],
];
const THROB = `${steps(".small", "throb", 2400, held(PULSES, SHOWN, HIDDEN))}
${steps(".big", "swell", 2400, held(PULSES, HIDDEN, SHOWN))}`;

const TAPS: Span[] = [
  [58, 62],
  [68, 72],
];
const TAP = steps(".foot.r", "tap", 3100, held(TAPS, LEVEL, UP));

// The glance goes straight down, at the feed button under the chick.
const GLANCES: Span[] = [
  [3000, 4700],
  [6100, 6500],
];
const GLANCE = [
  [".look", "look"],
  [".lean", "dip"],
]
  .map(([selector, name]) => steps(selector, name, 8300, held(share(GLANCES, 8300), LEVEL, DOWN)))
  .join("\n");

const DRIP =
  ".drool{animation:drip 3200ms ease-in infinite}\n@keyframes drip{0%{transform:translateY(0) scale(1,1);opacity:1}45%{transform:translateY(0) scale(.9,1.35);opacity:1}64%{transform:translateY(18px) scale(.8,1.1);opacity:1}70%{transform:translateY(24px) scale(.8,1.1);opacity:0}72%{transform:translateY(0) scale(0,0);opacity:0;animation-timing-function:ease-out}100%{transform:translateY(0) scale(1,1);opacity:1}}";

// The jerk back ends just before the double blink.
const NOD = steps(".lean", "nod", 6400, [
  [0, LEVEL],
  [60, DOWN],
  [80, UP],
  [84, LEVEL],
]);

const DOZE = `${steps(".breath", "breathe", 4000, [
  [0, UP],
  [22, LEVEL],
  [60, UP],
])}
${steps(".wing,.strand", "doze", 4000, [
  [0, LEVEL],
  [22, UP],
  [25.75, LEVEL],
  [60, DOWN],
  [63.75, LEVEL],
])}`;

const SQUINT: Span[] = [[12, 84]];

const PAT: Motion[] = [
  {
    selector: ".hop",
    name: "hop",
    ms: 900,
    ease: "ease",
    keys: HOP.map((key): Key => [key[0], hop(key), key[5]]),
  },
  {
    selector: ".shadow",
    name: "cast",
    ms: 900,
    ease: "ease",
    keys: HOP.map((key): Key => [key[0], cast(key), key[5]]),
  },
  {
    selector: ".open",
    name: "squint",
    ms: 900,
    ease: "step-end",
    idle: [SHOWN, HIDDEN],
    keys: [...held(SQUINT, SHOWN, HIDDEN), [100, SHOWN]],
  },
  {
    selector: ".shut",
    name: "peek",
    ms: 900,
    ease: "step-end",
    idle: [HIDDEN, SHOWN],
    keys: [...held(SQUINT, HIDDEN, SHOWN), [100, HIDDEN]],
  },
  {
    selector: ".blush",
    name: "blush",
    ms: 900,
    ease: "ease-out",
    keys: [
      [0, "transform:scale(1)"],
      [18, "transform:scale(1.34)"],
      [68, "transform:scale(1.2)"],
      [100, "transform:scale(1)"],
    ],
  },
  {
    selector: ".rest",
    name: "beak",
    ms: 900,
    ease: "ease-out",
    keys: [
      [0, "transform:scale(1)"],
      [20, "transform:scale(1.28,1.44)"],
      [68, "transform:scale(1.16,1.28)"],
      [100, "transform:scale(1)"],
    ],
  },
  ...[
    { side: "l", turn: -1 },
    { side: "r", turn: 1 },
  ].map(
    ({ side, turn }): Motion => ({
      selector: `.wing.${side}`,
      name: `flap${side}`,
      ms: 900,
      ease: "ease-in-out",
      keys: [0, 18, 40, 62, 82, 100].map((at, i): Key => {
        const deg = [0, -26, 10, -18, 4, 0][i] * turn;
        // Not a transform, so it adds to the wings' own drag.
        return [at, `rotate:${deg}deg`];
      }),
    }),
  ),
  {
    selector: ".whip",
    name: "whip",
    ms: 900,
    ease: "ease-in-out",
    keys: [0, 10, 26, 42, 58, 74, 90, 100].map((at, i): Key => {
      const deg = [0, 0, 12, -9, 10, -6, 3, 0][i];
      return [at, `transform:rotate(${deg}deg)`];
    }),
  },
  ...HEARTS.flatMap(({ vx, delay }, i): Motion[] => [
    {
      selector: `.drift.h${i}`,
      name: `drift${i}`,
      ms: 1000,
      delay,
      ease: "linear",
      keys: [
        [0, "transform:translateX(0)"],
        [100, `transform:translateX(${px(vx)})`],
      ],
    },
    {
      selector: `.rise.h${i}`,
      name: `rise${i}`,
      ms: 1000,
      delay,
      ease: "ease",
      keys: RISE.map((key): Key => [key[0], rise(key), key[4]]),
    },
  ]),
];

// The blinks from `from` to `to`, in step with the mood's other loops.
function idleKeys(
  [open, blinking]: [string, string],
  { every, at }: Blinks,
  from: number,
  to: number,
): Key[] {
  const first = Math.floor(from / every);
  const blinks = Array.from({ length: Math.ceil(to / every) - first }, (_, i) =>
    shut(at.map((ms) => (first + i) * every + ms)),
  ).flat();
  const keys: Key[] = [
    [from, open],
    ...blinks.flatMap(([start, end]): Key[] => [
      [start, blinking],
      [end, open],
    ]),
  ];
  return keys.filter(([ms]) => ms >= from && ms < to);
}

// Holds the first key until the motion starts and the last one to the end of the loop.
function keyframes(
  { name, ms, delay = 0, keys, idle }: Motion,
  { cycle, pats: starts }: Show,
  blinks?: Blinks,
): string {
  const between = (from: number, to: number) =>
    idle && blinks ? idleKeys(idle, blinks, from, to) : [];
  const timed = [
    ...starts.flatMap((start, i) => [
      ...between(i === 0 ? 0 : starts[i - 1] + PAT_LEAD, start),
      ...keys.map(([at, style, ease]): Key => [start + delay + (ms * at) / 100, style, ease]),
    ]),
    ...between(starts[starts.length - 1] + PAT_LEAD, cycle),
  ];
  const frames = timed.map(
    ([at, style, ease]): StepKey => [
      at,
      ease ? `${style};animation-timing-function:${ease}` : style,
    ],
  );
  const [[first, style]] = frames;
  return stepFrames(name, cycle, first > 0 ? [[0, style], ...frames] : frames);
}

function pat({ blinks, wings }: Pose, show: Show): string {
  // Eyes that never blink are always shut, without frames to squint with.
  const motions = blinks ? PAT : PAT.filter(({ idle }) => !idle);
  return motions
    .map((motion) => {
      const own = wings && motion.selector.startsWith(".wing") ? `${wings},` : "";
      return `${motion.selector}{animation:${own}${motion.name} ${show.cycle}ms ${motion.ease} infinite}\n${keyframes(motion, show, blinks)}`;
    })
    .join("\n");
}

// Plays a motion once, only under `scope`.
export function once(scope: string, { selector, name, ms, ease, keys, delay = 0 }: Motion): string {
  const frames = keys.map(
    ([at, style, easing]) =>
      `${num(at)}%{${style}${easing ? `;animation-timing-function:${easing}` : ""}}`,
  );
  return `${scope} ${selector}{animation:${name}-once ${ms}ms ${ease} ${delay}ms both}\n@keyframes ${name}-once{${frames.join("")}}`;
}

export function patOnce(scope: string): string {
  return PAT.map((motion) => once(scope, motion)).join("\n");
}

// The hearts as they stand `ms` into the pat, for the still pose.
function heartsAt(ms: number): string {
  return HEARTS.map(({ vx, delay }, i) => {
    const at = ((ms - delay) / 1000) * 100;
    const next = RISE.findIndex(([key]) => key >= at);
    const [a, b] = [RISE[Math.max(0, next - 1)], RISE[next]];
    const t = b[0] === a[0] ? 0 : (at - a[0]) / (b[0] - a[0]);
    const mix = (k: 1 | 2 | 3) => a[k] + (b[k] - a[k]) * t;
    return `.drift.h${i}{transform:translateX(${px((vx * at) / 100)})}.rise.h${i}{${rise([at, mix(1), mix(2), mix(3)])}}`;
  }).join("");
}

type Pose = {
  still: string;
  motion: string;
  blinks?: Blinks;
  // The idle loop of the wings, which a pat would replace.
  wings?: string;
};

const POSES: Record<Mood, Pose> = {
  happy: { still: heartsAt(250), motion: MUSIC },
  content: { still: NOTE_STILL, motion: MUSIC, blinks: BLINKS },
  asleep: {
    still: "",
    motion: `${DOZE}\n${ZS}`,
  },
  hungry: {
    still: "",
    motion: `${BREATH}\n${GLANCE}\n${DRIP}`,
    blinks: BLINKS,
    wings: DRAG,
  },
  tired: {
    still: "",
    motion: `${BREATH}\n${NOD}`,
    blinks: DROWSY_BLINKS,
    wings: DRAG,
  },
  grumpy: {
    still: "",
    motion: `${BREATH}\n${THROB}\n${TAP}`,
    blinks: BLINKS,
    wings: DRAG,
  },
};

const BASE = `.hop{transform-origin:92px 134px}
.wing.l{transform-origin:50px 91px}
.wing.r{transform-origin:134px 91px}
.whip{transform-origin:90px 28px}
.blush,.rest,.z,.note,.shadow{transform-box:fill-box;transform-origin:center}
.drool{transform-box:fill-box;transform-origin:50% 0}
.rise,.note{opacity:0}
.shut,.eye .wide,.gape,.chomp,.big,.alt{opacity:0}
.cocked{transform-origin:92px 0}
${HEARTS.map(({ cy }, i) => `.rise.h${i}{transform-origin:${num(HEARTS_X)}px ${num(cy)}px}`).join("")}`;

export function poseStyle(mood: Mood, show: Show): string {
  const pose = POSES[mood];
  const { still, motion, blinks } = pose;
  const idle = blinks ? blink(blinks) : "";
  const moves = [
    show.pats.length > 0 ? pat(pose, show) : idle,
    motion,
    actStyle(mood, show.acts, show.cycle),
  ]
    .filter(Boolean)
    .join("\n");
  return `${BASE}\n${still}\n@media (prefers-reduced-motion:no-preference){\n${moves}\n}`;
}

export const HEART_MARKUP = HEARTS.map(
  ({ size }, i) =>
    `<g class="drift h${i}"><text class="rise h${i}" x="${HEARTS_X}" y="${HEARTS_BOTTOM}" font-size="${size}" fill="${HEART_INK}" text-anchor="middle">♥</text></g>`,
).join("\n");

function creature(mood: Mood, theme: Theme, after?: Action): string {
  const y = GROUND - CHICK_H;
  const hearts = takesPats(mood, after) ? `\n${HEART_MARKUP}` : "";
  const front = `${chick(mood, theme.muted, actsOf(mood, after))}${hearts}`;
  const views = isWalker(mood) ? `<g class="front">\n${front}\n</g>\n${sideChick(mood)}` : front;
  const nested = `<svg x="${CREATURE_X}" y="${y}" width="${CHICK_W}" height="${CHICK_H}" viewBox="0 0 ${CHICK_W} ${CHICK_H}" overflow="visible">
${views}
</svg>`;
  // Clipped inside the thicker border, so rising hearts slip under it.
  return `<clipPath id="pen"><rect y="4" width="${PET_WIDTH}" height="${PET_HEIGHT - 8}"/></clipPath>
<g clip-path="url(#pen)">
${isWalker(mood) ? `<g class="roam">\n${nested}\n</g>` : nested}
</g>`;
}

function cardStyle(mood: Mood, seed: number, after?: Action): string {
  if (!isWalker(mood)) return poseStyle(mood, stay(mood, seed, after));
  const acts = script(mood, seed, after);
  const roam = roamStyle(acts);
  return `${roam.still}
${poseStyle(mood, acts)}
@media (prefers-reduced-motion:no-preference){
${roam.wide}
}
@media (prefers-reduced-motion:no-preference) and (max-width:500px){
${roam.narrow}
}`;
}

const DONE: Record<Action, string> = {
  feed: "fed",
  pat: "patted",
  coffee: "had coffee",
  sleep: "put to bed",
};

export function stamp({ updated, last, at }: PetState): string {
  if (updated === null) return "never updated";
  return `${last ? DONE[last] : "updated"} ${timeAgo(new Date(updated).toISOString(), at)}`;
}

type Layout = {
  name: string;
  border: number;
  right: number;
  meta: number;
  metaY: number;
  mood: number;
  moodY: number;
  // The meters hang under the mood, drawn in its pixels.
  metersY: number;
};

// Departure Mono sits on an 11px grid, so sizes that are multiples of 11 render crisp.
const WIDE: Layout = {
  name: "wide",
  border: 2,
  right: PET_WIDTH - 32,
  meta: 11,
  metaY: 45,
  mood: 33,
  moodY: 87,
  metersY: 105,
};
const NARROW: Layout = {
  name: "narrow",
  border: 4,
  right: PET_WIDTH - 34,
  meta: 22,
  metaY: 48,
  mood: 44,
  moodY: 102,
  metersY: 122,
};

// The mood's last letter ends a pixel short of `right`, and so do the meters.
function place({ right, mood, metersY }: Layout): string {
  const pixel = mood / 11;
  const left = right - (METERS_W + 1) * pixel;
  return `.meters{transform:translate(${left}px,${metersY}px) scale(${pixel})}`;
}

function layer(layout: Layout, theme: Theme, state: PetState, mood: Mood): string {
  const { border } = layout;
  return `<g class="${layout.name}">
<rect x="${border / 2}" y="${border / 2}" width="${PET_WIDTH - border}" height="${PET_HEIGHT - border}" fill="${theme.bg}" stroke="${theme.line}" stroke-width="${border}"/>
<text class="meta" x="${layout.right}" y="${layout.metaY}" font-size="${layout.meta}" fill="${theme.muted}" text-anchor="end">${stamp(state).toUpperCase()}</text>
<text x="${layout.right}" y="${layout.moodY}" font-size="${layout.mood}" fill="${theme.text}" text-anchor="end">${mood.toUpperCase()}</text>
</g>`;
}

export type PetCardOptions = { state: PetState; theme: Theme; font: string; seed: number };

export function renderPet({ state, theme, font, seed }: PetCardOptions): string {
  const mood = moodOf(state, state.at);
  const after = recentAction(state);
  const when = stamp(state);
  const title = `The chick is ${mood}. ${when[0].toUpperCase()}${when.slice(1)}.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PET_WIDTH}" height="${PET_HEIGHT}" viewBox="0 0 ${PET_WIDTH} ${PET_HEIGHT}" role="img" aria-labelledby="title">
<title id="title">${title}</title>
<style>
@font-face{font-family:"Departure Mono";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:400;font-style:normal}
text{font-family:"Departure Mono",ui-monospace,monospace;font-synthesis:none}
.meta{letter-spacing:1px}
.narrow{display:none}
.slot,.shadow{fill:${theme.muted};opacity:${FAINT}}
.slot{opacity:${EMPTY}}
${place(WIDE)}
@media (max-width:500px){.wide{display:none}.narrow{display:inline}${place(NARROW)}}
${cardStyle(mood, seed, after)}
</style>
${layer(WIDE, theme, state, mood)}
${layer(NARROW, theme, state, mood)}
${meters(state, theme === THEMES.light ? "light" : "dark")}
${creature(mood, theme, after)}
</svg>
`;
}
