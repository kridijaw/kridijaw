import { escapeXml } from "../scripts/content.ts";
import type { Theme } from "../scripts/hero.ts";

export type Push = { repo: string; at: string };
export type Activity = Push | "none" | "unavailable";

export const CARD_WIDTH = 846;
export const CARD_HEIGHT = 128;
// Measured advance of Departure Mono, in em.
export const ADVANCE = 0.636;

type Layout = {
  name: string;
  border: number;
  x: number;
  meta: number;
  metaY: number;
  main: number;
  mainY: number;
};

const WIDE: Layout = { name: "wide", border: 2, x: 32, meta: 12, metaY: 46, main: 22, mainY: 90 };
const NARROW: Layout = {
  name: "narrow",
  border: 4,
  x: 34,
  meta: 24,
  metaY: 50,
  main: 36,
  mainY: 100,
};

function plural(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? "" : "s"} ago`;
}

export function timeAgo(at: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(at)) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return plural(minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return plural(hours, "hour");
  return plural(Math.floor(hours / 24), "day");
}

export function clip(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

const MISSING = { none: "none lately", unavailable: "unavailable right now" };

function layer(layout: Layout, theme: Theme, activity: Activity, age: string): string {
  const { border, x } = layout;
  const right = CARD_WIDTH - x;
  const maxChars = Math.floor((right - x) / (layout.main * ADVANCE));
  const [text, fill] =
    typeof activity === "object"
      ? [clip(activity.repo, maxChars), theme.accent]
      : [MISSING[activity], theme.muted];
  return `<g class="${layout.name}">
<rect x="${border / 2}" y="${border / 2}" width="${CARD_WIDTH - border}" height="${CARD_HEIGHT - border}" fill="${theme.bg}" stroke="${theme.line}" stroke-width="${border}"/>
<text class="meta" x="${x}" y="${layout.metaY}" font-size="${layout.meta}" fill="${theme.muted}">LATEST PUBLIC PUSH</text>
<text class="meta" x="${right}" y="${layout.metaY}" font-size="${layout.meta}" fill="${theme.muted}" text-anchor="end">${escapeXml(age.toUpperCase())}</text>
<text x="${x}" y="${layout.mainY}" font-size="${layout.main}" fill="${fill}">${escapeXml(text)}</text>
</g>`;
}

export type CardOptions = {
  activity: Activity;
  now: number;
  theme: Theme;
  font: string;
  lag: number | null;
};

export function renderCard({ activity, now, theme, font, lag }: CardOptions): string {
  const age = typeof activity === "object" ? timeAgo(activity.at, now) : "";
  const title =
    typeof activity === "object"
      ? `Latest public push: ${activity.repo}, ${age}`
      : `Latest public push: ${MISSING[activity]}`;
  const lagAttribute = lag === null ? "" : ` data-lag="${lag}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" role="img" aria-labelledby="title"${lagAttribute}>
<title id="title">${escapeXml(title)}</title>
<style>
@font-face{font-family:"Departure Mono";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:400;font-style:normal}
text{font-family:"Departure Mono",ui-monospace,monospace;font-synthesis:none}
.meta{letter-spacing:1px}
.narrow{display:none}
@media (max-width:500px){.wide{display:none}.narrow{display:inline}}
</style>
${layer(WIDE, theme, activity, age)}
${layer(NARROW, theme, activity, age)}
</svg>
`;
}
