import {
  blush,
  draw,
  type FaceName,
  faceOf,
  flip,
  SLEEPY,
  type Slot,
  tip,
  tippedFace,
  type WingName,
  wing,
} from "./chick-poses.ts";
import { type ActName, actsOf, frameClass, framesOf } from "./pet-acts.ts";
import type { Mood } from "./pet-state.ts";
import { at, CHICK_W, COLS, FLUSH, INKS, mirror, PX, paint, type Sprite, trace } from "./pixels.ts";

const SHEEN = at(14, 10, "...ii", ".ii..", "i....");
const BALL = [
  at(
    0,
    6,
    ...mirror([
      ".................######",
      "...............##cccccc",
      ".............##cc######",
      "............#cc##hhhhhh",
      "...........#c##hhhhhhhh",
      "...........#c#hhhhhhhhh",
      "..........#c#hhhhhhhhhh",
      "..........#c#hhhhhhhhhh",
      "..........#c#h#########",
      "..........#c##yyyyyyyyy",
      ".........####yyyyyyyyyy",
      "........#kkk#yyyyyyyyyy",
      "........#klk#yyyyyyyyyy",
      "........#klk#yyyyyyyyyy",
      "........#klk#yyyyyyyyyy",
      "........#klk#yyyyyyyyyy",
      "........#kkk#yyyyyyyyyy",
      ".........###yyyyyyyyyyy",
      "...........#yyyyyyyyyyy",
      "............#yyyyyyyyyy",
      "............#yyyyyyyyyy",
      ".............#sssyyyyyy",
      "..............#ssssssss",
      "...............##ssssss",
      ".................######",
    ]),
  ),
  SHEEN,
];
const BODY = BALL.map(paint).join("");

const CUP = at(8, 16, ".####", "#kkk#", ...Array<string>(4).fill("#klk#"), "#kkk#", ".###.");

// The row where each mood's beak starts, with the look's sink.
export const MOUTH: Record<Mood, number> = {
  content: 20,
  happy: 20,
  hungry: 20,
  grumpy: 21,
  tired: 22,
  asleep: 23,
};

const EYES = [17, 26];

const WIDE_EYE = [".eee.", "ewwwe", "ewewe", "ewwwe", ".eee."];

function eyes(
  y: number,
  rows: string[],
  wideY: number,
  shut = "eee",
  xs = EYES,
  right = rows,
): string {
  const inset = (WIDE_EYE[0].length - rows[0].length) / 2;
  const pair = xs
    .map(
      (x, i) => `<g class="eye">
<g class="open">${paint(at(x, y, ...(i === 0 ? rows : right)))}</g>
<g class="shut">${paint(at(x, 18, shut))}</g>
<g class="wide">${paint(at(x - inset, wideY, ...WIDE_EYE))}</g>
</g>`,
    )
    .join("");
  return `<g class="look">${pair}</g>`;
}

function arcs(y: number, rows: string[]): string {
  return [16, 25]
    .map(
      (x) => `<g class="eye">
<g class="arc">${paint(at(x, y, ...rows))}</g>
<g class="wide">${paint(at(x, 15, ...WIDE_EYE))}</g>
</g>`,
    )
    .join("");
}

function both(y: number, rows: string[]): string {
  return EYES.map((x) => paint(at(x, y, ...rows))).join("");
}

// The left brow; the right one mirrors it.
function brows(x: number, y: number, rows: string[]): string {
  const right = rows.map((row) => [...row].reverse().join(""));
  return paint(at(x, y, ...rows)) + paint(at(COLS - x - rows[0].length, y, ...right));
}

function beak(y: number, ...rows: string[]): string {
  return `<g class="beak">
<g class="rest">${paint(at(21, y, ...rows))}</g>
<g class="gape">${paint(at(21, y, "bbbb", "bmmb", "bmmb", ".bb."))}</g>
<g class="chomp">${paint(at(21, y, "bbbb", ".bb."))}</g>
</g>`;
}

function feet(spread: number): string {
  const rows = [".#o#.", ".#o#.", "#ooo#", "#####"];
  return `<g class="foot l">${paint(at(17 - spread, 30, ...rows))}</g>
<g class="foot r">${paint(at(24 + spread, 30, ...rows))}</g>`;
}

