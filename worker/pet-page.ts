import type { Theme } from "../scripts/hero.ts";
import { PET_HEIGHT, PET_WIDTH } from "./pet-card.ts";
import type { Action } from "./pet-state.ts";

const DONE: Record<Action, string> = {
  feed: "Fed.",
  clean: "Cleaned.",
  overclock: "Overclocked.",
  sleep: "Put to sleep.",
};

export const LIMITED = "Too many actions. Try again in a minute.";

export type PetPageOptions = {
  action: Action;
  done: boolean;
  theme: Theme;
  font: string;
  pet: string;
  profile: string;
};

export function renderPetPage({ action, done, theme, font, pet, profile }: PetPageOptions): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pet</title>
<style>
@font-face{font-family:"Departure Mono";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:400;font-style:normal}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:${theme.bg};color:${theme.text};font-family:"Departure Mono",ui-monospace,monospace;font-synthesis:none}
main{width:min(${PET_WIDTH}px,100% - 32px);display:grid;gap:24px}
p{margin:0;font-size:22px;color:${theme.accent}}
img{display:block;width:100%;height:auto}
a{color:${theme.muted}}
</style>
</head>
<body>
<main>
<p>${done ? DONE[action] : LIMITED}</p>
<img alt="Pet" src="${pet}" width="${PET_WIDTH}" height="${PET_HEIGHT}">
<a href="${profile}">Back to the profile</a>
</main>
</body>
</html>
`;
}
