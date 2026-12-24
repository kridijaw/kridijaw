import { LIFT, type Walker } from "./chick-side.ts";
import { type ActName, lasts, repertoire, type Turn } from "./pet-acts.ts";
import type { Action, Mood } from "./pet-state.ts";

export const CYCLE = 180000;
export const FAR = 23;
// The hearts outlast the 900ms pat by 400ms, so a pat takes this long.
export const PAT_LEAD = 1300;
export const LAST_REST = 2000;
// The farthest slot where the hearts of a pat stay clear of the timestamp.
const PAT_REACH = FAR - 2;

const TWIRL = { lead: 500, quarter: 110, tail: 700 };

type Span = [from: number, to: number];

export type Gait = "walk" | "dash" | "skip" | "waddle";
export type PauseKind = "rest" | "halt" | "look" | "peck" | "twirl";
// Times are in ms and places in slots.
export type Move = { kind: Gait; start: number; end: number; from: number; to: number };
export type Pause = { kind: PauseKind; start: number; end: number; at: number; spans: Span[] };
export type Beat = Move | Pause;
export type Script = Show & { mood: Walker; beats: Beat[] };

export function isMove(beat: Beat): beat is Move {
  return "to" in beat;
}

type Step = { frame: number; lift: number; most: number };

export const GAITS: Record<Walker, Partial<Record<Gait, Step>>> = {
  happy: {
    walk: { frame: 100, lift: LIFT.happy, most: 24 },
    skip: { frame: 120, lift: 12, most: 12 },
    dash: { frame: 50, lift: 4, most: 10 },
    waddle: { frame: 200, lift: 0, most: 14 },
  },
  content: {
    walk: { frame: 150, lift: LIFT.content, most: 16 },
    waddle: { frame: 240, lift: 0, most: 10 },
  },
  hungry: {
    walk: { frame: 150, lift: LIFT.hungry, most: 20 },
    dash: { frame: 75, lift: 4, most: 10 },
    waddle: { frame: 200, lift: 0, most: 12 },
  },
  tired: {
    walk: { frame: 300, lift: LIFT.tired, most: 6 },
    waddle: { frame: 400, lift: 0, most: 6 },
  },
};

type Weights<T> = [value: T, weight: number][];
type Habit = {
  least: number;
  reach: number;
  gaits: Weights<Gait>;
  pauses: Weights<PauseKind>;
  // How many acts a rest holds.
  acts: Span;
};

const HABITS: Record<Walker, Habit> = {
  happy: {
    least: 4,
    reach: FAR,
    gaits: [
      ["waddle", 5],
      ["skip", 3],
      ["walk", 2],
      ["dash", 1],
    ],
    pauses: [
      ["rest", 9],
      ["twirl", 3],
      ["look", 1],
    ],
    acts: [1, 2],
  },
  content: {
    least: 3,
    reach: FAR,
    gaits: [
      ["waddle", 3],
      ["walk", 2],
    ],
    pauses: [
      ["rest", 9],
      ["peck", 2],
      ["look", 1],
      ["halt", 1],
    ],
    acts: [1, 3],
  },
  hungry: {
    least: 3,
    reach: FAR,
    gaits: [
      ["waddle", 5],
      ["walk", 2],
      ["dash", 2],
    ],
    pauses: [
      ["rest", 9],
      ["peck", 3],
      ["look", 1],
    ],
    acts: [1, 2],
  },
  tired: {
    least: 2,
    reach: 12,
    gaits: [
      ["waddle", 3],
      ["walk", 2],
    ],
    pauses: [
      ["rest", 9],
      ["look", 1],
      ["halt", 1],
    ],
    acts: [1, 3],
  },
};

// How long the chick just faces the visitor between two acts.
export const CALM: Record<Mood, Span> = {
  happy: [1200, 2800],
  content: [1800, 4200],
  hungry: [1200, 2800],
  tired: [2500, 6000],
  grumpy: [2200, 5000],
  asleep: [4000, 9000],
};

// Besides the greeting.
const MOST_PATS = 2;
const PAT_WEIGHT = 4;
const GREETING = 400;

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

// A waddle to the left starts on the other foot, half a loop later.
export function leadIn({ kind, from, to }: Pick<Move, "kind" | "from" | "to">, frame: number) {
  return kind === "waddle" && to < from ? frame : 0;
}

type Item = { act: ActName | "pat"; start: number };

function isPat(item: Item): item is Item & { act: "pat" } {
  return item.act === "pat";
}

function isTurn(item: Item): item is Turn {
  return !isPat(item);
}

export function takesPats(mood: Mood, after?: Action): boolean {
  return mood === "happy" || mood === "content" || after === "pat";
}

function spent(act: Item["act"]): number {
  return act === "pat" ? PAT_LEAD : lasts(act);
}

