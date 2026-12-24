import { at, BLUSH, CHICK_W, COLS, FLUSH, PX, paint, type Sprite, trace } from "./pixels.ts";

type Blush = { opacity: number; width: number; height: number; color?: string };
export type Face = { cells: Sprite[]; blush: Blush };

const ROUND: [number, number] = [16, 25];

function pair(y: number, rows: string[], [left, right] = [17, 26]): Sprite[] {
  return [at(left, y, ...rows), at(right, y, ...rows)];
}

function drowsy(): Sprite[] {
  return SLEEPY.map((rows, i) => at(ROUND[i], 17, ...rows));
}

// The right one mirrors the left one.
export function facing(x: number, y: number, rows: string[]): Sprite[] {
  const left = at(x, y, ...rows);
  return [left, flip(left)];
}

export function flip({ x, y, rows }: Sprite): Sprite {
  return at(COLS - x - rows[0].length, y, ...rows.map((row) => [...row].reverse().join("")));
}

const ARC = [".eee.", "e...e"];
const LID = ["e...e", ".eee."];
const SHINY = [".eee.", "eewwe", "eewwe", "eweee", ".eee."];
const GLINT = [".eee.", "ewwee", "ewwee", "eeewe", ".eee."];
const PUPPY = [".eee.", "eewwe", "eewwe", "eeeee", "ewwee", ".eee."];
const WET = [".eee.", "ewwee", "ewwee", "eeeee", "eewwe", ".eee."];
const STARTLED = [".eee.", "ewwwe", "ewewe", "ewwwe", ".eee."];
// Half shut, the lids falling outwards.
export const SLEEPY: [left: string[], right: string[]] = [
  ["..eee", "eeewe", ".eee."],
  ["eee..", "eewee", ".eee."],
];
const SQUEEZED = ["e..", ".ee", "e.."];
const BROW = ["##..", "..##"];

const SMILE = at(21, 20, "bbbb", "bmmb", ".bb.");
const SHUT_BEAK = at(21, 20, "bbbb", ".bb.");
const SONG = at(21, 20, "bbbb", "bmmb", "bmmb", ".bb.");
const YAWN = at(20, 19, ".bbbb.", "bmmmmb", "bmmmmb", "bmttmb", ".bbbb.");
const KISS = at(22, 20, "bb", "bb");
const SULK = at(21, 21, ".bb.", "bbbb");

const WARM: Blush = { opacity: 0.95, width: 4, height: 2 };
const SOFT: Blush = { opacity: 0.7, width: 3, height: 1 };
const HOT: Blush = { opacity: 0.85, width: 3, height: 1, color: FLUSH };
const CHEEKS: Blush = { opacity: 0.85, width: 4, height: 3, color: FLUSH };

