import { THEMES, type Theme } from "../scripts/hero.ts";
import { CHICK_H, CHICK_W, chick } from "./chick.ts";
import { METERS_W, meters } from "./meters.ts";
import { type Mood, moodOf, type PetState } from "./pet-state.ts";

export const PET_WIDTH = 846;
export const PET_HEIGHT = 168;
const CREATURE_X = 8;
// Where the feet land, 14px above the card's bottom edge.
const GROUND = PET_HEIGHT - 14;
// The pat is slopmachine's, sized in CSS px on a 43.3px-wide creature, so 1px there is this many units.
const UNIT = CHICK_W / 43.3;
// The hearts outlast the 900ms pat by 400ms, so the pat starts this long before each loop ends.
const PAT_LEAD = 1300;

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
  // Keys in ms that repeat about every IDLE_EVERY ms while waiting for the pat.
  idle?: Key[];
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

const HOP: HopKey[] = [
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

// The game blinks every 6.4s.
const IDLE_EVERY = 6400;
const BLINK: Key[] = [
  [0, "transform:scaleY(1)"],
  [192, "transform:scaleY(.1)"],
  [512, "transform:scaleY(1)"],
];

const BREATH =
  ".breath{animation:breath 3400ms ease-in-out infinite alternate}\n@keyframes breath{from{transform:scale(1,1)}to{transform:scale(1.015,.98)}}";

const IDLE = `.eye{animation:blink 6400ms ease-in-out infinite}\n@keyframes blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}\n${BREATH}`;

// A squash on every beat and a lean to the other side on each, with a note leaving every other beat.
const BEAT = 1000;
const NOTE_STILL = ".n0{opacity:1;transform:translate(6px,-14px)}";
const MUSIC = `.breath{animation:beat ${BEAT}ms ease-in-out infinite}
@keyframes beat{0%,100%{transform:scale(1,1)}50%{transform:scale(1.02,.965)}}
.lean{animation:sway ${BEAT}ms ease-in-out -${BEAT / 2}ms infinite alternate}
@keyframes sway{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
.note{animation:note ${BEAT * 4}ms linear infinite}
.n1{animation-delay:-${BEAT * 2}ms}
@keyframes note{0%{transform:translate(0,0) scale(.3);opacity:0}10%{transform:translate(2px,-5px) scale(1);opacity:1}45%{transform:translate(8px,-20px) scale(1);opacity:1}70%,100%{transform:translate(12px,-32px) scale(.85);opacity:0}}`;

// One Z after another on each out-breath, the nearest first.
const ZS = [0, 1, 2]
  .map((i) => {
    const out = 22 + i * 4;
    const back = 50 + i * 12;
    return `.z${i}{animation:z${i} 4s ease-in-out infinite}\n@keyframes z${i}{0%,${out}%,${back + 10}%,100%{transform:translate(0,0) scale(1);opacity:1}${out + 15}%{transform:translate(3px,-5px) scale(1);opacity:0}${back}%{transform:translate(-3px,4px) scale(.5);opacity:0}}`;
  })
  .join("\n");

const THROB =
  ".vein{animation:throb 2400ms ease-in-out infinite}\n@keyframes throb{0%,36%,100%{transform:scale(1)}9%{transform:scale(1.3)}18%{transform:scale(1.05)}27%{transform:scale(1.22)}}";

// The glance goes straight down, at the feed button under the chick.
const GLANCE = [
  [".look", "look", "translateY(0)", "translateY(3px)"],
  [".hop", "dip", "scale(1,1)", "scale(1.03,.95)"],
]
  .map(
    ([selector, name, rest, down]) =>
      `${selector}{animation:${name} 6400ms ease-in-out infinite}\n@keyframes ${name}{0%,38%,68%,100%{transform:${rest}}44%,62%{transform:${down}}}`,
  )
  .join("\n");

const DRIP =
  ".drool{animation:drip 3200ms ease-in infinite}\n@keyframes drip{0%{transform:translateY(0) scale(1,1);opacity:1}45%{transform:translateY(0) scale(.9,1.35);opacity:1}64%{transform:translateY(18px) scale(.8,1.1);opacity:1}70%{transform:translateY(24px) scale(.8,1.1);opacity:0}72%{transform:translateY(0) scale(0,0);opacity:0;animation-timing-function:ease-out}100%{transform:translateY(0) scale(1,1);opacity:1}}";

// The jerk back ends just before the blink.
const NOD =
  ".lean{animation:nod 6400ms ease-in-out infinite}\n@keyframes nod{0%,90%,100%{transform:rotate(0deg) translateY(0)}30%{transform:rotate(0deg) translateY(0);animation-timing-function:cubic-bezier(.5,0,.9,.6)}80%{transform:rotate(-6deg) translateY(1px);animation-timing-function:cubic-bezier(.2,.8,.3,1)}84%{transform:rotate(2deg) translateY(-1.5px)}}";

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
    selector: ".eye",
    name: "squint",
    ms: 900,
    ease: "ease-in-out",
    idle: BLINK,
    keys: [
      [0, "transform:scaleY(1)"],
      [12, "transform:scaleY(.2)"],
      [64, "transform:scaleY(.2)"],
      [84, "transform:scaleY(1)"],
      [100, "transform:scaleY(1)"],
    ],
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
    selector: ".beak",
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
        return [at, `transform:rotate(${deg}deg)`];
      }),
    }),
  ),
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

