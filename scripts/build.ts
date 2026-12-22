import { readFileSync, writeFileSync } from "node:fs";
import { ACTIONS } from "../worker/pet-state.ts";
import { buttonPath, renderButton } from "./buttons.ts";
import { parseContent } from "./content.ts";
import { renderHero, THEMES, type Theme } from "./hero.ts";
import { HERO_DARK, HERO_LIGHT, renderReadme } from "./readme.ts";
import { renderHeading, renderIntro, renderLink, renderProject, textPath } from "./text.ts";

const root = new URL("../", import.meta.url);
const content = parseContent(JSON.parse(readFileSync(new URL("content.json", root), "utf8")));
const font = readFileSync(new URL("fonts/DepartureMono-Regular.woff2", root)).toString("base64");

const texts: [string, (theme: Theme) => string][] = [
  ["intro", (theme) => renderIntro(content.intro, theme, font)],
  ["projects", (theme) => renderHeading(theme, font)],
  ...content.links.map((_, i): [string, (theme: Theme) => string] => [
    `link-${i + 1}`,
    (theme) => renderLink(content.links, i, theme, font),
  ]),
  ...content.projects.map((_, i): [string, (theme: Theme) => string] => [
    `project-${i + 1}`,
    (theme) => renderProject(content.projects, i, theme, font),
  ]),
];

const outputs: [string, string][] = [
  [HERO_DARK, renderHero(content, THEMES.dark, font)],
  [HERO_LIGHT, renderHero(content, THEMES.light, font)],
  ...texts.flatMap(([name, render]) =>
    (["light", "dark"] as const).map((theme): [string, string] => [
      textPath(name, theme),
      render(THEMES[theme]),
    ]),
  ),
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
