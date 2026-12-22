import type { PetState } from "./pet-state.ts";

// Icons are drawn in pixels of the mood word, 7 to a side like the font's own heart.
const SIZE = 7;
const STEP = SIZE + 3;

type Inks = [fill: string, detail?: string];
export type Ground = "dark" | "light";

type Meter = {
  value: (state: PetState) => number;
  // One string per row; "o" is a pixel in the detail ink.
  rows: string[];
  dark: Inks;
  // Deeper, since nothing outlines the icon against the paper.
  light: Inks;
};

const METERS: Meter[] = [
  {
    value: (state) => 100 - state.hunger,
    rows: ["..XXX..", ".XXoXX.", "XoXXXXX", "XXXXoXX", "XXoXXXX", ".XXXoX.", "..XXX.."],
    dark: ["#e6a04e", "#7f4a1e"],
    light: ["#c9772a", "#5a3212"],
  },
  {
    value: (state) => state.energy,
    rows: ["...XXX.", "..XXX..", ".XXX...", "XXXXXXX", "...XXX.", "..XXX..", ".XX...."],
    dark: ["#ffd75e"],
    light: ["#e0a11b"],
  },
  {
    value: (state) => state.mood,
    rows: [".XX.XX.", "XXXXXXX", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."],
    dark: ["#e5819b"],
    light: ["#d6577a"],
  },
];

export const METERS_W = STEP * (METERS.length - 1) + SIZE;
export const METERS_H = SIZE;

function runs(rows: string[], pixels: RegExp): string {
  return rows
    .flatMap((row, y) =>
      [...row.matchAll(pixels)].map(
        ({ index, 0: run }) => `M${index} ${y}h${run.length}v1h-${run.length}z`,
      ),
    )
    .join("");
}

// Each icon fills from the bottom, a row at a time, as its stat rises.
function icon(
  { value, rows, ...inks }: Meter,
  state: PetState,
  ground: Ground,
  i: number,
  id: string,
): string {
  const [fill, detail] = inks[ground];
  const shape = runs(rows, /[^.]+/g);
  const level = SIZE - Math.round((SIZE * value(state)) / 100);
  const dots = detail ? `<path fill="${detail}" d="${runs(rows, /o+/g)}"/>` : "";
  return `<g transform="translate(${i * STEP})">
<clipPath id="${id}${i}"><rect y="${level}" width="${SIZE}" height="${SIZE}"/></clipPath>
<path class="slot" d="${shape}"/>
<g clip-path="url(#${id}${i})"><path fill="${fill}" d="${shape}"/>${dots}</g>
</g>`;
}

export function meters(state: PetState, ground: Ground, id = "meter"): string {
  return `<g class="meters">
${METERS.map((meter, i) => icon(meter, state, ground, i, id)).join("\n")}
</g>`;
}
