import type { Theme } from "../scripts/hero.ts";
import { type Mood, moodOf, type PetState } from "./pet-state.ts";

export const PET_WIDTH = 846;
export const PET_HEIGHT = 168;
// The creature is slopmachine's own drawing (IntakeChase.svelte), in its 46x34 viewBox units.
const VIEW_W = 46;
const VIEW_H = 34;
const SCALE = 4;
const CREATURE_X = 2;
// Where the feet land, 14px above the card's bottom edge.
const GROUND = PET_HEIGHT - 14;
// The game sizes its motion in CSS px on a 43.3px-wide drawing, so 1px there is this many units.
const UNIT = VIEW_W / 43.3;
// The hearts outlast the 900ms pat by 400ms, so the pat starts this long before each loop ends.
const PAT_LEAD = 1300;

const INK = {
  skin: "#f69bab",
  line: "#d6586f",
  limb: "#8d4554",
  blush: "#e4496d",
  lip: "#7f2a3e",
  white: "#ede2ec",
  pupil: "#0e0a14",
  glint: "#f7f2f7",
  heart: "#e5819b",
};

const HEART_PATH =
  "M6 10.6C6 10.6.7 6.9.7 4.1A2.9 2.9 0 0 1 6 2.9 2.9 2.9 0 0 1 11.3 4.1C11.3 6.9 6 10.6 6 10.6Z";
// The hearts leave 6px right of the mouth's mark (17.4px into the drawing) and 25px over the floor.
const HEARTS_X = (17.4 + 6) * UNIT;
const HEARTS_BOTTOM = VIEW_H - 23 * UNIT;
const HEARTS = [
  { vx: -7, size: 9, delay: 0 },
  { vx: 5, size: 7, delay: 140 },
  { vx: -2, size: 6, delay: 300 },
].map((heart) => {
  const size = heart.size * UNIT;
  return { ...heart, size, cy: HEARTS_BOTTOM - size / 2 };
});

