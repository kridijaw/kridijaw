import { LIFT, type Walker } from "./chick-side.ts";

export const CYCLE = 180000;
export const FAR = 23;
// The hearts outlast the 900ms pat by 400ms, so a pat takes this long.
export const PAT_LEAD = 1300;
export const LAST_REST = 2000;

// Keeps a pat clear of both ends of its rest.
const PAT_MARGIN = 500;

type Span = [from: number, to: number];

export type Gait = "walk" | "dash" | "skip";
export type PauseKind = "rest" | "halt" | "look" | "peck";
// Times are in ms and places in slots.
export type Move = { kind: Gait; start: number; end: number; from: number; to: number };
export type Pause = { kind: PauseKind; start: number; end: number; at: number; spans: Span[] };
export type Beat = Move | Pause;
export type Script = { mood: Walker; cycle: number; beats: Beat[]; pats: number[] };

export function isMove(beat: Beat): beat is Move {
  return "to" in beat;
}

type Step = { frame: number; lift: number; most: number };

export const GAITS: Record<Walker, Partial<Record<Gait, Step>>> = {
  happy: {
    walk: { frame: 100, lift: LIFT.happy, most: 24 },
    skip: { frame: 120, lift: 12, most: 12 },
    dash: { frame: 50, lift: 4, most: 10 },
  },
  content: { walk: { frame: 150, lift: LIFT.content, most: 16 } },
  hungry: {
    walk: { frame: 150, lift: LIFT.hungry, most: 20 },
    dash: { frame: 75, lift: 4, most: 10 },
  },
  tired: { walk: { frame: 300, lift: LIFT.tired, most: 8 } },
};

type Weights<T> = [value: T, weight: number][];
type Habit = {
  least: number;
  reach: number;
  gaits: Weights<Gait>;
  pauses: Weights<PauseKind>;
  rest: Span;
  pats: number;
};

const HABITS: Record<Walker, Habit> = {
  happy: {
    least: 4,
    reach: FAR,
    gaits: [
      ["walk", 5],
      ["skip", 3],
      ["dash", 2],
    ],
    pauses: [
      ["rest", 5],
      ["look", 2],
      ["halt", 2],
    ],
    rest: [3000, 8000],
    pats: 3,
  },
  content: {
    least: 3,
    reach: FAR,
    gaits: [["walk", 1]],
    pauses: [
      ["rest", 5],
      ["peck", 3],
      ["look", 2],
      ["halt", 1],
    ],
    rest: [6000, 14000],
    pats: 2,
  },
  hungry: {
    least: 3,
    reach: FAR,
    gaits: [
      ["walk", 6],
      ["dash", 4],
    ],
    pauses: [
      ["rest", 3],
      ["peck", 5],
      ["look", 2],
      ["halt", 1],
    ],
    rest: [2500, 6000],
    pats: 0,
  },
  tired: {
    least: 2,
    reach: 12,
    gaits: [["walk", 1]],
    pauses: [
      ["rest", 8],
      ["look", 1],
      ["halt", 1],
    ],
    rest: [10000, 20000],
    pats: 0,
  },
};

type Random = () => number;

// mulberry32
export function random(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

function whole(next: Random, from: number, to: number): number {
  return from + Math.floor(next() * (to - from + 1));
}

function weighted<T>(next: Random, options: Weights<T>): T {
  let roll = next() * options.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [value, weight] of options) {
    roll -= weight;
    if (roll < 0) return value;
  }
  return options[options.length - 1][0];
}

function stepOf(mood: Walker, gait: Gait): Step {
  const step = GAITS[mood][gait];
  if (!step) throw new Error(`${mood} does not ${gait}`);
  return step;
}

function roundUp(ms: number, step: number): number {
  return Math.ceil(ms / step) * step;
}

// Its spans count from the start of the pause.
type Stop = { kind: PauseKind; ms: number; spans: Span[] };

function drawStop(next: Random, { pauses, rest }: Habit, frame: number): Stop {
  const kind = weighted(next, pauses);
  switch (kind) {
    case "rest":
      return { kind, ms: whole(next, rest[0] / 100, rest[1] / 100) * 100, spans: [] };
    case "halt":
      return { kind, ms: whole(next, 3, 8) * frame, spans: [] };
    case "look": {
      const back = (3 + whole(next, 6, 12)) * frame;
      return { kind, ms: back + 4 * frame, spans: [[3 * frame, back]] };
    }
    case "peck": {
      const pecks = whole(next, 2, 4);
      const spans = Array.from({ length: pecks }, (_, i): Span => {
        const from = (3 + 3 * i) * frame;
        return [from, from + frame];
      });
      return { kind, ms: (6 + 3 * pecks) * frame, spans };
    }
  }
}

function drawPats(next: Random, beats: Beat[], most: number): number[] {
  const rests = beats.filter(
    (beat): beat is Pause =>
      beat.kind === "rest" &&
      beat.end - beat.start >= PAT_LEAD + 2 * PAT_MARGIN &&
      beat.at <= FAR - 2,
  );
  return Array.from({ length: Math.min(most, rests.length) }, () => {
    const [{ start, end }] = rests.splice(whole(next, 0, rests.length - 1), 1);
    const room = end - start - PAT_LEAD - 2 * PAT_MARGIN;
    return start + PAT_MARGIN + whole(next, 0, Math.floor(room / 100)) * 100;
  }).sort((a, b) => a - b);
}

export function script(mood: Walker, seed: number): Script {
  const habit = HABITS[mood];
  const next = random(seed);
  const walk = stepOf(mood, "walk").frame;
  const lasts = (gait: Gait, from: number, to: number) =>
    Math.abs(to - from) * 2 * stepOf(mood, gait).frame;
  const beats: Beat[] = [];
  const home = whole(next, 0, habit.reach);

  function drawPair(from: number) {
    const gait = weighted(next, habit.gaits);
    const { most } = stepOf(mood, gait);
    const targets = Array.from({ length: habit.reach + 1 }, (_, slot) => slot).filter((slot) => {
      const slots = Math.abs(slot - from);
      return slots >= habit.least && slots <= most;
    });
    const to = targets[whole(next, 0, targets.length - 1)];
    return { gait, from, to, ms: lasts(gait, from, to), stop: drawStop(next, habit, walk) };
  }

  let now = 0;
  let pair = drawPair(home);
  let pause: Pause;
  while (true) {
    const { gait, from, to, ms, stop } = pair;
    const start = now + ms;
    beats.push({ kind: gait, start: now, end: start, from, to });
    pause = {
      kind: stop.kind,
      start,
      end: start + stop.ms,
      at: to,
      spans: stop.spans.map(([a, b]): Span => [start + a, start + b]),
    };
    beats.push(pause);
    pair = drawPair(to);
    now = roundUp(pause.end, 2 * stepOf(mood, pair.gait).frame);
    const homeward = roundUp(now + pair.ms + pair.stop.ms, 2 * walk);
    if (homeward + lasts("walk", pair.to, home) + LAST_REST > CYCLE) break;
    pause.end = now;
  }

  pause.end = roundUp(pause.end, 2 * walk);
  if (pause.at === home && pause.kind === "rest") {
    pause.end = CYCLE;
  } else {
    let { end } = pause;
    if (pause.at !== home) {
      const start = end;
      end += lasts("walk", pause.at, home);
      beats.push({ kind: "walk", start, end, from: pause.at, to: home });
    }
    beats.push({ kind: "rest", start: end, end: CYCLE, at: home, spans: [] });
  }
  return { mood, cycle: CYCLE, beats, pats: drawPats(next, beats, habit.pats) };
}
