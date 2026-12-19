import { DurableObject } from "cloudflare:workers";

export class LagCounter extends DurableObject<Env> {
  async read(): Promise<number> {
    return (await this.ctx.storage.get<number>("value")) ?? 0;
  }

  async bump(): Promise<number> {
    const next = (await this.read()) + 1;
    await this.ctx.storage.put("value", next);
    return next;
  }
}
