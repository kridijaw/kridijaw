import { vi } from "vitest";
import type { Snapshot, SnapshotStore } from "./activity.ts";
import type { PetStore } from "./handler.ts";
import { apply, decay, initialState, type PetState } from "./pet-state.ts";

export const NOW = Date.parse("2026-12-19T12:00:00Z");

export const EVENTS = [
  { type: "WatchEvent", repo: { name: "someone/else" }, created_at: "2026-12-19T11:50:00Z" },
  {
    type: "PushEvent",
    repo: { name: "kridijaw/rains-or-gains" },
    created_at: "2026-12-19T10:00:00Z",
  },
  { type: "PushEvent", repo: { name: "kridijaw/older" }, created_at: "2026-12-18T10:00:00Z" },
];

export function memoryStore(initial?: Snapshot): SnapshotStore & { value?: Snapshot } {
  const store = {
    value: initial,
    get: async () => store.value,
    put: async (snapshot: Snapshot) => {
      store.value = snapshot;
    },
  };
  return store;
}

export function github(...answers: (unknown[] | number | "hang" | "throw")[]) {
  return vi.fn(async (_input: string, init?: RequestInit): Promise<Response> => {
    const answer = answers.shift() ?? 500;
    if (answer === "throw") throw new TypeError("network down");
    if (answer === "hang") {
      return new Promise((_, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      });
    }
    if (typeof answer === "number") return new Response("nope", { status: answer });
    return Response.json(answer);
  });
}

export function memoryPet(clock: { now: number }): PetStore & { state?: PetState } {
  const pet: PetStore & { state?: PetState } = {
    state: undefined,
    view: async () => decay(pet.state ?? initialState(clock.now), clock.now),
    act: async (action) => {
      pet.state = apply(pet.state ?? initialState(clock.now), action, clock.now);
      return pet.state;
    },
  };
  return pet;
}
