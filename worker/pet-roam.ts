import { isWalker, LIFT, type Walker } from "./chick-side.ts";
import type { Mood } from "./pet-state.ts";

export const STRIDE = 8;
export const STOPS = { wide: [0, 192, 384], narrow: [0, 96, 184] };
export type RoamLayout = keyof typeof STOPS;

// The last leg has no rest: it stays home for what remains of the cycle.
type Leg = { to: number; rest?: number };
type Route = { frame: number; cycle: number; legs: Leg[] };
type Walk = { from: number; to: number; start: number; end: number; frames: number };

const ROUTES: Record<Walker, Route> = {
  happy: {
    frame: 100,
    cycle: 60000,
    legs: [{ to: 2, rest: 7200 }, { to: 0, rest: 18000 }, { to: 1, rest: 7600 }, { to: 0 }],
  },
  content: {
    frame: 150,
    cycle: 60000,
    legs: [{ to: 1, rest: 11400 }, { to: 2, rest: 11400 }, { to: 0 }],
  },
  hungry: {
    frame: 150,
    cycle: 30000,
    legs: [{ to: 1, rest: 5400 }, { to: 2, rest: 5400 }, { to: 0 }],
  },
  tired: { frame: 300, cycle: 45000, legs: [{ to: 1, rest: 15000 }, { to: 0 }] },
};

export function walks(mood: Walker, layout: RoamLayout): Walk[] {
  const { frame, cycle, legs } = ROUTES[mood];
  const pair = frame * 2;
  if (cycle % pair) throw new Error(`${mood}: the cycle is not a multiple of two frames`);
  let from = 0;
  let start = 0;
  let end = 0;
  const list = legs.map((leg): Walk => {
    const to = STOPS[layout][leg.to];
    const rest = leg.rest ?? 0;
    const frames = Math.abs(to - from) / STRIDE;
    if (!Number.isInteger(frames)) throw new Error(`${mood}: ${from} to ${to} is off the stride`);
    if (rest % pair) throw new Error(`${mood}: a rest is not a multiple of two frames`);
    end = start + frames * frame;
    const walk = { from, to, start, end, frames };
    from = to;
    start = Math.ceil(end / pair) * pair + rest;
    return walk;
  });
  if (end > cycle) throw new Error(`${mood}: the last walk ends after the cycle`);
  return list;
}

export function route(mood: Walker): { frame: number; lift: number; cycle: number } {
  const { frame, cycle } = ROUTES[mood];
  return { frame, lift: LIFT[mood], cycle };
}

type Key = [ms: number, style: string];

function keyframes(name: string, cycle: number, keys: Key[]): string {
  const blocks = keys.map(([ms, style], i) => {
    const at = `${Math.round((ms / cycle) * 100000) / 1000}%`;
    return `${i === keys.length - 1 && ms !== cycle ? `${at},100%` : at}{${style}}`;
  });
  return `@keyframes ${name}{${blocks.join("")}}`;
}

function shift(axis: "X" | "Y", units: number): string {
  return `transform:translate${axis}(${units === 0 ? "0" : `${units}px`})`;
}

const TRACKS: [name: string, keys: (walk: Walk) => Key[]][] = [
  [
    "roam",
    ({ from, to, start, end, frames }) => [
      [start, `${shift("X", from)};animation-timing-function:steps(${frames})`],
      [end, shift("X", to)],
    ],
  ],
  [
    "front",
    ({ start, end }) => [
      [start, "opacity:0"],
      [end, "opacity:1"],
    ],
  ],
  [
    "side",
    ({ start, end }) => [
      [start, "opacity:1"],
      [end, "opacity:0"],
    ],
  ],
  ["turn", ({ from, to, start }) => [[start, `transform:scaleX(${to > from ? 1 : -1})`]]],
];

function cycleKeys(name: string, [level, lifted]: [string, string]): string {
  return `@keyframes ${name}{0%,100%{${level}}50%{${lifted}}}`;
}

export function roamStyle(mood: Mood): { still: string; wide: string; narrow: string } | null {
  if (!isWalker(mood)) return null;
  const { frame, lift, cycle } = route(mood);
  const wide = walks(mood, "wide");
  const narrow = walks(mood, "narrow");
  const gaits: [name: string, styles: [string, string]][] = [
    ["stride", ["opacity:1", "opacity:0"]],
    ["pass", ["opacity:0", "opacity:1"]],
    ["gait", [shift("Y", 0), shift("Y", -lift)]],
  ];
  return {
    still: ".turn{transform-origin:92px 0}\n.side,.pass{opacity:0}",
    wide: [
      ...TRACKS.map(
        ([name, keys]) =>
          `.${name}{animation:${name} ${cycle}ms step-end infinite}\n${keyframes(name, cycle, wide.flatMap(keys))}`,
      ),
      ...gaits.map(
        ([name, styles]) =>
          `.${name}{animation:${name} ${frame * 2}ms step-end infinite}\n${cycleKeys(name, styles)}`,
      ),
    ].join("\n"),
    // An <img> can cross 500px while it loads: only renamed loops restart, so the feet need new names too.
    narrow: [
      ...[...TRACKS, ...gaits].map(([name]) => `.${name}{animation-name:${name}narrow}`),
      ...TRACKS.map(([name, keys]) => keyframes(`${name}narrow`, cycle, narrow.flatMap(keys))),
      ...gaits.map(([name, styles]) => cycleKeys(`${name}narrow`, styles)),
    ].join("\n"),
  };
}
