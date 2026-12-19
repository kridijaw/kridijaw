import type { Theme } from "../scripts/hero.ts";
import { type Mood, moodOf, type PetState } from "./pet-state.ts";

export const PET_WIDTH = 846;
export const PET_HEIGHT = 176;
const FRAME_W = 30;
const FRAME_H = 44;
const FRAMES = 30;
const SCALE = 3;
const SPRITE_X = 32;
const SPRITE_Y = 22;
const TEXT_X = 154;

type Pose = { still: number; animation: string; crop: [top: number, height: number] };

const FULL: [number, number] = [0, FRAME_H];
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
.happy{animation:happy 1.8s steps(${FRAMES}) infinite}
.content{animation:content 6s steps(${FRAMES}) infinite}
.breathe{animation:breathe 4s steps(1) infinite}
@keyframes happy{0%,50%{transform:translateX(0)}100%{transform:translateX(-${FRAMES * FRAME_W}px)}}
@keyframes content{0%,85%{transform:translateX(0)}100%{transform:translateX(-${FRAMES * FRAME_W}px)}}
@keyframes breathe{0%,100%{transform:translateX(-${3 * FRAME_W}px)}50%{transform:translateX(-${14 * FRAME_W}px)}}
@media (prefers-reduced-motion:reduce){.sprite{animation:none}}`;

export function stamp(updated: number | null): string {
  if (updated === null) return "never updated";
  return `updated ${new Date(updated).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

function sprite(mood: Mood, sheet: string): string {
  const { still, animation, crop } = POSES[mood];
  const [top, height] = crop;
  const y = SPRITE_Y + (FRAME_H - height) * SCALE;
  const css = animation === "none" ? "sprite" : `sprite ${animation}`;
  return `<svg x="${SPRITE_X}" y="${y}" width="${FRAME_W * SCALE}" height="${height * SCALE}" viewBox="0 ${top} ${FRAME_W} ${height}">
<image class="${css}" width="${FRAMES * FRAME_W}" height="${FRAME_H}" transform="translate(-${still * FRAME_W} 0)" image-rendering="optimizeSpeed" href="data:image/webp;base64,${sheet}"/>
</svg>`;
}

function wide(theme: Theme, state: PetState, mood: Mood): string {
  return `<g class="wide">
<rect x="1" y="1" width="${PET_WIDTH - 2}" height="${PET_HEIGHT - 2}" fill="${theme.bg}" stroke="${theme.line}" stroke-width="2"/>
<text x="${TEXT_X}" y="90" font-size="22" fill="${theme.accent}">${mood.toUpperCase()}</text>
<text class="meta" x="${TEXT_X}" y="134" font-size="12" fill="${theme.muted}">${stamp(state.updated).toUpperCase()}</text>
</g>`;
}

function narrow(theme: Theme, state: PetState, mood: Mood): string {
  return `<g class="narrow">
<rect x="2" y="2" width="${PET_WIDTH - 4}" height="${PET_HEIGHT - 4}" fill="${theme.bg}" stroke="${theme.line}" stroke-width="4"/>
<text x="${TEXT_X}" y="82" font-size="36" fill="${theme.accent}">${mood.toUpperCase()}</text>
<text class="meta" x="${TEXT_X}" y="130" font-size="24" fill="${theme.muted}">${stamp(state.updated).toUpperCase()}</text>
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
${wide(theme, state, mood)}
${narrow(theme, state, mood)}
${sprite(mood, sheet)}
</svg>
`;
}
