export const ACTIONS = ["feed", "clean", "overclock", "sleep"] as const;
export type Action = (typeof ACTIONS)[number];

export type PetState = {
  hunger: number;
  energy: number;
  mood: number;
  asleepUntil: number;
  at: number;
  updated: number | null;
};

export type Mood = "asleep" | "hungry" | "tired" | "grumpy" | "happy" | "content";

const HOUR = 60 * 60_000;
export const SLEEP_MS = 2 * HOUR;

type Rates = { hunger: number; energy: number; mood: number };
export const AWAKE: Rates = { hunger: 8, energy: -6, mood: -5 };
export const ASLEEP: Rates = { hunger: 4, energy: 25, mood: 0 };

export const EFFECTS: Record<Exclude<Action, "sleep">, Rates> = {
  feed: { hunger: -35, energy: 0, mood: 5 },
  clean: { hunger: 0, energy: 0, mood: 25 },
  overclock: { hunger: 15, energy: 40, mood: 0 },
};

export function isAction(value: string): value is Action {
  return (ACTIONS as readonly string[]).includes(value);
}

export function initialState(now: number): PetState {
  return { hunger: 30, energy: 70, mood: 60, asleepUntil: 0, at: now, updated: null };
}

function clamp(value: number): number {
  return Math.min(100, Math.max(0, value));
}

function shift(state: PetState, rates: Rates, scale: number): PetState {
  return {
    ...state,
    hunger: clamp(state.hunger + rates.hunger * scale),
    energy: clamp(state.energy + rates.energy * scale),
    mood: clamp(state.mood + rates.mood * scale),
  };
}

export function decay(state: PetState, now: number): PetState {
  if (now <= state.at) return state;
  const wake = Math.min(now, Math.max(state.at, state.asleepUntil));
  const slept = shift(state, ASLEEP, (wake - state.at) / HOUR);
  return { ...shift(slept, AWAKE, (now - wake) / HOUR), at: now };
}

export function apply(state: PetState, action: Action, now: number): PetState {
  const current = decay(state, now);
  if (action === "sleep") return { ...current, asleepUntil: now + SLEEP_MS, updated: now };
  return { ...shift(current, EFFECTS[action], 1), asleepUntil: 0, updated: now };
}

export function moodOf(state: PetState, now: number): Mood {
  if (state.asleepUntil > now) return "asleep";
  if (state.hunger >= 70) return "hungry";
  if (state.energy <= 25) return "tired";
  if (state.mood <= 30) return "grumpy";
  if (state.mood >= 70) return "happy";
  return "content";
}
