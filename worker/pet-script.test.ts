import { describe, expect, it } from "vitest";
import { VIEWS, WALKERS, type Walker } from "./chick-side.ts";
import {
  CYCLE,
  FAR,
  GAITS,
  type Gait,
  isMove,
  LAST_REST,
  type Move,
  PAT_LEAD,
  type Pause,
  type PauseKind,
  random,
  type Script,
  script,
} from "./pet-script.ts";

const HABITS: Record<
  Walker,
  { least: number; reach: number; gaits: Gait[]; pauses: PauseKind[]; pats: number }
> = {
  happy: {
    least: 4,
    reach: 23,
    gaits: ["walk", "skip", "dash"],
    pauses: ["rest", "look", "halt"],
    pats: 3,
  },
  content: {
    least: 3,
    reach: 23,
    gaits: ["walk"],
    pauses: ["rest", "peck", "look", "halt"],
    pats: 2,
  },
  hungry: {
    least: 3,
    reach: 23,
    gaits: ["walk", "dash"],
    pauses: ["rest", "peck", "look", "halt"],
    pats: 0,
  },
  tired: { least: 2, reach: 12, gaits: ["walk"], pauses: ["rest", "look", "halt"], pats: 0 },
};

function scripts(mood: Walker): Script[] {
  return Array.from({ length: 200 }, (_, seed) => script(mood, seed));
}

function moves({ beats }: Script): Move[] {
  return beats.filter(isMove);
}

function pauses({ beats }: Script): Pause[] {
  return beats.filter((beat): beat is Pause => !isMove(beat));
}

describe.each(WALKERS)("script of %s", (mood) => {
  const all = scripts(mood);
  const habit = HABITS[mood];

  it("opens with a move and closes the loop with a rest", () => {
    for (const one of all) {
      const { beats, cycle } = one;
      expect(one.mood).toBe(mood);
      expect(cycle).toBe(CYCLE);
      const first = beats[0];
      const last = beats[beats.length - 1];
      if (!isMove(first) || isMove(last)) throw new Error("the ends are not a move and a pause");
      expect(first.start).toBe(0);
      expect(last.kind).toBe("rest");
      expect(last.end).toBe(CYCLE);
      expect(last.end - last.start).toBeGreaterThanOrEqual(LAST_REST);
      expect(last.at).toBe(first.from);
    }
  });

  it("joins its beats in time and place, moves and pauses in turn", () => {
    for (const { beats } of all) {
      for (const [i, beat] of beats.entries()) {
        expect(beat.end).toBeGreaterThan(beat.start);
        if (i === 0) continue;
        const before = beats[i - 1];
        expect(beat.start).toBe(before.end);
        expect(isMove(beat) ? beat.from : beat.at).toBe(isMove(before) ? before.to : before.at);
        const closing = i === beats.length - 1 && !isMove(before) && before.kind !== "rest";
        if (!closing) expect(isMove(beat)).toBe(!isMove(before));
      }
    }
  });

  it("stays on the slots within reach", () => {
    for (const { beats } of all) {
      for (const beat of beats) {
        for (const place of isMove(beat) ? [beat.from, beat.to] : [beat.at]) {
          expect(Number.isInteger(place)).toBe(true);
          expect(place).toBeGreaterThanOrEqual(0);
          expect(place).toBeLessThanOrEqual(habit.reach);
        }
      }
    }
  });

  it("times every move by its gait", () => {
    for (const { beats } of all) {
      const [first] = beats;
      const home = isMove(first) ? first.from : -1;
      for (const [i, beat] of beats.entries()) {
        if (!isMove(beat)) continue;
        const gait = GAITS[mood][beat.kind];
        if (!gait) throw new Error(`${mood} does not ${beat.kind}`);
        const slots = Math.abs(beat.to - beat.from);
        expect(beat.start % (2 * gait.frame)).toBe(0);
        expect(beat.end - beat.start).toBe(slots * 2 * gait.frame);
        if (beat.to === home && i === beats.length - 2) continue;
        expect(slots).toBeGreaterThanOrEqual(habit.least);
        expect(slots).toBeLessThanOrEqual(gait.most);
      }
    }
  });

  it("keeps to its habit and its views", () => {
    const views = VIEWS[mood];
    for (const one of all) {
      for (const { kind } of pauses(one)) {
        expect(habit.pauses).toContain(kind);
        if (kind === "peck") expect(views).toContain("bow");
      }
      for (const { kind } of moves(one)) expect(views).toContain(kind);
    }
  });

  it("puts the spans inside their pause, in order", () => {
    for (const { kind, start, end, spans } of all.flatMap(pauses)) {
      let free = start;
      for (const [from, to] of spans) {
        expect(from).toBeGreaterThanOrEqual(free);
        expect(to).toBeGreaterThan(from);
        free = to;
      }
      expect(free).toBeLessThanOrEqual(end);
      const [least, most] = { rest: [0, 0], halt: [0, 0], look: [1, 1], peck: [2, 4] }[kind];
      expect(spans.length).toBeGreaterThanOrEqual(least);
      expect(spans.length).toBeLessThanOrEqual(most);
    }
  });

  it("pats only in a rest clear of the timestamp", () => {
    for (const one of all) {
      expect(one.pats.length).toBeLessThanOrEqual(habit.pats);
      expect(one.pats).toEqual([...one.pats].sort((a, b) => a - b));
      const hosts = one.pats.map((pat) =>
        pauses(one).find(
          ({ kind, at, start, end }) =>
            kind === "rest" && at <= FAR - 2 && pat - start >= 500 && end - pat - PAT_LEAD >= 500,
        ),
      );
      expect(hosts).not.toContain(undefined);
      expect(new Set(hosts).size).toBe(hosts.length);
    }
  });

  it("repeats itself for the same seed", () => {
    expect(scripts(mood)).toEqual(all);
  });

  it("varies from seed to seed", () => {
    const firsts = all.map((one) => moves(one)[0]);
    expect(new Set(firsts.map(({ from }) => from)).size).toBeGreaterThanOrEqual(10);
    expect(new Set(firsts.map(({ to }) => to)).size).toBeGreaterThanOrEqual(10);
    expect(new Set(all.flatMap(moves).map(({ kind }) => kind))).toEqual(new Set(habit.gaits));
    expect(new Set(all.flatMap(pauses).map(({ kind }) => kind))).toEqual(new Set(habit.pauses));
    if (habit.pats > 0) {
      expect(all.filter(({ pats }) => pats.length > 0).length).toBeGreaterThanOrEqual(190);
    }
  });
});

describe("random", () => {
  function draws(seed: number): number[] {
    const next = random(seed);
    return Array.from({ length: 1000 }, () => next());
  }

  it("repeats a seed and tells two apart", () => {
    expect(draws(1)).toEqual(draws(1));
    expect(draws(1)).not.toEqual(draws(2));
    for (const value of draws(1)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
