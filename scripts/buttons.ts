import { ACTIONS, type Action } from "../worker/pet-state.ts";
import { escapeXml } from "./content.ts";
import { type Theme, WIDTH } from "./hero.ts";

export const BUTTON_HEIGHT = 52;
// Matches the gap under the pet card to the gap between buttons.
const TOP = 4;
const GAP = 12;
const FACE = (WIDTH - GAP * (ACTIONS.length - 1)) / ACTIONS.length;

export type ButtonBox = { width: number; left: number };

// Each image carries half the gap on its inner sides, so the faces are equal and the row spans the card.
export function buttonBox(index: number): ButtonBox {
  const left = index === 0 ? 0 : GAP / 2;
  const right = index === ACTIONS.length - 1 ? 0 : GAP / 2;
  return { width: FACE + left + right, left };
}

export function buttonPercent(index: number): string {
  return `${Number(((buttonBox(index).width / WIDTH) * 100).toFixed(3))}%`;
}

export function buttonPath(action: Action, theme: "light" | "dark"): string {
  return `assets/pet-${action}-${theme}.svg`;
}

function face(
  name: string,
  border: number,
  size: number,
  left: number,
  theme: Theme,
  label: string,
) {
  return `<g class="${name}">
<rect x="${left + border / 2}" y="${TOP + border / 2}" width="${FACE - border}" height="${BUTTON_HEIGHT - TOP - border}" fill="${theme.bg}" stroke="${theme.line}" stroke-width="${border}"/>
<text x="${left + FACE / 2}" y="${(BUTTON_HEIGHT + TOP) / 2}" font-size="${size}" fill="${theme.accent}" text-anchor="middle" dominant-baseline="central">${label}</text>
</g>`;
}

export function renderButton(action: Action, index: number, theme: Theme, font: string): string {
  const { width, left } = buttonBox(index);
  const label = escapeXml(action);
  // Switch layouts at the same scale as the cards, whose breakpoint is 500 of their 846px.
  const narrowBelow = Math.round((width * 500) / WIDTH);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${BUTTON_HEIGHT}" viewBox="0 0 ${width} ${BUTTON_HEIGHT}" role="img" aria-labelledby="title">
<title id="title">${label}</title>
<style>
@font-face{font-family:"Departure Mono";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:400;font-style:normal}
text{font-family:"Departure Mono",ui-monospace,monospace;font-synthesis:none}
.narrow{display:none}
@media (max-width:${narrowBelow}px){.wide{display:none}.narrow{display:inline}}
</style>
${face("wide", 2, 16, left, theme, label)}
${face("narrow", 4, 26, left, theme, label)}
</svg>
`;
}