const FACES = {
  plain: { cells: [...pair(16, ["eew", "eee", "eee", "eee"]), SHUT_BEAK], blush: SOFT },
  weary: {
    cells: [...drowsy(), ...pair(20, ["ggg"]), at(21, 21, "bbbb", ".bb.")],
    blush: { opacity: 0.4, width: 3, height: 1 },
  },
  huffy: { cells: [...pair(18, ["eee"]), ...facing(16, 16, BROW), SULK], blush: HOT },
  squint: {
    cells: [at(17, 17, "eee", "eew", "eee"), at(26, 18, "eee"), ...facing(16, 16, BROW), SULK],
    blush: HOT,
  },
  joy: { cells: [...pair(17, ARC, ROUND), SMILE], blush: WARM },
  song: { cells: [...pair(17, ARC, ROUND), SONG], blush: WARM },
  nibble: { cells: [...pair(17, ARC, ROUND), SHUT_BEAK], blush: WARM },
  shine: { cells: [...pair(15, SHINY, ROUND), SMILE], blush: WARM },
  glint: { cells: [...pair(15, GLINT, ROUND), SMILE], blush: WARM },
  wink: { cells: [at(16, 15, ...SHINY), at(25, 17, ...ARC), SMILE], blush: WARM },
  kiss: { cells: [at(16, 15, ...SHINY), at(25, 17, ...ARC), KISS], blush: WARM },
  shut: { cells: [...pair(18, ["eee"]), SHUT_BEAK], blush: SOFT },
  left: {
    cells: [...pair(16, ["wee", "eee", "eee", "eee"], [15, 24]), at(20, 20, "bbbb", ".bb.")],
    blush: SOFT,
  },
  right: {
    cells: [...pair(16, ["eew", "eee", "eee", "eee"], [19, 28]), at(22, 20, "bbbb", ".bb.")],
    blush: SOFT,
  },
  down: { cells: [...pair(18, ["eee", "eee", "wee"]), at(21, 22, "bbbb", ".bb.")], blush: SOFT },
  puppy: { cells: [...pair(15, PUPPY, ROUND), at(22, 21, "bb")], blush: WARM },
  wet: { cells: [...pair(15, WET, ROUND), at(22, 21, "bb")], blush: WARM },
  beg: { cells: [...facing(17, 16, SQUEEZED), YAWN], blush: WARM },
  yawn: { cells: [...pair(17, LID, ROUND), YAWN, at(31, 19, "d", "d")], blush: SOFT },
  drowse: { cells: [...pair(18, ["eee"]), at(21, 21, "bbbb", ".bb.")], blush: SOFT },
  sigh: { cells: [...pair(18, ["eee"]), at(22, 21, "bb", "bb")], blush: SOFT },
  wide: { cells: [...pair(15, STARTLED, ROUND), at(22, 21, "bb", "bb")], blush: SOFT },
  puff: { cells: [...pair(18, ["eee"]), ...facing(16, 16, BROW), at(22, 21, "bb")], blush: CHEEKS },
  blow: {
    cells: [...pair(18, ["eee"]), ...facing(16, 16, BROW), at(22, 21, "bb", "bb")],
    blush: HOT,
  },
  sulk: { cells: [...pair(15, PUPPY, ROUND), SULK], blush: CHEEKS },
  shy: {
    cells: [...pair(16, ["eew", "eee", "eee", "eee"], [18, 27]), SMILE],
    blush: { opacity: 1, width: 4, height: 2 },
  },
  snug: { cells: [...pair(18, LID, ROUND), SMILE], blush: WARM },
  munch: { cells: [...pair(18, LID, ROUND), SONG], blush: SOFT },
  peek: { cells: [drowsy()[0], at(25, 18, ...LID), SHUT_BEAK], blush: SOFT },
  awake: { cells: [...drowsy(), SHUT_BEAK], blush: SOFT },
} satisfies Record<string, Face>;
export type FaceName = keyof typeof FACES;

// Each draws the left wing, behind the body; the right one mirrors it.
const WINGS = {
  high: at(
    4,
    12,
    ".###....",
    "#yyy#...",
    "#yyyy#..",
    "#yyyyy#.",
    "#yyyyyy#",
    ".#yyyyyy",
    ".#yyyyyy",
    "..#yyyyy",
    "...#####",
  ),
  half: at(
    3,
    16,
    ".###.....",
    "#yyy##...",
    "#yyyyy##.",
    "#yyyyyyy#",
    ".#yyyyyyy",
    "..##yyyyy",
    "....#####",
  ),
};
export type WingName = keyof typeof WINGS;

const RUB = [
  "..###....",
  ".#yyy#...",
  "#yyyyy#..",
  "#yyyyyy#.",
  ".#yyyyyy#",
  "..#yyyyy#",
  "...#yyyy#",
  "....####.",
];
const PAWS = [".####...", "#yyyy#..", "#yyyyy#.", "#yyyyyy#", ".#yyyyy#", "..#####."];

const MUG = [".######.", "#cffffc#", "#cccccv#", "#cccccv#", "#ccccvv#", ".######."];
const RAISED_MUG = [".######.", "#cccccc#", "#cccccv#", "#cccccv#", "#vvvvvv#", ".######."];
const HANDLE = ["##.", "..#", "..#", "##."];
const HOLDING = [".####...", "#yyyy#..", "#yyyyy#.", ".#yyyyy#", "..#####."];
const RAISING = ["....###.", "..##yyy#", ".#yyyyy#", "#yyyyy#.", "#yyy##..", ".###...."];

export function heldMug(mouth: number): Sprite[] {
  return [
    at(27, mouth + 3, ...HANDLE),
    at(19, mouth + 3, ...MUG),
    ...facing(12, mouth + 4, HOLDING),
  ];
}

export function raisedMug(mouth: number, grip = mouth): Sprite[] {
  return [at(19, mouth, ...RAISED_MUG), ...facing(12, grip + 3, RAISING), at(27, grip, ...HANDLE)];
}

