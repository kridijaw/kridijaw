import { THEMES, type Theme } from "../scripts/hero.ts";
import { chick } from "./chick.ts";
import { METERS_H, METERS_W, meters } from "./meters.ts";
import { EMPTY, FAINT, HEART_MARKUP, poseStyle, stamp } from "./pet-card.ts";
import { LANDINGS, props, REACTIONS, reactionStyle, TICK } from "./pet-reactions.ts";
import { stay } from "./pet-script.ts";
import { ACTIONS, type Action, moodOf, type PetState } from "./pet-state.ts";
import { CHICK_H, CHICK_W } from "./pixels.ts";

export function renderStage(state: PetState, seed: number): string {
  const mood = moodOf(state, state.at);
  const gauge = `viewBox="0 0 ${METERS_W} ${METERS_H}"`;
  return `<p class="stamp">${stamp(state.updated).toUpperCase()}</p>
<svg class="chick ${mood}" viewBox="0 0 ${CHICK_W} ${CHICK_H}" overflow="visible" role="img" aria-label="The chick is ${mood}.">
<style>
${poseStyle(mood, stay(mood, seed))}
</style>
${chick(mood, "currentColor")}
${HEART_MARKUP}
${props(mood)}
</svg>
<p class="mood">${mood.toUpperCase()}</p>
<svg class="gauge dark" ${gauge}>${meters(state, "dark", "meter-d")}</svg>
<svg class="gauge light" ${gauge}>${meters(state, "light", "meter-l")}</svg>`;
}

function properties({ bg, text, muted, accent, line }: Theme): string {
  return `:root{--bg:${bg};--text:${text};--muted:${muted};--accent:${accent};--line:${line}}`;
}

function pageStyle(font: string): string {
  return `@font-face{font-family:"Departure Mono";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:400;font-style:normal}
${properties(THEMES.dark)}
.slot,.shadow{fill:var(--muted);opacity:${FAINT}}
.slot{opacity:${EMPTY}}
.gauge.light{display:none}
@media (prefers-color-scheme: light){
${properties(THEMES.light)}
.gauge.light{display:block}
.gauge.dark{display:none}
}
${reactionStyle()}`;
}

function button(action: Action): string {
  return `<button type="button" data-action="${action}" data-ms="${REACTIONS[action].ms}">${action}</button>`;
}

function fill(template: string, parts: Record<string, string>): string {
  return Object.entries(parts).reduce((html, [placeholder, part]) => {
    if (!html.includes(placeholder)) throw new Error(`The page template lacks ${placeholder}`);
    return html.replace(placeholder, () => part);
  }, template);
}

export type PetPageOptions = { template: string; state: PetState; font: string; seed: number };

export function renderPetPage({ template, state, font, seed }: PetPageOptions): string {
  return fill(template, {
    "/*style*/": pageStyle(font),
    "<!--stage-->": renderStage(state, seed),
    "<!--actions-->": ACTIONS.map(button).join("\n"),
    "<!--cues-->": `<script type="application/json" id="cues">${JSON.stringify({ actions: REACTIONS, landings: LANDINGS, tick: TICK })}</script>`,
  });
}
