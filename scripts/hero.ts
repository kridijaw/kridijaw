import { type Activity, clip, MISSING, timeAgo } from "../worker/activity.ts";
import { type Content, escapeXml } from "./content.ts";

export type Theme = { bg: string; text: string; muted: string; accent: string; line: string };

export const THEMES = {
  dark: { bg: "#0d0e12", text: "#ebe8e2", muted: "#a9adb7", accent: "#ffb547", line: "#2b2f3a" },
  light: { bg: "#e9e1c9", text: "#15130f", muted: "#4f4a3f", accent: "#15130f", line: "#15130f" },
} satisfies Record<string, Theme>;

export const WIDTH = 846;
// Measured advance of Departure Mono, in em.
export const ADVANCE = 0.636;
export const HEIGHT = 352;
// Nothing clips in WebKit: this many characters fit beside the label and the longest age when wide, and fill the row when narrow.
export const REPO_CHARS = 46;
export const SLOT_SECONDS = 5;
export const SHOT_WIDTH = 400;
export const SHOT_HEIGHT = 225;
export const FADE_SECONDS = 0.5;

function seconds(value: number): string {
  return `${Number(value.toFixed(3))}s`;
}

function percent(part: number, whole: number): string {
  return `${Number(((part / whole) * 100).toFixed(3))}%`;
}

export function reelKeyframes(count: number, theme: Theme): string {
  const cycle = count * SLOT_SECONDS;
  const shown = percent(FADE_SECONDS, cycle);
  const leaving = percent(SLOT_SECONDS - FADE_SECONDS, cycle);
  const gone = percent(SLOT_SECONDS, cycle);
  return [
    `@keyframes reel{0%{visibility:visible}${gone},100%{visibility:hidden}}`,
    `@keyframes fade-text{0%{color:${theme.bg}}${shown},${leaving}{color:${theme.text}}${gone},100%{color:${theme.bg}}}`,
    `@keyframes pip{0%{border-color:${theme.text};background-color:${theme.text}}${gone},100%{border-color:${theme.line};background-color:${theme.bg}}}`,
    `@keyframes curtain{0%,100%{background-color:${theme.bg}}${percent(FADE_SECONDS, SLOT_SECONDS)},${percent(SLOT_SECONDS - FADE_SECONDS, SLOT_SECONDS)}{background-color:${theme.bg}00}}`,
  ].join("\n");
}

export function slideDelays(count: number): string[] {
  return Array.from({ length: count }, (_, i) => seconds(i * SLOT_SECONDS));
}

// WebKit paints render layers in a foreignObject unscaled: no position, opacity, transform, overflow.
function style(theme: Theme, count: number, fontBase64: string): string {
  const cycle = seconds(count * SLOT_SECONDS);
  const delays = slideDelays(count)
    .map(
      (delay, i) =>
        `.slide:nth-child(${i + 1}),.shot:nth-child(${i + 1}),.pip:nth-child(${i + 1}){animation-delay:${delay}}`,
    )
    .join("\n");
  return `@font-face{font-family:"Departure Mono";src:url(data:font/woff2;base64,${fontBase64}) format("woff2");font-weight:400;font-style:normal}
*{box-sizing:border-box;margin:0;padding:0}
.hero{display:flex;flex-direction:column;width:${WIDTH}px;height:${HEIGHT}px;padding:26px 32px;border:2px solid ${theme.line};background:${theme.bg};color:${theme.text};font:400 16px/1.4 "Departure Mono",ui-monospace,monospace;font-synthesis:none;-webkit-font-smoothing:antialiased}
.top{display:grid;grid-template-columns:1fr auto;grid-template-rows:auto 1fr;column-gap:24px;flex:1}
.name{font-size:55px;line-height:1;color:${theme.accent}}
.reel{display:grid;grid-template-rows:1fr auto;margin-top:20px;padding-top:18px;border-top:2px dashed ${theme.line}}
.slide{grid-area:1/1;font-size:22px;line-height:1.25;visibility:hidden;animation:reel ${cycle} steps(1,end) infinite,fade-text ${cycle} linear infinite}
.shots{grid-area:1/2/3;display:grid;align-self:end;border:2px solid ${theme.line}}
.shot{grid-area:1/1;display:block;width:${SHOT_WIDTH}px;height:${SHOT_HEIGHT}px;visibility:hidden;animation:reel ${cycle} steps(1,end) infinite}
.curtain{grid-area:1/1;animation:curtain ${seconds(SLOT_SECONDS)} linear infinite}
.pips{grid-row:2;display:flex;gap:8px}
.pip{width:10px;height:10px;border:2px solid ${theme.line};animation:pip ${cycle} steps(1,end) infinite}
.foot{display:flex;align-items:baseline;gap:0 16px;margin-top:20px;padding-top:18px;border-top:2px dashed ${theme.line};color:${theme.muted};font-size:12px;white-space:nowrap}
.label,.age{letter-spacing:1px}
.repo{flex:1;font-size:16px}
.pushed{color:${theme.text}}
${delays}
${reelKeyframes(count, theme)}
@media (max-width:500px){
.hero{padding:20px 34px;border-width:4px}
.name{font-size:55px}
.top{column-gap:20px}
.reel{margin-top:10px;padding-top:10px;border-top-width:4px}
.slide{font-size:33px}
.shots{border-width:4px}
.shot{width:372px;height:209px}
.pips{gap:14px}
.pip{width:16px;height:16px;border-width:4px}
.foot{flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top-width:4px;font-size:24px;line-height:1.25}
.label{flex:1}
.repo{order:1;flex:0 0 100%;font-size:26px}
}
@media (prefers-reduced-motion:reduce){
.slide,.shot,.curtain{animation:none}
.slide:first-child,.shot:first-child{visibility:visible}
.pips{display:none}
}`;
}

function foot(activity: Activity, now: number): string {
  const [repo, age, pushed] =
    typeof activity === "object"
      ? [clip(activity.repo, REPO_CHARS), timeAgo(activity.at, now).toUpperCase(), " pushed"]
      : [MISSING[activity], "", ""];
  return `<p class="foot"><span class="label">LATEST PUBLIC PUSH</span><span class="repo${pushed}">${escapeXml(repo)}</span><span class="age">${age}</span></p>`;
}

export type HeroOptions = {
  content: Content;
  theme: Theme;
  font: string;
  activity: Activity;
  now: number;
  lag: number | null;
  shots: string[];
};

export function renderHero({
  content,
  theme,
  font,
  activity,
  now,
  lag,
  shots,
}: HeroOptions): string {
  const count = content.projects.length;
  const lagAttribute = lag === null ? "" : ` data-lag="${lag}"`;
  const slides = content.projects
    .map((project) => `<p class="slide">${escapeXml(project.title)}</p>`)
    .join("\n");
  const images = shots
    .map((shot) => `<img class="shot" alt="" src="data:image/webp;base64,${shot}"/>`)
    .join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-labelledby="title"${lagAttribute}>
<title id="title">${escapeXml(`${content.name}: ${content.intro}`)}</title>
<style>
${style(theme, count, font)}
</style>
<foreignObject x="0" y="0" width="${WIDTH}" height="${HEIGHT}">
<div xmlns="http://www.w3.org/1999/xhtml" class="hero">
<div class="top">
<p class="name">${escapeXml(content.name)}</p>
<div class="reel">
${slides}
<div class="pips">${'<span class="pip"></span>'.repeat(count)}</div>
</div>
<div class="shots">
${images}
<div class="curtain"></div>
</div>
</div>
${foot(activity, now)}
</div>
</foreignObject>
</svg>
`;
}
