import { type Content, escapeXml } from "./content.ts";

export type Theme = { bg: string; text: string; muted: string; accent: string; line: string };

export const THEMES = {
  dark: { bg: "#0d0e12", text: "#ebe8e2", muted: "#a9adb7", accent: "#ffb547", line: "#2b2f3a" },
  light: { bg: "#e9e1c9", text: "#15130f", muted: "#4f4a3f", accent: "#15130f", line: "#15130f" },
} satisfies Record<string, Theme>;

export const WIDTH = 846;
export const HEIGHT = 304;
export const SLOT_SECONDS = 12;
export const FADE_SECONDS = 0.5;

export function displayUrl(link: string): string {
  if (link.startsWith("mailto:")) return link.slice("mailto:".length);
  const { host, pathname } = new URL(link);
  return (host + pathname).replace(/^www\./, "").replace(/\/$/, "");
}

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
  const fade = (name: string, color: string) =>
    `@keyframes ${name}{0%{color:${theme.bg}}${shown},${leaving}{color:${color}}${gone},100%{color:${theme.bg}}}`;
  return [
    `@keyframes reel{0%{visibility:visible}${gone},100%{visibility:hidden}}`,
    fade("fade-text", theme.text),
    fade("fade-muted", theme.muted),
    fade("fade-accent", theme.accent),
    `@keyframes pip{0%{border-color:${theme.accent};background-color:${theme.accent}}${gone},100%{border-color:${theme.line};background-color:${theme.bg}}}`,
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
        `.slide:nth-child(${i + 1}),.slide:nth-child(${i + 1})>*,.pip:nth-child(${i + 1}){animation-delay:${delay}}`,
    )
    .join("\n");
  return `@font-face{font-family:"Departure Mono";src:url(data:font/woff2;base64,${fontBase64}) format("woff2");font-weight:400;font-style:normal}
*{box-sizing:border-box;margin:0;padding:0}
.hero{display:flex;flex-direction:column;width:${WIDTH}px;height:${HEIGHT}px;padding:28px 32px;border:2px solid ${theme.line};background:${theme.bg};color:${theme.text};font:400 16px/1.4 "Departure Mono",ui-monospace,monospace;font-synthesis:none;-webkit-font-smoothing:antialiased}
.name{font-size:44px;line-height:1.1;color:${theme.accent}}
.reel{display:grid;grid-template-rows:1fr auto;flex:1;margin-top:24px;padding-top:18px;border-top:2px dashed ${theme.line}}
.slide{grid-area:1/1;display:flex;flex-direction:column;visibility:hidden;animation:reel ${cycle} steps(1,end) infinite}
.title{font-size:22px;line-height:1.25}
.blurb{margin-top:4px}
.url{margin-top:auto;padding-top:8px;font-size:14px}
.url{color:${theme.muted};animation:fade-muted ${cycle} linear infinite}
.title{color:${theme.accent};animation:fade-accent ${cycle} linear infinite}
.blurb{animation:fade-text ${cycle} linear infinite}
.pips{grid-row:2;display:flex;gap:8px;margin-top:14px}
.pip{width:10px;height:10px;border:2px solid ${theme.line};animation:pip ${cycle} steps(1,end) infinite}
${delays}
${reelKeyframes(count, theme)}
@media (max-width:500px){
.hero{padding:26px 34px;border-width:4px}
.name{font-size:52px}
.url{display:none}
.reel{margin-top:16px;padding-top:18px;border-top-width:4px}
.title{font-size:36px}
.blurb{margin-top:6px;font-size:28px;line-height:1.3}
.pips{gap:14px;margin-top:16px}
.pip{width:18px;height:18px;border-width:4px}
}
@media (prefers-reduced-motion:reduce){
.slide,.slide>*{animation:none}
.slide:first-child{visibility:visible}
.pips{display:none}
}`;
}

export function renderHero(content: Content, theme: Theme, fontBase64: string): string {
  const count = content.projects.length;
  const slides = content.projects
    .map(
      (project) =>
        `<div class="slide"><p class="title">${escapeXml(project.title)}</p><p class="blurb">${escapeXml(project.blurb)}</p><p class="url">${escapeXml(displayUrl(project.url))}</p></div>`,
    )
    .join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-labelledby="title">
<title id="title">${escapeXml(`${content.name}: ${content.intro}`)}</title>
<style>
${style(theme, count, fontBase64)}
</style>
<foreignObject x="0" y="0" width="${WIDTH}" height="${HEIGHT}">
<div xmlns="http://www.w3.org/1999/xhtml" class="hero">
<p class="name">${escapeXml(content.name)}</p>
<div class="reel">
${slides}
<div class="pips">${'<span class="pip"></span>'.repeat(count)}</div>
</div>
</div>
</foreignObject>
</svg>
`;
}
