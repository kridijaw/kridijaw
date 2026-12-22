import type { Mood } from "./pet-state.ts";

// One pixel of the chick, in the card's units.
const PX = 4;
const COLS = 46;
export const CHICK_W = COLS * PX;
export const CHICK_H = 34 * PX;

// In painting order. An ink that sits on another is also painted in that one, so no seam opens between them when the card is scaled.
const INKS: Record<string, [color: string, on?: string]> = {
  "#": ["#4a2f0b"],
  y: ["#ffd75e", "#"],
  s: ["#eeb53a", "y"],
  h: ["#d8632a", "#"],
  i: ["#f0935c"],
  c: ["#f4efe6", "#"],
  k: ["#2b2118", "#"],
  l: ["#f4efe6", "k"],
  o: ["#f58a1f", "#"],
  e: ["#1a1208"],
  w: ["#fff", "e"],
  b: ["#f58a1f"],
  m: ["#7f2a1e", "b"],
  t: ["#ef7a7a", "m"],
  g: ["#d79a2e"],
  d: ["#9bd8ff"],
  a: ["#e5534b"],
};
const BLUSH = "#ff7d5c";
const FLUSH = "#ff5c4a";

// One string per row and one character per pixel; "." is empty.
type Sprite = { x: number; y: number; rows: string[] };

export function at(x: number, y: number, ...rows: string[]): Sprite {
  return { x, y, rows };
}

function mirror(rows: string[]): string[] {
  return rows.map((row) => row + [...row].reverse().join(""));
}

function sits(cell: string, ink: string): boolean {
  const under = INKS[cell]?.[1];
  return cell === ink || (under !== undefined && sits(under, ink));
}

function trace({ x, y, rows }: Sprite, ink: string): string {
  return rows
    .flatMap((row, r) => {
      const mask = [...row].map((cell) => (sits(cell, ink) ? "x" : ".")).join("");
      return [...mask.matchAll(/x+/g)].map(({ index, 0: run }) => {
        const width = run.length * PX;
        return `M${(x + index) * PX} ${(y + r) * PX}h${width}v${PX}h-${width}z`;
      });
    })
    .join("");
}

export function paint(sprite: Sprite): string {
  return Object.keys(INKS)
    .map((ink) => [ink, trace(sprite, ink)])
    .filter(([, d]) => d)
    .map(([ink, d]) => `<path fill="${INKS[ink][0]}" d="${d}"/>`)
    .join("");
}

const BODY =
  paint(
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
  ) + paint(at(14, 10, "...ii", ".ii..", "i...."));

const EYES = [17, 26];

function eyes(y: number, rows: string[], xs = EYES): string {
  const pair = xs.map((x) => `<g class="eye">${paint(at(x, y, ...rows))}</g>`).join("");
  return `<g class="look">${pair}</g>`;
}

function both(y: number, rows: string[], xs = EYES): string {
  return xs.map((x) => paint(at(x, y, ...rows))).join("");
}

// The left brow; the right one mirrors it.
function brows(x: number, y: number, rows: string[]): string {
  const right = rows.map((row) => [...row].reverse().join(""));
  return paint(at(x, y, ...rows)) + paint(at(COLS - x - rows[0].length, y, ...right));
}

function blush(opacity: number, color = BLUSH, width = 3, height = 1): string {
  return [17 - width, 29]
    .map(
      (x) =>
        `<rect class="blush" x="${x * PX}" y="${21 * PX}" width="${width * PX}" height="${height * PX}" fill="${color}" opacity="${opacity}"/>`,
    )
    .join("");
}

function beak(y: number, ...rows: string[]): string {
  return `<g class="beak">${paint(at(21, y, ...rows))}</g>`;
}

function feet(spread: number): string {
  const rows = [".#o#.", ".#o#.", "#ooo#", "#####"];
  return paint(at(17 - spread, 30, ...rows)) + paint(at(24 + spread, 30, ...rows));
}

function shadow(from: number, to: number): string {
  const wide = "x".repeat(to - from + 1);
  const narrow = `..${wide.slice(4)}`;
  return `<path class="shadow" d="${trace(at(from, 32, narrow, wide, narrow), "x")}"/>`;
}

type Look = {
  strand: Sprite;
  face: string;
  marks?: (muted: string) => string;
  // The left wing, behind the body; the right one mirrors it.
  wing?: Sprite;
  feet?: string;
  // Rows the body sinks, over the feet.
  sink?: number;
  shadow?: string;
};

// Two eighth notes leaving the right earcup, set in the card's font on its 11px grid.
function notes(muted: string): string {
  return [
    [148, 22],
    [155, 11],
  ]
    .map(
      ([x, size], i) =>
        `<text class="note n${i}" x="${x}" y="60" font-size="${size}" fill="${muted}">♪</text>`,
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
    face: eyes(16, ["eew", "eee", "eee", "eee"]) + blush(0.7) + beak(20, "bbbb", ".bb."),
    marks: notes,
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
      both(17, [".eee.", "e...e"], [16, 25]) +
      blush(0.95, BLUSH, 4, 2) +
      beak(20, "bbbb", "bmmb", ".bb."),
    marks: notes,
  },
  hungry: {
    strand: at(21, 2, "..###.", ".#hhh#", "#hh##.", "#h#...", "###..."),
    face:
      eyes(16, ["eew", "eee", "eee", "wee"]) +
      blush(0.7) +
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
      [16, 25]
        .map((x) => `<g class="eye">${paint(at(x, 17, "#####", ".eew.", ".eee."))}</g>`)
        .join("") +
      both(20, ["ggg"]) +
      blush(0.4) +
      beak(21, "bbbb", ".bb."),
  },
  grumpy: {
    wing: at(7, 22, "..###..", ".#yyy..", "#yyy...", "#yyyy..", "#yyyy..", ".#yyyy.", "..#####"),
    feet: feet(2),
    shadow: shadow(12, 33),
    strand: at(21, 0, ".#....", "#h#...", ".#h##.", "##hh#.", "#h##..", ".#h#..", ".###.."),
    face:
      eyes(17, ["eee", "eee", "eee"]) +
      brows(16, 16, ["##..", "..##"]) +
      blush(0.85, FLUSH) +
      beak(21, ".bb.", "bbbb"),
    marks: () =>
      `<g class="vein">${paint(at(37, 4, ".a.a.", "aa.aa", ".....", "aa.aa", ".a.a."))}</g>`,
  },
  asleep: {
    wing: DROOP,
    feet: "",
    sink: 3,
    shadow: shadow(10, 35),
    strand: at(21, 3, "..###..", ".#hhh#.", "#h###h#", "###.###"),
    face: both(18, ["e...e", ".eee."], [16, 25]) + blush(0.7) + beak(20, "bbbb", ".bb."),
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

export function chick(mood: Mood, muted: string): string {
  const look = LOOKS[mood];
  const wing = paint(look.wing ?? WING);
  return `${look.shadow ?? SHADOW}
<g class="hop">
<g class="breath">
${look.feet ?? FEET}
<g class="lean">
<g${look.sink ? ` transform="translate(0 ${look.sink * PX})"` : ""}>
<g class="wing l">${wing}</g>
<g class="wing r"><g transform="matrix(-1 0 0 1 ${CHICK_W} 0)">${wing}</g></g>
${paint(look.strand)}
${BODY}
${look.face}
</g>
</g>
</g>
</g>${look.marks ? `\n${look.marks(muted)}` : ""}`;
}
