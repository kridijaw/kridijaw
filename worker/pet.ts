import { DurableObject } from "cloudflare:workers";
import { type Action, apply, decay, initialState, type PetState } from "./pet-state.ts";

export class Pet extends DurableObject<Env> {
  private async stored(now: number): Promise<PetState> {
    return (await this.ctx.storage.get<PetState>("state")) ?? initialState(now);
  }

  async view(): Promise<PetState> {
    const now = Date.now();
    return decay(await this.stored(now), now);
  }

  async act(action: Action): Promise<PetState> {
    const now = Date.now();
    const next = apply(await this.stored(now), action, now);
    await this.ctx.storage.put("state", next);
    return next;
  }
}
