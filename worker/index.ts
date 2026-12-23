import content from "../content.json";
import font from "../fonts/DepartureMono-Regular.woff2";
import reel from "../reel.json";
import { parseContent, parseShots } from "../scripts/content.ts";
import { cacheStore } from "./activity.ts";
import { handle } from "./handler.ts";
import page from "./pet.html";

export { LagCounter } from "./lag.ts";
export { Pet } from "./pet.ts";

function base64(buffer: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

const FONT = base64(font);
const CONTENT = parseContent(content);
const SHOTS = parseShots(reel, CONTENT);
const store = cacheStore(() => caches.default, "https://gh.kridi.dev/_snapshot/activity");

export default {
  fetch(request, env) {
    const lag = env.LAG.getByName("card");
    const pet = env.PET.getByName("pet");
    return handle(request, {
      content: CONTENT,
      shots: SHOTS,
      store,
      fetch: (input, init) => fetch(input, init),
      font: FONT,
      page,
      token: env.GITHUB_TOKEN,
      lag: { read: () => lag.read(), bump: () => lag.bump() },
      limit: async (key) => (await env.LAG_LIMIT.limit({ key })).success,
      pet: { view: () => pet.view(), act: (action) => pet.act(action) },
      petLimit: async (key) => (await env.PET_LIMIT.limit({ key })).success,
      now: Date.now(),
      seed: crypto.getRandomValues(new Uint32Array(1))[0],
    });
  },
} satisfies ExportedHandler<Env>;