function percent(ms: number, cycle: number): string {
  return `${num((ms / cycle) * 100)}%`;
}

// Holds the first key until the motion starts and the last one to the end of the loop.
function keyframes({ name, ms, delay = 0, keys, idle = [] }: Motion, cycle: number): string {
  const wait = cycle - PAT_LEAD;
  const start = wait + delay;
  const slots = Math.max(1, Math.round(wait / IDLE_EVERY));
  const timed = [
    ...Array.from({ length: slots }, (_, slot) => ((slot + 0.5) * wait) / slots).flatMap((from) =>
      idle.map(([at, style, ease]): Key => [from + at, style, ease]),
    ),
    ...keys.map(([at, style, ease]): Key => [start + (ms * at) / 100, style, ease]),
  ];
  const frames = timed.map(([at, style, ease], i) => {
    let selector = percent(at, cycle);
    if (i === 0) selector = `0%,${selector}`;
    if (i === timed.length - 1 && selector !== "100%") selector = `${selector},100%`;
    return `${selector}{${style}${ease ? `;animation-timing-function:${ease}` : ""}}`;
  });
  return `@keyframes ${name}{${frames.join("")}}`;
}

function pat(cycle: number): string {
  return PAT.map(
    (motion) =>
      `${motion.selector}{animation:${motion.name} ${cycle}ms ${motion.ease} infinite}\n${keyframes(motion, cycle)}`,
  ).join("\n");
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

const PATTED = `${pat(60000)}\n${MUSIC}`;

type Pose = { still: string; motion: string; hearts: boolean };

const POSES: Record<Mood, Pose> = {
  happy: { still: heartsAt(250), motion: PATTED, hearts: true },
  content: { still: NOTE_STILL, motion: PATTED, hearts: true },
  asleep: {
    still: "",
    motion: `.hop{animation:breathe 2s ease-in-out infinite alternate}\n@keyframes breathe{from{transform:scale(1,1)}to{transform:scale(.98,1.03)}}\n${ZS}`,
    hearts: false,
  },
  hungry: { still: "", motion: `${IDLE}\n${GLANCE}\n${DRIP}`, hearts: false },
  // The nod pivots near the left foot, so the body does not sink over it.
  tired: {
    still: ".lean{transform-origin:78px 124px}",
    motion: `${IDLE}\n${NOD}`,
    hearts: false,
  },
  grumpy: { still: "", motion: `${IDLE}\n${THROB}`, hearts: false },
};

const BASE = `.hop,.breath{transform-origin:92px 134px}
.wing.l{transform-origin:50px 91px}
.wing.r{transform-origin:134px 91px}
.lean{transform-origin:92px 124px}
.eye,.blush,.beak,.vein,.z,.note,.shadow{transform-box:fill-box;transform-origin:center}
.drool{transform-box:fill-box;transform-origin:50% 0}
.rise,.note{opacity:0}
${HEARTS.map(({ cy }, i) => `.rise.h${i}{transform-origin:${num(HEARTS_X)}px ${num(cy)}px}`).join("")}`;

export function poseStyle(mood: Mood): string {
  const pose = POSES[mood];
  const motion =
    pose.motion && `\n@media (prefers-reduced-motion:no-preference){\n${pose.motion}\n}`;
  return `${BASE}\n${pose.still}${motion}`;
}

export const HEART_MARKUP = HEARTS.map(
  ({ size }, i) =>
    `<g class="drift h${i}"><text class="rise h${i}" x="${HEARTS_X}" y="${HEARTS_BOTTOM}" font-size="${size}" fill="${HEART_INK}" text-anchor="middle">♥</text></g>`,
).join("\n");

function creature(mood: Mood, pose: Pose, theme: Theme): string {
  const y = GROUND - CHICK_H;
  const hearts = pose.hearts ? `\n${HEART_MARKUP}` : "";
  // Clipped inside the thicker border, so rising hearts slip under it.
  return `<clipPath id="pen"><rect y="4" width="${PET_WIDTH}" height="${PET_HEIGHT - 8}"/></clipPath>
<g clip-path="url(#pen)">
<svg x="${CREATURE_X}" y="${y}" width="${CHICK_W}" height="${CHICK_H}" viewBox="0 0 ${CHICK_W} ${CHICK_H}" overflow="visible">
${chick(mood, theme.muted)}${hearts}
</svg>
</g>`;
}

export function stamp(updated: number | null): string {
  if (updated === null) return "never updated";
  return `updated ${new Date(updated).toISOString().slice(0, 16).replace("T", " ")} UTC`;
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
<text class="meta" x="${layout.right}" y="${layout.metaY}" font-size="${layout.meta}" fill="${theme.muted}" text-anchor="end">${stamp(state.updated).toUpperCase()}</text>
<text x="${layout.right}" y="${layout.moodY}" font-size="${layout.mood}" fill="${theme.text}" text-anchor="end">${mood.toUpperCase()}</text>
</g>`;
}

export type PetCardOptions = { state: PetState; theme: Theme; font: string };

export function renderPet({ state, theme, font }: PetCardOptions): string {
  const mood = moodOf(state, state.at);
  const pose = POSES[mood];
  const when = stamp(state.updated);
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
${poseStyle(mood)}
</style>
${layer(WIDE, theme, state, mood)}
${layer(NARROW, theme, state, mood)}
${meters(state, theme === THEMES.light ? "light" : "dark")}
${creature(mood, pose, theme)}
</svg>
`;
}