type Key = [at: number, style: string, ease?: string];
type Motion = {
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

function num(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

function px(value: number): string {
  return `${num(value * UNIT)}px`;
}

function hop(y: number, sx: number, sy: number, deg: number): string {
  return `transform:translateY(${px(y)}) scale(${sx},${sy}) rotate(${deg}deg)`;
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

const PAT: Motion[] = [
  {
    selector: ".hop",
    name: "hop",
    ms: 900,
    ease: "ease",
    keys: [
      [0, hop(0, 1, 1, 0), "cubic-bezier(0.7,0,0.9,0.4)"],
      [10, hop(0, 1.11, 0.88, 0), "cubic-bezier(0.15,0.8,0.4,1)"],
      [30, hop(-4.4, 0.94, 1.08, -5), "cubic-bezier(0.5,0,0.9,0.45)"],
      [46, hop(0, 1.08, 0.92, 0), "cubic-bezier(0.15,0.8,0.4,1)"],
      [62, hop(-2.4, 0.97, 1.04, 5), "cubic-bezier(0.5,0,0.9,0.45)"],
      [78, hop(0, 1.05, 0.95, 0), "cubic-bezier(0.2,0.75,0.4,1)"],
      [100, hop(0, 1, 1, 0)],
    ],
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
      [0, "transform:scale(1);opacity:.55"],
      [18, "transform:scale(1.34);opacity:.95"],
      [68, "transform:scale(1.2);opacity:.9"],
      [100, "transform:scale(1);opacity:.55"],
    ],
  },
  {
    selector: ".smile",
    name: "smile",
    ms: 900,
    ease: "ease-out",
    keys: [
      [0, "transform:scale(1)"],
      [20, "transform:scale(1.28,1.44)"],
      [68, "transform:scale(1.16,1.28)"],
      [100, "transform:scale(1)"],
    ],
  },
  {
    selector: ".arm",
    name: "wave",
    ms: 900,
    ease: "ease-in-out",
    keys: [
      [0, "transform:rotate(0deg)"],
      [18, "transform:rotate(-26deg)"],
      [40, "transform:rotate(10deg)"],
      [62, "transform:rotate(-18deg)"],
      [82, "transform:rotate(4deg)"],
      [100, "transform:rotate(0deg)"],
    ],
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

// The pat's held pose: eyes shut, cheeks and smile up.
const SQUINT =
  ".eye{transform:scaleY(.2)}.blush{transform:scale(1.2);opacity:.9}.smile{transform:scale(1.16,1.28)}";
const FLAT = "transform:scale(1.11,.88)";

type Pose = { still: string; motion: string; hearts: boolean };

const POSES: Record<Mood, Pose> = {
  happy: { still: SQUINT + heartsAt(250), motion: `${pat(60000)}\n${BREATH}`, hearts: true },
  content: { still: "", motion: `${pat(60000)}\n${BREATH}`, hearts: true },
  asleep: {
    still: `${SQUINT}.hop{${FLAT}}`,
    motion: `.hop{animation:breathe 2s ease-in-out infinite alternate}\n@keyframes breathe{from{${FLAT}}to{transform:scale(1.08,.92)}}`,
    hearts: false,
  },
  hungry: { still: "", motion: IDLE, hearts: false },
  tired: { still: "", motion: IDLE, hearts: false },
  grumpy: { still: "", motion: IDLE, hearts: false },
};

const BASE = `.hop{transform-origin:23px 34px}
.breath{transform-origin:25px 33px}
.arm{transform-origin:37.4px 19.5px}
.eye,.blush,.smile{transform-box:fill-box;transform-origin:center}
.blush{opacity:.55}
.rise{opacity:0}
${HEARTS.map(({ cy }, i) => `.rise.h${i}{transform-origin:${num(HEARTS_X)}px ${num(cy)}px}`).join("")}`;

function style(pose: Pose): string {
  const motion =
    pose.motion && `\n@media (prefers-reduced-motion:no-preference){\n${pose.motion}\n}`;
  return `${BASE}\n${pose.still}${motion}`;
}

function eye(
  x: number,
  y: number,
  rx: number,
  ry: number,
  pupil: [number, number, number, number],
  glint: [number, number, number],
): string {
  const [cx, cy, prx, pry] = pupil;
  const [gx, gy, gr] = glint;
  // The kind creature's pupils are 1.34 times the size of the hungry one's.
  return `<g class="eye"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${INK.white}"/><ellipse cx="${cx}" cy="${cy}" rx="${num(prx * 1.34)}" ry="${num(pry * 1.34)}" fill="${INK.pupil}"/><circle cx="${gx}" cy="${gy}" r="${gr}" fill="${INK.glint}"/></g>`;
}

const BODY = `<g class="hop">
<g transform="matrix(1 0 0 0.78 0 7.26)">
<g class="breath">
<circle cx="25" cy="19" r="14" fill="${INK.skin}" stroke="${INK.line}" stroke-width="0.9"/>
<g fill="${INK.limb}" stroke="${INK.line}" stroke-width="0.7">
<ellipse cx="32.5" cy="31.9" rx="4.6" ry="2.4"/>
<ellipse cx="17.5" cy="31.9" rx="4.6" ry="2.4"/>
<ellipse class="arm" cx="37.4" cy="21.5" rx="2.5" ry="3.4"/>
</g>
<path class="smile" d="M18.7 19.3Q20.9 22.5 23.1 19.4" fill="none" stroke="${INK.lip}" stroke-linecap="round"/>
<ellipse class="blush" cx="24.1" cy="15.7" rx="2.2" ry="1.3" fill="${INK.blush}"/>
<ellipse class="blush" cx="31.4" cy="14.5" rx="2" ry="1.2" fill="${INK.blush}"/>
${eye(21.5, 11.8, 2.4, 3, [20.9, 12.3, 1.2, 1.7], [21.4, 11.1, 0.55])}
${eye(28.6, 10.2, 2.3, 2.9, [28, 10.7, 1.15, 1.6], [28.5, 9.5, 0.5])}
</g>
</g>
</g>`;

const HEART_MARKUP = HEARTS.map(({ size }, i) => {
  const x = num(HEARTS_X - size / 2);
  const y = num(HEARTS_BOTTOM - size);
  return `<g class="drift h${i}"><g class="rise h${i}"><path transform="translate(${x} ${y}) scale(${num(size / 12)})" d="${HEART_PATH}" fill="${INK.heart}" stroke="${INK.line}" stroke-width="0.7"/></g></g>`;
}).join("\n");

function creature(pose: Pose): string {
  const y = GROUND - VIEW_H * SCALE;
  const hearts = pose.hearts ? `\n${HEART_MARKUP}` : "";
  // Clipped inside the thicker border, so rising hearts slip under it.
  return `<clipPath id="pen"><rect y="4" width="${PET_WIDTH}" height="${PET_HEIGHT - 8}"/></clipPath>
<g clip-path="url(#pen)">
<svg x="${CREATURE_X}" y="${y}" width="${VIEW_W * SCALE}" height="${VIEW_H * SCALE}" viewBox="0 0 ${VIEW_W} ${VIEW_H}" overflow="visible">
${BODY}${hearts}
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
};
const NARROW: Layout = {
  name: "narrow",
  border: 4,
  right: PET_WIDTH - 34,
  meta: 22,
  metaY: 48,
  mood: 44,
  moodY: 102,
};

function layer(layout: Layout, theme: Theme, state: PetState, mood: Mood): string {
  const { border } = layout;
  return `<g class="${layout.name}">
<rect x="${border / 2}" y="${border / 2}" width="${PET_WIDTH - border}" height="${PET_HEIGHT - border}" fill="${theme.bg}" stroke="${theme.line}" stroke-width="${border}"/>
<text class="meta" x="${layout.right}" y="${layout.metaY}" font-size="${layout.meta}" fill="${theme.muted}" text-anchor="end">${stamp(state.updated).toUpperCase()}</text>
<text x="${layout.right}" y="${layout.moodY}" font-size="${layout.mood}" fill="${theme.accent}" text-anchor="end">${mood.toUpperCase()}</text>
</g>`;
}

export type PetCardOptions = { state: PetState; theme: Theme; font: string };

export function renderPet({ state, theme, font }: PetCardOptions): string {
  const mood = moodOf(state, state.at);
  const pose = POSES[mood];
  const when = stamp(state.updated);
  const title = `The Slop Machine creature is ${mood}. ${when[0].toUpperCase()}${when.slice(1)}.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PET_WIDTH}" height="${PET_HEIGHT}" viewBox="0 0 ${PET_WIDTH} ${PET_HEIGHT}" role="img" aria-labelledby="title">
<title id="title">${title}</title>
<style>
@font-face{font-family:"Departure Mono";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:400;font-style:normal}
text{font-family:"Departure Mono",ui-monospace,monospace;font-synthesis:none}
.meta{letter-spacing:1px}
.narrow{display:none}
@media (max-width:500px){.wide{display:none}.narrow{display:inline}}
${style(pose)}
</style>
${layer(WIDE, theme, state, mood)}
${layer(NARROW, theme, state, mood)}
${creature(pose)}
</svg>
`;
}