export const BERRY = [".##.", "#du#", "#uu#", ".##."];
const BITTEN = [".#..", "#u#.", "#uu#", ".##."];
const LAST_BITE = [".##.", "#uu#", ".##."];

function heldBerry(rows: string[]): Sprite[] {
  return [at(21, 28 - rows.length, ...rows), ...facing(14, 24, HOLDING)];
}

// Over the face and the belly.
const HANDS = {
  rub: [at(25, 16, ...RUB)],
  rubUp: [at(25, 15, ...RUB)],
  pats: facing(13, 23, PAWS),
  patsIn: facing(14, 22, PAWS),
  mug: heldMug(20),
  mugUp: raisedMug(20),
  berry: heldBerry(BERRY),
  bitten: heldBerry(BITTEN),
  lastBite: heldBerry(LAST_BITE),
};
export type HandName = keyof typeof HANDS;

// The wings that reach over the body, so they are missing at its sides.
export const REACHING: Record<HandName, ("left" | "right")[]> = {
  rub: ["right"],
  rubUp: ["right"],
  pats: ["left", "right"],
  patsIn: ["left", "right"],
  mug: ["left", "right"],
  mugUp: ["left", "right"],
  berry: ["left", "right"],
  bitten: ["left", "right"],
  lastBite: ["left", "right"],
};

const SOLE = [".#.#.", "#o#o#", "#ooo#", "#ooo#", ".###."];
const FOOT = [".#o#.", ".#o#.", "#ooo#", "#####"];

const FEET = {
  sit: [at(14, 28, ...SOLE), at(27, 28, ...SOLE)],
  kickLeft: [at(13, 26, ...SOLE), at(27, 28, ...SOLE)],
  kickRight: [at(14, 28, ...SOLE), at(28, 26, ...SOLE)],
  stompLeft: [at(15, 28, ...FOOT), at(26, 30, ...FOOT)],
  stompRight: [at(15, 30, ...FOOT), at(26, 28, ...FOOT)],
};
export type FeetName = keyof typeof FEET;

const HEART = [".pp.pp.", "ppppppp", "ppppppp", ".ppppp.", "..ppp..", "...p..."];
const SMALL_HEART = [".p.p.", "ppppp", ".ppp.", "..p.."];

const MARKS = {
  heartNear: [at(25, 23, ...SMALL_HEART)],
  heartFar: [at(38, 14, ...SMALL_HEART)],
  heartGone: [at(38, 5, ...HEART)],
  bubbleSmall: [at(25, 23, ".d.", "d.d", ".d.")],
  bubble: [at(25, 23, ".ddd.", "d..wd", "d...d", "d...d", ".ddd.")],
  bubbleBig: [
    at(25, 23, "..ddd..", ".d..wd.", "d....wd", "d.....d", "d.....d", ".d...d.", "..ddd.."),
  ],
  pop: [at(25, 23, "d..d..d", ".......", ".......", "d.....d", ".......", ".......", "d..d..d")],
  steam: facing(4, 13, [".##.", "#cc#", "#cc#", ".##."]),
  steamUp: facing(0, 10, ["..###..", ".#ccc#.", "#ccccc#", "#ccccc#", ".#####."]),
  breath: [at(38, 24, ".##.", "#cc#", ".##.")],
  breathOut: [at(39, 20, "..##..", ".#cc#.", "#cccc#", ".####.")],
};
export type MarkName = keyof typeof MARKS;

export function blush({ opacity, width, height, color = BLUSH }: Blush): string {
  return [17 - width, 29]
    .map(
      (x) =>
        `<rect class="blush" x="${x * PX}" y="${21 * PX}" width="${width * PX}" height="${height * PX}" fill="${color}" opacity="${opacity}"/>`,
    )
    .join("");
}

export function paintAll(sprites: Sprite[]): string {
  return sprites.map(paint).join("");
}

// Without the class, the page's pat would swell these cheeks too.
function plainBlush(look: Blush): string {
  return blush(look).replaceAll(' class="blush"', "");
}

export type Slot = "face" | "left" | "right" | "hands" | "feet" | "mark";

