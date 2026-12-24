import { describe, expect, it } from "vitest";
import {
  ACTIONS,
  apply,
  decay,
  initialState,
  isAction,
  moodOf,
  type PetState,
  RECENT_MS,
  recentAction,
  SLEEP_MS,
} from "./pet-state.ts";
import { NOW } from "./test-helpers.ts";

const HOUR = 60 * 60_000;

function stats({ hunger, energy, mood }: PetState) {
  return { hunger, energy, mood };
}

describe("decay", () => {
  it("gets hungrier, wearier and grumpier while awake", () => {
    expect(stats(decay(initialState(NOW), NOW + 2 * HOUR))).toEqual({
      hunger: 46,
      energy: 58,
      mood: 50,
    });
  });

  it("stays within 0 to 100", () => {
    expect(stats(decay(initialState(NOW), NOW + 100 * HOUR))).toEqual({
      hunger: 100,
      energy: 0,
      mood: 0,
    });
  });

  it("recovers energy while asleep and switches rates when it wakes", () => {
    const sleeping = { ...initialState(NOW), asleepUntil: NOW + HOUR };
    expect(stats(decay(sleeping, NOW + HOUR / 2))).toEqual({ hunger: 32, energy: 82.5, mood: 60 });
    expect(stats(decay(sleeping, NOW + 3 * HOUR))).toEqual({ hunger: 50, energy: 83, mood: 50 });
  });

  it("moves its clock to now and gives the same result in steps", () => {
    const start = { ...initialState(NOW), asleepUntil: NOW + HOUR };
    const once = decay(start, NOW + 3 * HOUR);
    const stepped = decay(decay(start, NOW + 0.7 * HOUR), NOW + 3 * HOUR);
    expect(once.at).toBe(NOW + 3 * HOUR);
    for (const key of ["hunger", "energy", "mood"] as const) {
      expect(stepped[key]).toBeCloseTo(once[key], 9);
    }
  });

  it("leaves the state alone when no time has passed", () => {
    const state = initialState(NOW);
    expect(decay(state, NOW)).toBe(state);
    expect(decay(state, NOW - HOUR)).toBe(state);
  });
});

describe("apply", () => {
  const start = initialState(NOW);

  it("knows the four actions and nothing else", () => {
    expect(ACTIONS.every(isAction)).toBe(true);
    expect(isAction("pet")).toBe(false);
    expect(isAction("constructor")).toBe(false);
  });

  it("feeds", () => {
    const fed = apply(start, "feed", NOW);
    expect(stats(fed)).toEqual({ hunger: 0, energy: 70, mood: 65 });
    expect(fed.updated).toBe(NOW);
  });

  it("pats", () => {
    expect(stats(apply(start, "pat", NOW))).toEqual({ hunger: 30, energy: 70, mood: 85 });
  });

  it("gives coffee, at the cost of hunger", () => {
    expect(stats(apply(start, "coffee", NOW))).toEqual({ hunger: 45, energy: 100, mood: 60 });
  });

  it("puts it to sleep until SLEEP_MS from now", () => {
    const asleep = apply(start, "sleep", NOW);
    expect(stats(asleep)).toEqual(stats(start));
    expect(asleep.asleepUntil).toBe(NOW + SLEEP_MS);
    expect(asleep.updated).toBe(NOW);
    expect(moodOf(decay(asleep, NOW + SLEEP_MS - 1), NOW + SLEEP_MS - 1)).toBe("asleep");
    expect(moodOf(decay(asleep, NOW + SLEEP_MS), NOW + SLEEP_MS)).not.toBe("asleep");
  });

  it("wakes it on any other action", () => {
    const asleep = apply(start, "sleep", NOW);
    const fed = apply(asleep, "feed", NOW + HOUR);
    expect(fed.asleepUntil).toBe(0);
    expect(moodOf(fed, NOW + HOUR)).not.toBe("asleep");
  });

  it("decays up to now before it acts", () => {
    const later = apply(start, "pat", NOW + 2 * HOUR);
    expect(stats(later)).toEqual({ hunger: 46, energy: 58, mood: 75 });
    expect(later.at).toBe(NOW + 2 * HOUR);
  });
});

describe("recentAction", () => {
  it.each(ACTIONS)("remembers %s for RECENT_MS", (action) => {
    const done = apply(initialState(NOW), action, NOW);
    expect(done.last).toBe(action);
    expect(recentAction(done)).toBe(action);
    expect(recentAction(decay(done, NOW + RECENT_MS - 1))).toBe(action);
    expect(recentAction(decay(done, NOW + RECENT_MS))).toBeUndefined();
  });

  it("knows none before the first action or in a state stored without it", () => {
    expect(recentAction(initialState(NOW))).toBeUndefined();
    expect(recentAction({ ...initialState(NOW), updated: NOW })).toBeUndefined();
  });
});

describe("moodOf", () => {
  const base = { ...initialState(NOW), hunger: 30, energy: 70, mood: 50 };

  it("names the most pressing need first", () => {
    expect(moodOf({ ...base, asleepUntil: NOW + 1, hunger: 90 }, NOW)).toBe("asleep");
    expect(moodOf({ ...base, hunger: 70, energy: 0 }, NOW)).toBe("hungry");
    expect(moodOf({ ...base, energy: 25, mood: 0 }, NOW)).toBe("tired");
    expect(moodOf({ ...base, mood: 30 }, NOW)).toBe("grumpy");
    expect(moodOf({ ...base, mood: 70 }, NOW)).toBe("happy");
    expect(moodOf(base, NOW)).toBe("content");
  });
});