export function shadow(from: number, to: number): string {
  const wide = "x".repeat(to - from + 1);
  const narrow = `..${wide.slice(4)}`;
  return `<path class="shadow" d="${trace(at(from, 32, narrow, wide, narrow), "x")}"/>`;
}

type Look = {
  strand: Sprite;
  face: string;
  marks?: (muted: string) => string;
  // Drawn first, so a raised wing covers them.
  behind?: (muted: string) => string;
  // The left wing, behind the body; the right one mirrors it.
  wing?: Sprite;
  feet?: string;
  // Rows the body sinks, over the feet.
  sink?: number;
  shadow?: string;
};

// Two eighth notes leaving the left earcup, set in the card's font on its 11px grid.
function notes(muted: string): string {
  return [
    [36, 22],
    [29, 11],
  ]
    .map(
      ([x, size], i) =>
        `<text class="note n${i}" x="${x}" y="60" font-size="${size}" fill="${muted}" text-anchor="end">♪</text>`,
    )
    .join("");
}

const WING = at(8, 22, ".###.", ".#yy#", "#yyy#", "#yyy#", "#yyy#", ".####");
const DROOP = at(9, 23, ".##...", "#yyy..", "#yyy..", "#yyy..", "#yyyy.", ".#yyyy", "..####");
const FEET = feet(0);
const SHADOW = shadow(14, 31);

const LOOKS: Record<Mood, Look> = {
  content: {
    strand: at(21, 1, "..###.", ".#hhh#", "#hh##.", "#h#...", "#h#...", "###..."),
    face:
      eyes(16, ["eew", "eee", "eee", "eee"], 15) +
      blush({ opacity: 0.7, width: 3, height: 1 }) +
      beak(20, "bbbb", ".bb."),
    behind: notes,
  },
  happy: {
    wing: at(
      4,
      19,
      "..##.....",
      ".#yy#....",
      "#yyyy#...",
      "#yyyy##..",
      ".#yyyyyy.",
      "..##yyyyy",
      "....####.",
    ),
    strand: at(21, 0, "..###.", ".#hhh#", "#hh##.", "#h#...", "#h#...", "#h#...", "###..."),
    face:
      arcs(17, [".eee.", "e...e"]) +
      blush({ opacity: 0.95, width: 4, height: 2 }) +
      beak(20, "bbbb", "bmmb", ".bb."),
    behind: notes,
  },
  hungry: {
    strand: at(21, 2, "..###.", ".#hhh#", "#hh##.", "#h#...", "###..."),
    face:
      eyes(16, ["eew", "eee", "eee", "wee"], 15) +
      blush({ opacity: 0.7, width: 3, height: 1 }) +
      beak(20, "bbbb", "bmmb", "bttb", ".bb.") +
      `<path class="drool" fill="${INKS.d[0]}" d="${trace(at(25, 22, "d", "d"), "d")}"/>`,
  },
  tired: {
    wing: DROOP,
    feet: feet(1),
    sink: 1,
    shadow: shadow(12, 33),
    strand: at(21, 3, "..####.", ".#hhhh#", "#hh##h#", "###.###"),
    face:
      eyes(17, SLEEPY[0], 15, "#####", [16, 25], SLEEPY[1]) +
      both(20, ["ggg"]) +
      blush({ opacity: 0.4, width: 3, height: 1 }) +
      beak(21, "bbbb", ".bb."),
  },
  grumpy: {
    wing: at(7, 22, "..###..", ".#yyy..", "#yyy...", "#yyyy..", "#yyyy..", ".#yyyy.", "..#####"),
    feet: feet(2),
    shadow: shadow(12, 33),
    strand: at(21, 0, ".#....", "#h#...", ".#h##.", "##hh#.", "#h##..", ".#h#..", ".###.."),
    face:
      eyes(17, ["eee", "eee", "eee"], 17) +
      brows(16, 16, ["##..", "..##"]) +
      blush({ opacity: 0.85, width: 3, height: 1, color: FLUSH }) +
      beak(21, ".bb.", "bbbb"),
    marks: () =>
      `<g class="vein">
<g class="small">${paint(at(37, 4, ".a.a.", "aa.aa", ".....", "aa.aa", ".a.a."))}</g>
<g class="big">${paint(at(36, 3, "..a.a..", "..a.a..", "aaa.aaa", ".......", "aaa.aaa", "..a.a..", "..a.a.."))}</g>
</g>`,
  },
  asleep: {
    wing: DROOP,
    feet: "",
    sink: 3,
    shadow: shadow(10, 35),
    strand: at(21, 3, "..###..", ".#hhh#.", "#h###h#", "###.###"),
    face:
      arcs(18, ["e...e", ".eee."]) +
      blush({ opacity: 0.7, width: 3, height: 1 }) +
      beak(20, "bbbb", ".bb."),
    marks: (muted) =>
      [
        ["z", 143, 46, 33],
        ["z", 162, 24, 22],
        ["z", 176, 8, 11],
      ]
        .map(
          ([letter, x, y, size], i) =>
            `<text class="z z${i}" x="${x}" y="${y}" font-size="${size}" fill="${muted}">${letter}</text>`,
        )
        .join(""),
  },
};