export type Cue = {
  face?: FaceName;
  left?: WingName;
  right?: WingName;
  hands?: HandName;
  feet?: FeetName;
  mark?: MarkName;
  // Tilts the whole chick to its right (1) or its left (-1), which replaces everything but the feet and the mark.
  cocked?: Tilt;
  // Shows the tilted chick's second face.
  other?: boolean;
  // In pixels: the body over its feet, and the whole chick over its shadow.
  x?: number;
  y?: number;
  up?: number;
};

export function draw(slot: Slot, name: string): string {
  switch (slot) {
    case "face": {
      const face = FACES[name as FaceName];
      return `${plainBlush(face.blush)}${paintAll(face.cells)}`;
    }
    case "left":
      return paint(WINGS[name as WingName]);
    case "right":
      return `<g transform="matrix(-1 0 0 1 ${CHICK_W} 0)">${paint(WINGS[name as WingName])}</g>`;
    case "hands":
      return paintAll(HANDS[name as HandName]);
    case "feet":
      return paintAll(FEET[name as FeetName]);
    case "mark":
      return paintAll(MARKS[name as MarkName]);
  }
}

export function wing(name: WingName): Sprite {
  return WINGS[name];
}

export function faceOf(name: FaceName): Face {
  return FACES[name];
}

// The body tilted to its right, without the cups.
const TIPPED = at(
  8,
  5,
  "............#######........",
  "......######ccccccc##......",
  "....##cccccc#######cc#.....",
  "...#cc######hhhhhhh##c#....",
  "..#c##hhhhhhhhhhhhhhh#c#...",
  ".#c##hhhhhhhhhhhhhhhhh#c#..",
  ".#c#hhhhhhhhhhhhhhhhhh#c#..",
  "#c#hhhhhhhhhhhhhhhhhhh#c#..",
  "#c#hhhhhhhhhhhh#######h#c#.",
  "#c#hhhh########yyyyyyy##c#.",
  "#c#h###yyyyyyyyyyyyyyyy##..",
  "#c##yyyyyyyyyyyyyyyyyyyy#..",
  "...#yyyyyyyyyyyyyyyyyyyyy#.",
  "...#yyyyyyyyyyyyyyyyyyyyy#.",
  "...#yyyyyyyyyyyyyyyyyyyyy#.",
  "...#yyyyyyyyyyyyyyyyyyyyy#.",
  "...#yyyyyyyyyyyyyyyyyyyyy#.",
  "...#yyyyyyyyyyyyyyyyyyyyy#.",
  "...#yyyyyyyyyyyyyyyyyyyyy#.",
  "...#yyyyyyyyyyyyyyyyyyyyy#.",
  "...#yyyyyyyyyyyyyyyyyyyy#..",
  "....#yyyyyyyyyyyyyyyyyys#..",
  "....#yyyyyyyyyyyyyyyyss#...",
  ".....#ssyyyyyyyyyyysss#....",
  "......#ssssssssssssss#.....",
  ".......##sssssss#####......",
  ".........#######...........",
);

const LEAN = 0.14;
const PIVOT = { x: 19, y: 27 };

export type Tilt = 1 | -1;

// Moves a part along with the tilt. It keeps its shape, since turning it would break its pixels.
export function tilt(part: Sprite, to: Tilt = 1): Sprite {
  if (to === -1) return flip(tilt(flip(part)));
  const x = Math.round(part.x + (part.rows[0].length - 1) / 2);
  const y = Math.round(part.y + (part.rows.length - 1) / 2);
  const down = -Math.round((x - PIVOT.x) * LEAN);
  const right = Math.round((y + down - PIVOT.y) * LEAN);
  return { ...part, x: part.x + right, y: part.y + down };
}

export function tip(behind: Sprite[], on: Sprite[]): string {
  return paintAll([...behind.map((part) => tilt(part)), TIPPED, ...on.map((part) => tilt(part))]);
}

export function tippedFace({ cells, blush: look }: Face, to: Tilt = 1): string {
  const patch = Array<string>(look.height).fill("x".repeat(look.width));
  const cheeks = [at(17 - look.width, 21, ...patch), at(29, 21, ...patch)].map((cheek) =>
    tilt(cheek, to),
  );
  const d = cheeks.map((cheek) => trace(cheek, "x")).join("");
  return `<path fill="${look.color ?? BLUSH}" opacity="${look.opacity}" d="${d}"/>${paintAll(cells.map((cell) => tilt(cell, to)))}`;
}
