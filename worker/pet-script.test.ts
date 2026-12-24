import { describe, expect, it } from "vitest";
import { VIEWS, WALKERS, type Walker } from "./chick-side.ts";
import { lasts, REPERTOIRE } from "./pet-acts.ts";
import { stages } from "./pet-roam.ts";
import {
  CALM,
  CYCLE,
  FAR,
  GAITS,
  type Gait,
  isMove,
  LAST_REST,
  leadIn,
  type Move,
  PAT_LEAD,
  type Pause,
  type PauseKind,
  random,
  type Script,
  type Show,
  script,
  stay,
} from "./pet-script.ts";
import type { Mood } from "./pet-state.ts";

const HABITS: Record<
  Walker,
  { least: number; reach: number; gaits: Gait[]; pauses: PauseKind[]; pats: number }
> = {
  happy: {
    least: 4,
    reach: 23,
    gaits: ["waddle", "walk", "skip", "dash"],
    pauses: ["rest", "twirl", "look"],
    pats: 2,
  },
  content: {
    least: 3,
    reach: 23,
    gaits: ["waddle", "walk"],
    pauses: ["rest", "peck", "look", "halt"],
    pats: 2,
  },
  hungry: {
    least: 3,
    reach: 23,
    gaits: ["waddle", "walk", "dash"],
    pauses: ["rest", "peck", "look"],
    pats: 0,
  },
  tired: {
    least: 2,
    reach: 12,
    gaits: ["waddle", "walk"],
    pauses: ["rest", "look", "halt"],
    pats: 0,
  },
};

const MOODS = Object.keys(REPERTOIRE) as Mood[];

function scripts(mood: Walker): Script[] {
  return Array.from({ length: 200 }, (_, seed) => script(mood, seed));
}

function moves({ beats }: Script): Move[] {
  return beats.filter(isMove);
}

function pauses({ beats }: Script): Pause[] {
  return beats.filter((beat): beat is Pause => !isMove(beat));
}

// Every act and pat in order, as [start, end].
function busy({ acts, pats }: Show): [number, number][] {
  return [
    ...acts.map(({ act, start }): [number, number] => [start, start + lasts(act)]),
    ...pats.map((start): [number, number] => [start, start + PAT_LEAD]),
  ].sort(([a], [b]) => a - b);
}

function expectCalm(show: Show, mood: Mood): void {
  let free = 0;
  for (const [i, [start, end]] of busy(show).entries()) {
    if (i > 0) expect(start - free).toBeGreaterThanOrEqual(CALM[mood][0]);
    free = end;
  }
  expect(CYCLE - free).toBeGreaterThanOrEqual(CALM[mood][0]);
}