function draws(mood: Mood, next: Random, after?: Action) {
  const acts = repertoire(mood, after);
  let pats = takesPats(mood, after) ? MOST_PATS : 0;
  let last: Item["act"] | undefined;
  const calm = () => whole(next, CALM[mood][0] / 100, CALM[mood][1] / 100) * 100;
  const item = (start: number, patted: boolean): Item & { end: number } => {
    const options: Weights<Item["act"]> = acts.filter(([act]) => act !== last);
    if (patted && pats > 0 && last !== "pat") options.push(["pat", PAT_WEIGHT]);
    const act = weighted(next, options);
    last = act;
    if (act === "pat") pats--;
    return { act, start, end: start + spent(act) };
  };
  // A pat is short, so it greets twice.
  const greeting = (): { items: Item[]; end: number } => {
    const act = after === "pat" ? "pat" : acts[0][0];
    const starts = act === "pat" ? [GREETING, GREETING + PAT_LEAD] : [GREETING];
    last = act;
    return {
      items: starts.map((start) => ({ act, start })),
      end: starts[starts.length - 1] + spent(act),
    };
  };
  // Acts from `from` on, as many as leave the chick calm before `to`.
  const fill = (from: number, to: number, patted: boolean): Item[] => {
    const items: Item[] = [];
    let now = from + calm();
    while (true) {
      const before = { pats, last };
      const { end, ...drawn } = item(now, patted);
      if (end + CALM[mood][0] > to) {
        ({ pats, last } = before);
        return items;
      }
      items.push(drawn);
      now = end + calm();
    }
  };
  return { calm, item, greeting, fill };
}

function sorted(items: Item[]): { acts: Turn[]; pats: number[] } {
  return { acts: items.filter(isTurn), pats: items.filter(isPat).map(({ start }) => start) };
}

export type Show = { cycle: number; acts: Turn[]; pats: number[] };

// What a chick does that stays where it is.
export function stay(mood: Mood, seed: number, after?: Action): Show {
  const { greeting, fill } = draws(mood, random(seed), after);
  const { items, end } = greeting();
  return { cycle: CYCLE, ...sorted([...items, ...fill(end, CYCLE, true)]) };
}

// Its spans and items count from the start of the pause.
type Stop = { kind: PauseKind; ms: number; spans: Span[]; items: Item[] };

export function script(mood: Walker, seed: number, after?: Action): Script {
  const habit = HABITS[mood];
  const next = random(seed);
  const { calm, item, greeting, fill } = draws(mood, next, after);
  const walk = stepOf(mood, "walk").frame;
  const moves = (gait: Gait, from: number, to: number) =>
    Math.abs(to - from) * 2 * stepOf(mood, gait).frame;

  function drawStop(at: number): Stop {
    const kind = weighted(next, habit.pauses);
    const still = { kind, spans: [], items: [] };
    switch (kind) {
      case "rest": {
        let ms = calm();
        const items = Array.from({ length: whole(next, ...habit.acts) }, () => {
          const { end, ...drawn } = item(ms, at <= PAT_REACH);
          ms = end + calm();
          return drawn;
        });
        return { ...still, ms, items };
      }
      case "halt":
        return { ...still, ms: whole(next, 3, 6) * walk };
      case "look": {
        const back = (3 + whole(next, 6, 9)) * walk;
        return { ...still, ms: back + 4 * walk, spans: [[3 * walk, back]] };
      }
      case "peck": {
        const pecks = whole(next, 2, 4);
        const spans = Array.from({ length: pecks }, (_, i): Span => {
          const from = (3 + 3 * i) * walk;
          return [from, from + walk];
        });
        return { ...still, ms: (6 + 3 * pecks) * walk, spans };
      }
      case "twirl": {
        const spans = Array.from({ length: 2 }, (_, i): Span => {
          const from = TWIRL.lead + i * 4 * TWIRL.quarter;
          return [from, from + 3 * TWIRL.quarter];
        });
        return { ...still, ms: TWIRL.lead + 8 * TWIRL.quarter + TWIRL.tail, spans };
      }
    }
  }

  const home = whole(next, 0, after === "pat" ? Math.min(habit.reach, PAT_REACH) : habit.reach);

  function drawPair(from: number) {
    const gait = weighted(next, habit.gaits);
    const { most } = stepOf(mood, gait);
    const targets = Array.from({ length: habit.reach + 1 }, (_, slot) => slot).filter((slot) => {
      const slots = Math.abs(slot - from);
      return slots >= habit.least && slots <= most;
    });
    const to = targets[whole(next, 0, targets.length - 1)];
    return { gait, from, to, ms: moves(gait, from, to), stop: drawStop(to) };
  }

  const { items, end: greeted } = greeting();
  let pair = drawPair(home);
  let pause: Pause = { kind: "rest", start: 0, end: greeted + calm(), at: home, spans: [] };
  const beats: Beat[] = [pause];
  while (true) {
    const { frame } = stepOf(mood, pair.gait);
    const lead = leadIn({ ...pair, kind: pair.gait }, frame);
    const now = roundUp(pause.end - lead, 2 * frame) + lead;
    const homeward = roundUp(now + pair.ms + pair.stop.ms, 2 * walk);
    if (homeward + moves("walk", pair.to, home) + LAST_REST > CYCLE) break;
    pause.end = now;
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
    items.push(...stop.items.map((one): Item => ({ ...one, start: start + one.start })));
    pair = drawPair(to);
  }

  let end = roundUp(pause.end, 2 * walk);
  pause.end = end;
  if (pause.at !== home) {
    const start = end;
    end += moves("walk", pause.at, home);
    beats.push({ kind: "walk", start, end, from: pause.at, to: home });
  }
  if (pause.at === home && pause.kind === "rest") pause.end = CYCLE;
  else beats.push({ kind: "rest", start: end, end: CYCLE, at: home, spans: [] });
  items.push(...fill(end, CYCLE, home <= PAT_REACH));
  return { mood, cycle: CYCLE, beats, ...sorted(items) };
}
