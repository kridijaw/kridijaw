import type { Theme } from "../scripts/hero.ts";
import { type Mood, moodOf, type PetState } from "./pet-state.ts";

export const PET_WIDTH = 846;
export const PET_HEIGHT = 168;
const FRAME_W = 30;
const FRAME_H = 44;
// Each frame sits 1px inside a 32px cell, so the edge columns that bleed in mid-animation are transparent.
const CELL_W = FRAME_W + 2;
const FRAMES = 30;
const SCALE = 4;
const SPRITE_X = 40;
// Where the feet of a full frame land, 14px above the card's bottom edge.
const SPRITE_BOTTOM = PET_HEIGHT - 14;

type Pose = { still: number; animation: string; crop: [top: number, height: number] };

// Rows 0 to 5 only hold hearts at the top of their rise, so they drift out under the top border.
const FULL: [number, number] = [6, FRAME_H - 6];
// Rows 21 to 43 of frames 3 and 14 hold the body with shut eyes and none of the hearts.
const BODY: [number, number] = [21, FRAME_H - 21];

const POSES: Record<Mood, Pose> = {
  happy: { still: 12, animation: "happy", crop: FULL },
  content: { still: 0, animation: "content", crop: FULL },
  asleep: { still: 3, animation: "breathe", crop: BODY },
  hungry: { still: 0, animation: "none", crop: FULL },
  tired: { still: 0, animation: "none", crop: FULL },
  grumpy: { still: 0, animation: "none", crop: FULL },
};

const STYLE = `.sprite{image-rendering:pixelated}
.happy{animation:happy 7.2s steps(${FRAMES}) infinite}
.content{animation:content 6s steps(${FRAMES}) infinite}
.breathe{animation:breathe 4s steps(1) infinite}
@keyframes happy{0%,87.5%{transform:translateX(0)}100%{transform:translateX(-${FRAMES * CELL_W}px)}}
@keyframes content{0%,85%{transform:translateX(0)}100%{transform:translateX(-${FRAMES * CELL_W}px)}}
@keyframes breathe{0%,100%{transform:translateX(-${3 * CELL_W}px)}50%{transform:translateX(-${14 * CELL_W}px)}}
@media (prefers-reduced-motion:reduce){.sprite{animation:none}}`;

export function stamp(updated: number | null): string {
  if (updated === null) return "never updated";
  return `updated ${new Date(updated).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

function sprite(mood: Mood, sheet: string): string {
  const { still, animation, crop } = POSES[mood];
  const [top, height] = crop;
  const y = SPRITE_BOTTOM - height * SCALE;
  const css = animation === "none" ? "sprite" : `sprite ${animation}`;
  return `<svg x="${SPRITE_X}" y="${y}" width="${FRAME_W * SCALE}" height="${height * SCALE}" viewBox="1 ${top} ${FRAME_W} ${height}">
<image class="${css}" width="${FRAMES * CELL_W}" height="${FRAME_H}" transform="translate(-${still * CELL_W} 0)" image-rendering="optimizeSpeed" href="data:image/webp;base64,${sheet}"/>
</svg>`;
}

type Layout = {
  name: string;
  border: number;
  right: number;
  meta: number;
  metaY: number;
  mood: number;
  moodY: number;
};

// Departure Mono sits on an 11px grid, so sizes that are multiples of 11 render crisp.
const WIDE: Layout = {
  name: "wide",
  border: 2,
  right: PET_WIDTH - 32,
  meta: 11,
  metaY: 45,
  mood: 33,
  moodY: 87,
};
const NARROW: Layout = {
  name: "narrow",
  border: 4,
  right: PET_WIDTH - 34,
  meta: 22,
  metaY: 48,
  mood: 44,
  moodY: 102,
};

function layer(layout: Layout, theme: Theme, state: PetState, mood: Mood): string {
  const { border } = layout;
  return `<g class="${layout.name}">
<rect x="${border / 2}" y="${border / 2}" width="${PET_WIDTH - border}" height="${PET_HEIGHT - border}" fill="${theme.bg}" stroke="${theme.line}" stroke-width="${border}"/>
<text class="meta" x="${layout.right}" y="${layout.metaY}" font-size="${layout.meta}" fill="${theme.muted}" text-anchor="end">${stamp(state.updated).toUpperCase()}</text>
<text x="${layout.right}" y="${layout.moodY}" font-size="${layout.mood}" fill="${theme.accent}" text-anchor="end">${mood.toUpperCase()}</text>
</g>`;
}

export type PetCardOptions = { state: PetState; theme: Theme; font: string; sheet: string };

export function renderPet({ state, theme, font, sheet }: PetCardOptions): string {
  const mood = moodOf(state, state.at);
  const when = stamp(state.updated);
  const title = `The Slop Machine creature is ${mood}. ${when[0].toUpperCase()}${when.slice(1)}.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PET_WIDTH}" height="${PET_HEIGHT}" viewBox="0 0 ${PET_WIDTH} ${PET_HEIGHT}" role="img" aria-labelledby="title">
<title id="title">${title}</title>
<style>
@font-face{font-family:"Departure Mono";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:400;font-style:normal}
text{font-family:"Departure Mono",ui-monospace,monospace;font-synthesis:none}
.meta{letter-spacing:1px}
.narrow{display:none}
@media (max-width:500px){.wide{display:none}.narrow{display:inline}}
${STYLE}
</style>
${layer(WIDE, theme, state, mood)}
${layer(NARROW, theme, state, mood)}
${sprite(mood, sheet)}
</svg>
`;
}