describe.each(WALKERS)("script of %s", (mood) => {
  const all = scripts(mood);
  const habit = HABITS[mood];

  it("opens and closes the loop with a rest in one place", () => {
    for (const one of all) {
      const { beats, cycle } = one;
      expect(one.mood).toBe(mood);
      expect(cycle).toBe(CYCLE);
      const first = beats[0];
      const last = beats[beats.length - 1];
      if (isMove(first) || isMove(last)) throw new Error("the ends are not two pauses");
      expect(first.start).toBe(0);
      expect(first.kind).toBe("rest");
      expect(last.kind).toBe("rest");
      expect(last.end).toBe(CYCLE);
      expect(last.end - last.start).toBeGreaterThanOrEqual(LAST_REST);
      expect(last.at).toBe(first.at);
    }
  });

  it("greets the visitor before the first move", () => {
    for (const { acts, beats } of all) {
      const [[greeting]] = REPERTOIRE[mood];
      expect(acts[0]).toEqual({ act: greeting, start: 400 });
      expect(400 + lasts(greeting)).toBeLessThan(beats[0].end);
    }
  });

  it("greets with the act of the last action and repeats it now and then", () => {
    for (let seed = 0; seed < 50; seed++) {
      const { acts, beats } = script(mood, seed, "coffee");
      expect(acts[0]).toEqual({ act: "sip", start: 400 });
      expect(400 + lasts("sip")).toBeLessThan(beats[0].end);
      expectCalm(script(mood, seed, "coffee"), mood);
    }
    const sips = Array.from({ length: 50 }, (_, seed) => script(mood, seed, "coffee")).map(
      ({ acts }) => acts.filter(({ act }) => act === "sip").length,
    );
    expect(sips.filter((count) => count > 1).length).toBeGreaterThan(40);
    expect(script(mood, 1, "sleep")).toEqual(script(mood, 1));
  });

  it("greets with two pats after a pat and pats now and then, clear of the timestamp", () => {
    const patted = Array.from({ length: 200 }, (_, seed) => script(mood, seed, "pat"));
    for (const one of patted) {
      expect(one.pats.slice(0, 2)).toEqual([400, 400 + PAT_LEAD]);
      expect(one.pats.length).toBeLessThanOrEqual(4);
      for (const pat of one.pats) {
        const host = pauses(one).find(({ start, end }) => start < pat && pat + PAT_LEAD < end);
        expect(host?.kind).toBe("rest");
        expect(host?.at).toBeLessThanOrEqual(FAR - 2);
      }
      expectCalm({ ...one, pats: one.pats.slice(1) }, mood);
    }
    expect(patted.filter(({ pats }) => pats.length > 2).length).toBeGreaterThan(150);
  });

  it("faces the visitor most of the time, on both layouts", () => {
    for (const one of all)
      for (const layout of ["wide", "narrow"] as const) {
        const share = stages(one, layout)
          .filter(({ view }) => view === "front" || view === "waddle")
          .reduce((sum, { start, end }) => sum + end - start, 0);
        expect(share / CYCLE).toBeGreaterThan(0.6);
      }
  });

  it("acts only in a rest, with calm around every act", () => {
    for (const one of all) {
      expectCalm(one, mood);
      const rests = pauses(one).filter(({ kind }) => kind === "rest");
      for (const [start, end] of busy(one))
        expect(rests.some((rest) => rest.start <= start && end <= rest.end)).toBe(true);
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

  it("starts a waddle to the left on the other foot", () => {
    const { frame } = GAITS[mood].waddle ?? { frame: 0 };
    const starts = (left: boolean) =>
      all
        .flatMap(moves)
        .filter(({ kind, from, to }) => kind === "waddle" && to < from === left)
        .map(({ start }) => start % (2 * frame));
    expect(new Set(starts(true))).toEqual(new Set([frame]));
    expect(new Set(starts(false))).toEqual(new Set([0]));
  });

  it("times every move by its gait", () => {
    for (const { beats } of all) {
      const [first] = beats;
      const home = isMove(first) ? -1 : first.at;
      for (const [i, beat] of beats.entries()) {
        if (!isMove(beat)) continue;
        const gait = GAITS[mood][beat.kind];
        if (!gait) throw new Error(`${mood} does not ${beat.kind}`);
        const slots = Math.abs(beat.to - beat.from);
        expect(beat.start % (2 * gait.frame)).toBe(leadIn(beat, gait.frame));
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
        if (kind === "twirl") expect(views).toContain("back");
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
      const [least, most] = {
        rest: [0, 0],
        halt: [0, 0],
        look: [1, 1],
        peck: [2, 4],
        twirl: [2, 2],
      }[kind];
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
    expect(new Set(all.flatMap(({ acts }) => acts.map(({ act }) => act)))).toEqual(
      new Set(REPERTOIRE[mood].map(([act]) => act)),
    );
    expect(new Set(all.flatMap(pauses).map(({ kind }) => kind))).toEqual(new Set(habit.pauses));
    if (habit.pats > 0) {
      expect(all.filter(({ pats }) => pats.length > 0).length).toBeGreaterThanOrEqual(190);
    }
  });
});

describe.each(MOODS)("stay of %s", (mood) => {
  const all = Array.from({ length: 100 }, (_, seed) => stay(mood, seed));

  it("greets, then plays every act of the mood with calm between them", () => {
    for (const one of all) {
      expect(one.cycle).toBe(CYCLE);
      expect(one.acts[0]).toEqual({ act: REPERTOIRE[mood][0][0], start: 400 });
      expectCalm(one, mood);
      for (const [i, { act }] of one.acts.entries()) {
        const between = one.pats.some((pat) => one.acts[i - 1]?.start < pat);
        if (i > 0 && !between) expect(act).not.toBe(one.acts[i - 1].act);
      }
    }
    expect(new Set(all.flatMap(({ acts }) => acts.map(({ act }) => act)))).toEqual(
      new Set(REPERTOIRE[mood].map(([act]) => act)),
    );
  });

  it("greets with two pats after a pat", () => {
    for (let seed = 0; seed < 50; seed++)
      expect(stay(mood, seed, "pat").pats.slice(0, 2)).toEqual([400, 400 + PAT_LEAD]);
  });

  it("repeats a seed and tells two apart", () => {
    expect(stay(mood, 1)).toEqual(all[1]);
    expect(all[1]).not.toEqual(all[2]);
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
