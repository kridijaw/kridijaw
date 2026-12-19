import font from "../fonts/DepartureMono-Regular.woff2";
import sheet from "../media/creature.webp";
import { cacheStore } from "./activity.ts";
import { handle } from "./handler.ts";

export { LagCounter } from "./lag.ts";
export { Pet } from "./pet.ts";

function base64(buffer: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

const FONT = base64(font);
const SHEET = base64(sheet);
const store = cacheStore(() => caches.default, "https://gh.kridi.dev/_snapshot/activity");

export default {
  fetch(request, env) {
    const lag = env.LAG.getByName("card");
    const pet = env.PET.getByName("pet");
    return handle(request, {
      store,
      fetch: (input, init) => fetch(input, init),
      font: FONT,
      token: env.GITHUB_TOKEN,
      lag: { read: () => lag.read(), bump: () => lag.bump() },
      limit: async (key) => (await env.LAG_LIMIT.limit({ key })).success,
      pet: { view: () => pet.view(), act: (action) => pet.act(action) },
      petLimit: async (key) => (await env.PET_LIMIT.limit({ key })).success,
      sheet: SHEET,
      now: Date.now(),
    });
  },
} satisfies ExportedHandler<Env>;
