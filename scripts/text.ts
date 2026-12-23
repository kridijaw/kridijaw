import { escapeXml, type Link, type Project } from "./content.ts";
import { ADVANCE, type Theme, WIDTH } from "./hero.ts";

type Layout = { name: string; size: number; line: number; pad: number };
type Row = { x: number; body: string; fill: string };
type Layer = [layout: Layout, rows: Row[]];

// The wide pad makes one wide line as tall as one narrow line, and keeps wrapped rows evenly spaced.
const WIDE: Layout = { name: "wide", size: 16, line: 22, pad: 11 };
const NARROW: Layout = { name: "narrow", size: 26, line: 33, pad: 0 };
const HEADING_WIDE: Layout = { name: "wide", size: 22, line: 28, pad: 12 };
const HEADING_NARROW: Layout = { name: "narrow", size: 33, line: 40, pad: 0 };
const COLUMN_GAP_CHARS = 2;

export const HEADING = "Projects";

export function textPath(name: string, theme: "light" | "dark"): string {
  return `assets/${name}-${theme}.svg`;
}

function round(value: number): number {
  return Number(value.toFixed(3));
}

function chars(count: number, layout: Layout): number {
  return count * layout.size * ADVANCE;
}

function maxChars(layout: Layout): number {
  return Math.floor(WIDTH / (layout.size * ADVANCE));
}

export function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= max)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

function layer([layout, rows]: Layer, height: number): string {
  const top = (height - rows.length * layout.line) / 2;
  const texts = rows.map(
    (row, i) =>
      `<text x="${round(row.x)}" y="${round(top + (i + 0.5) * layout.line)}" fill="${row.fill}" dominant-baseline="central">${row.body}</text>`,
  );
  return `<g class="${layout.name}" font-size="${layout.size}">
${texts.join("\n")}
</g>`;
}

function image(width: number, title: string, font: string, layers: Layer[]): string {
  const height = Math.max(
    ...layers.map(([layout, rows]) => rows.length * layout.line + layout.pad),
  );
  // Switch layouts at the same scale as the cards, whose breakpoint is 500 of their 846px.
  const narrowBelow = Math.round((width * 500) / WIDTH);
  // WebKit floors a scaled image's height to whole pixels; slice keeps the scale tied to the width.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${round(width)}" height="${height}" viewBox="0 0 ${round(width)} ${height}" preserveAspectRatio="xMinYMid slice" role="img" aria-labelledby="title">
<title id="title">${escapeXml(title)}</title>
<style>
@font-face{font-family:"Departure Mono";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:400;font-style:normal}
text{font-family:"Departure Mono",ui-monospace,monospace;font-synthesis:none}
.narrow{display:none}
@media (max-width:${narrowBelow}px){.wide{display:none}.narrow{display:inline}}
</style>
${layers.map((item) => layer(item, height)).join("\n")}
</svg>
`;
}

function paragraph(text: string, layout: Layout, fill: string): Layer {
  const rows = wrap(text, maxChars(layout)).map((line) => ({ x: 0, body: escapeXml(line), fill }));
  return [layout, rows];
}

export function renderIntro(intro: string, theme: Theme, font: string): string {
  const layers = [WIDE, NARROW].map((layout) => paragraph(intro, layout, theme.text));
  return image(WIDTH, intro, font, layers);
}

export function renderHeading(theme: Theme, font: string): string {
  const layers = [HEADING_WIDE, HEADING_NARROW].map((layout) =>
    paragraph(HEADING, layout, theme.text),
  );
  return image(WIDTH, HEADING, font, layers);
}

// Rounded down, because a row of images over 100% wide would wrap.
export function linkPercent(links: Link[]): string {
  return `${Math.floor(100_000 / links.length) / 1000}%`;
}

// The images are equal slices of the line, and each label sits where justifying the whole line puts it.
function linkX(links: Link[], index: number, layout: Layout): number {
  const width = (items: Link[]) =>
    chars(
      items.reduce((sum, item) => sum + item.label.length, 0),
      layout,
    );
  const gap = (WIDTH - width(links)) / Math.max(1, links.length - 1);
  const slice = WIDTH / links.length;
  const x = width(links.slice(0, index)) + index * (gap - slice);
  if (x < -0.001 || x + width([links[index]]) > slice + 0.001)
    throw new Error("content.json: the link labels are too long for one row");
  return x;
}

export function renderLink(links: Link[], index: number, theme: Theme, font: string): string {
  const { label } = links[index];
  const layers = [WIDE, NARROW].map((layout): Layer => {
    const x = linkX(links, index, layout);
    return [layout, [{ x, body: escapeXml(label), fill: theme.accent }]];
  });
  return image(WIDTH / links.length, label, font, layers);
}

export function projectAlt(project: Project): string {
  return `${project.title}: ${project.blurb}`;
}

export function renderProject(
  projects: Project[],
  index: number,
  theme: Theme,
  font: string,
): string {
  const project = projects[index];
  const title = escapeXml(project.title);
  const column = Math.max(...projects.map((item) => item.title.length)) + COLUMN_GAP_CHARS;
  const room = maxChars(WIDE) - column;
  // One height for every project keeps the narrow list evenly spaced.
  if (project.blurb.length > room)
    throw new Error(
      `content.json: the blurb of "${project.title}" is ${project.blurb.length} characters, and one row holds ${room}`,
    );
  const blurb = `<tspan x="${round(chars(column, WIDE))}" fill="${theme.text}">${escapeXml(project.blurb)}</tspan>`;
  const layers: Layer[] = [
    [WIDE, [{ x: 0, body: title + blurb, fill: theme.accent }]],
    [NARROW, [{ x: 0, body: title, fill: theme.accent }]],
  ];
  return image(WIDTH, projectAlt(project), font, layers);
}
