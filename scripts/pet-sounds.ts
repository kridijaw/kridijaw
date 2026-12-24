import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { renderPetPage, renderStage } from "../worker/pet-page.ts";
import { initialState, type PetState } from "../worker/pet-state.ts";

const { values } = parseArgs({ options: { out: { type: "string", default: ".shots" } } });
const out = resolve(values.out);
const template = readFileSync(new URL("../worker/pet.html", import.meta.url), "utf8");
const font = readFileSync(
  new URL("../fonts/DepartureMono-Regular.woff2", import.meta.url),
  "base64",
);
const state = initialState(Date.now());
// Every tap lands on the next one, whatever the action.
const states: PetState[] = [
  { ...state, asleepUntil: state.at + 1 },
  { ...state, mood: 90 },
  { ...state, hunger: 90 },
  { ...state, energy: 10 },
  { ...state, mood: 10 },
  state,
];
const stages = JSON.stringify(states.map((each, seed) => renderStage(each, seed))).replaceAll(
  "<",
  "\\u003c",
);
const stub = `<script>
const stages = ${stages};
let taps = 0;
window.fetch = async () => new Response(stages[taps++ % stages.length]);
</script>`;
const page = renderPetPage({ template, state, font, seed: 1 }).replace(
  "<head>",
  () => `<head>${stub}`,
);

mkdirSync(out, { recursive: true });
const path = resolve(out, "pet-sounds.html");
writeFileSync(path, page);
console.log(path);
