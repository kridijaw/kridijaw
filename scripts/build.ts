import { readFileSync, writeFileSync } from "node:fs";
import { ACTIONS } from "../worker/pet-state.ts";
import { buttonPath, renderButton } from "./buttons.ts";
import { parseContent } from "./content.ts";
import { renderHero, THEMES } from "./hero.ts";
import { HERO_DARK, HERO_LIGHT, renderReadme } from "./readme.ts";

const root = new URL("../", import.meta.url);
const content = parseContent(JSON.parse(readFileSync(new URL("content.json", root), "utf8")));
const font = readFileSync(new URL("fonts/DepartureMono-Regular.woff2", root)).toString("base64");

const outputs: [string, string][] = [
  [HERO_DARK, renderHero(content, THEMES.dark, font)],
  [HERO_LIGHT, renderHero(content, THEMES.light, font)],
  ...ACTIONS.flatMap((action, i) =>
    (["light", "dark"] as const).map((theme): [string, string] => [
      buttonPath(action, theme),
      renderButton(action, i, THEMES[theme], font),
    ]),
  ),
  ["README.md", renderReadme(content)],
];

for (const [path, data] of outputs) {
  writeFileSync(new URL(path, root), data);
  console.log(`wrote ${path} (${Buffer.byteLength(data)} bytes)`);
}
