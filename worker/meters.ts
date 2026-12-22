import { LINE } from "./chick.ts";
import type { PetState } from "./pet-state.ts";

const SIZE = 24;
const STEP = SIZE + 6;

type Meter = {
  value: (state: PetState) => number;
  ink: string;
  // Drawn in a 24px box; top and bottom are where its ink starts and ends.
  d: string;
  top: number;
  bottom: number;
  detail: string;
};

const METERS: Meter[] = [
  {
    value: (state) => 100 - state.hunger,
    ink: "#e6a04e",
    d: "M2.5 12a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0-19 0z",
    top: 2.5,
    bottom: 21.5,
    detail: `<g fill="#7f4a1e"><circle cx="8.4" cy="9" r="1.6"/><circle cx="14.6" cy="8" r="1.3"/><circle cx="12.4" cy="14.2" r="1.7"/><circle cx="17" cy="13.6" r="1.2"/><circle cx="7.6" cy="15.4" r="1.2"/></g>`,
  },
  {
    value: (state) => state.energy,
    ink: "#ffd75e",
    d: "M9 1.5h8.5l-3.5 7.5h6l-12 13.5l2.5-9h-6z",
    top: 1.5,
    bottom: 22.5,
    detail: "",
  },
  {
    value: (state) => state.mood,
    ink: "#e5819b",
    d: "M12 21.2c0 0-10.6-7.4-10.6-13a5.8 5.8 0 0 1 10.6-2.4a5.8 5.8 0 0 1 10.6 2.4c0 5.6-10.6 13-10.6 13z",
    top: 3.2,
    bottom: 21.2,
    detail: `<ellipse cx="7" cy="7.6" rx="2" ry="1.4" fill="#fff" opacity=".7" transform="rotate(-35 7 7.6)"/>`,
  },
];

export const METERS_W = STEP * (METERS.length - 1) + SIZE;

// Each icon fills from the bottom as its stat rises.
function icon({ value, ink, d, top, bottom, detail }: Meter, state: PetState, i: number): string {
  const level = Math.round((bottom - ((bottom - top) * value(state)) / 100) * 100) / 100;
  return `<g transform="translate(${i * STEP})">
<clipPath id="meter${i}"><rect y="${level}" width="${SIZE}" height="${SIZE}"/></clipPath>
<path class="slot" d="${d}"/>
<g clip-path="url(#meter${i})"><path fill="${ink}" d="${d}"/>${detail}</g>
<path fill="none" stroke="${LINE}" stroke-width="2" stroke-linejoin="round" d="${d}"/>
</g>`;
}

export function meters(state: PetState): string {
  return `<g class="meters">
${METERS.map((meter, i) => icon(meter, state, i)).join("\n")}
</g>`;
}