type Cocked = { wings?: WingName; faces: [FaceName, FaceName?] };

const COCKED: Record<Mood, Cocked> = {
  content: { faces: ["plain"] },
  happy: { wings: "half", faces: ["joy"] },
  hungry: { faces: ["puppy"] },
  tired: { faces: ["weary", "drowse"] },
  grumpy: { faces: ["huffy", "squint"] },
  asleep: { faces: ["snug"] },
};

export function strand(mood: Mood): string {
  return paint(LOOKS[mood].strand);
}

function sunk(mood: Mood): string {
  const { sink } = LOOKS[mood];
  return sink ? ` transform="translate(0 ${sink * PX})"` : "";
}

export function bodyId(mood: Mood): string {
  return `body-${mood}`;
}

export function ballId(mood: Mood): string {
  return `ball-${mood}`;
}

export function cockedFace(mood: Mood): string {
  return tippedFace(faceOf(COCKED[mood].faces[0]));
}

function cocked(mood: Mood): string {
  const { wings, faces } = COCKED[mood];
  const [, other] = faces;
  const side = wings ? wing(wings) : (LOOKS[mood].wing ?? WING);
  const ball = tip([side, flip(side), LOOKS[mood].strand], [SHEEN, CUP, flip(CUP)]);
  const face = cockedFace(mood);
  return `<g class="alt cocked">
<g id="${ballId(mood)}">${ball}</g>
${other ? `<g class="first">${face}</g>\n<g class="alt other">${tippedFace(faceOf(other))}</g>` : face}
</g>`;
}

function alt(acts: ActName[], slot: Slot): string {
  return framesOf(acts, slot)
    .map((name) => `\n<g class="alt ${frameClass(slot, name)}">${draw(slot, name)}</g>`)
    .join("");
}

export function chick(mood: Mood, muted: string, acts = actsOf(mood)): string {
  const look = LOOKS[mood];
  const own = paint(look.wing ?? WING);
  return `${look.behind ? `${look.behind(muted)}\n` : ""}${look.shadow ?? SHADOW}
<g class="leap">
<g class="hop">
<g class="feet">${look.feet ?? FEET}</g>
<g class="breath">
<g class="tilt">
<g class="lean">
<g class="duck">
<g${sunk(mood)}>
<g class="upright">
<g class="left"><g class="wing l">${own}</g></g>${alt(acts, "left")}
<g class="right"><g class="wing r"><g transform="matrix(-1 0 0 1 ${CHICK_W} 0)">${own}</g></g></g>${alt(acts, "right")}
<g class="strand"><g class="whip">${strand(mood)}</g></g>
<g id="${bodyId(mood)}">${BODY}</g>
<g class="face">${look.face}</g>${alt(acts, "face")}${alt(acts, "hands")}
</g>
${cocked(mood)}
</g>
</g>
</g>
</g>
</g>${alt(acts, "feet")}
</g>
</g>${look.marks ? `\n${look.marks(muted)}` : ""}${alt(acts, "mark")}`;
}
