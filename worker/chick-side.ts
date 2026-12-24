import { bodyId, shadow, strand, TOES, waddle } from "./chick.ts";
import type { Mood } from "./pet-state.ts";
import { at, BLUSH, PX, paint } from "./pixels.ts";

export const WALKERS = ["happy", "content", "hungry", "tired"] as const;
export type Walker = (typeof WALKERS)[number];

export function isWalker(mood: Mood): mood is Walker {
  return (WALKERS as readonly Mood[]).includes(mood);
}

export type SideView = "walk" | "dash" | "skip" | "waddle" | "stand" | "bow" | "back";
export const VIEWS: Record<Walker, readonly SideView[]> = {
  happy: ["walk", "dash", "skip", "waddle", "stand", "back"],
  content: ["walk", "waddle", "stand", "bow"],
  hungry: ["walk", "dash", "waddle", "stand", "bow"],
  tired: ["walk", "waddle", "stand"],
};

// How far the body rises on `pass`, in the card's units.
export const LIFT: Record<Walker, number> = { happy: 8, content: 4, hungry: 4, tired: 4 };

const BODY =
  paint(
    at(
      8,
      6,
      ".........############",
      ".......##hhh#ccc#hhhh##",
      ".....##hhhhh#ccc#hhhhhh##",
      "....#hhhhhhh#ccc#hhhhhhhh#",
      "...#hhhhhhhh#ccc#hhhhhhhhh#",
      "...#hhhhhhhh#ccc#hhhhhhhhh#",
      "..#hhhhhhhhh#ccc#hhhhhhhhhh#",
      "..#hhhhhhhhh#ccc#hhhhhhhhhh#",
      "..#hh########ccc############",
      "..#hh#yyyyyy#ccc#yyyyyyyyyy#",
      "..###yyyyyyykkkkkyyyyyyyyyy#",
      "..#yyyyyyyykkkkkkkyyyyyyyyy#",
      "..#yyyyyyyykklllkkyyyyyyyyy#",
      "..#yyyyyyyykklllkkyyyyyyyyy#",
      "..#yyyyyyyykklllkkyyyyyyyyy#",
      "..#yyyyyyyykkkkkkkyyyyyyyyy#",
      "..#yyyyyyyyykkkkkyyyyyyyyyy#",
      "###yyyyyyyyyyyyyyyyyyyyyyyy#",
      "#yyyyyyyyyyyyyyyyyyyyyyyyy#",
      ".####yyyyyyyyyyyyyyyyyyyy#",
      "....#yyyyyyyyyyyyyyyyyyyy#",
      ".....#sssyyyyyyyyyyyysss#",
      "......#ssssssssssssssss#",
      ".......##ssssssssssss##",
      ".........############",
    ),
  ) + paint(at(14, 10, "...ii", ".ii..", "i...."));

const LEG = "#o#..";
const FOOT = [LEG, LEG, "#ooo#", "#####"];
const STRIDE = paint(at(18, 30, ...FOOT)) + paint(at(24, 30, ...FOOT));
// The longer leg closes the gap the lifted body leaves.
const PASS = paint(at(21, 28, LEG, LEG, ...FOOT));

const WING = [".#####.", "#yyyyy#", ".#yyyy#", "..#yyy#", "...#yy#", "....##."];
const DROOP = ["...###.", "..#yyy#", ".#yyyy#", ".#yyyy#", "#yyyy#.", "#yyy#..", ".###..."];

function blush(opacity: number, width = 3, height = 1): string {
  return `<rect x="${30 * PX}" y="${21 * PX}" width="${width * PX}" height="${height * PX}" fill="${BLUSH}" opacity="${opacity}"/>`;
}

const FACES: Record<Walker, string> = {
  happy:
    paint(at(12, 20, ...WING)) +
    paint(at(28, 17, ".eee.", "e...e")) +
    blush(0.95, 4, 2) +
    paint(at(34, 20, "bbbbb", "bbbb.")),
  content:
    paint(at(12, 22, ...WING)) +
    paint(at(29, 16, "eew", "eee", "eee", "eee")) +
    blush(0.7) +
    paint(at(34, 20, "bbbbb", "bbbb.")),
  hungry:
    paint(at(12, 22, ...WING)) +
    paint(at(29, 16, "eew", "eee", "eee", "wee")) +
    blush(0.7) +
    paint(at(34, 20, "bbbbb", "bbbb.")) +
    paint(at(37, 22, "d", "d")),
  tired:
    paint(at(12, 23, ...DROOP)) +
    paint(at(28, 17, "#####", ".eew.", ".eee.")) +
    paint(at(29, 20, "ggg")) +
    blush(0.4) +
    paint(at(34, 21, "bbbbb", "bbbb.")),
};

const BOW =
  paint(
    at(
      10,
      7,
      "...........############.......",
      ".........##hhhhhhh#ccc###.....",
      ".......##hhhhhhhhh#ccc#hh##...",
      "......#hhhhhhhhhh#ccc#hhhhh#..",
      ".....#h###hhhhhhh#ccc#hhhhhh#.",
      ".....###yy##hhhh#ccc#hhhhhhh#.",
      "....#yyyyyyy##hh#ccc#hhhhhhhh#",
      "....#yyyyyyyyy##ccc#hhhhhhhhh#",
      "....#yyyyyyyyyy#ccc#hhhhhhhhh#",
      "....#yyyyyyyyy#ccc##hhhhhhhhh#",
      "....#yyyyyyyykkkkkyy##hhhhhhh#",
      "....#yyyyyyykkkkkkkyyy##hhhhh#",
      "###.#yyyyyyykklllkkyyyyy##hhh#",
      "#yy##yyyyyyykklllkkyyyyyyy##h#",
      ".#yyyyyyyyyykklllkkyyyyyyyyy##",
      "..###yyyyyyykkkkkkkyyyyyyyyyy#",
      "....#yyyyyyyykkkkkyyyyyyyyyyy#",
      "....#yyyyyyyyyyyyyyyyyyyyyyy#.",
      ".....#yyyyyyyyyyyyyyyyyyyyy#..",
      ".....#yyyyyyyyyyyyyyyyyyyyy#..",
      "......#yyyyyyyyyyyyyyyyyyyy#..",
      ".......#ssssyyyyyyyyyyssss#...",
      "........#ssssssssssssssss#....",
      ".........##ssssssssssss##.....",
      "...........############.......",
    ),
  ) +
  paint(at(19, 9, "..iii", "ii...")) +
  paint(at(16, 22, ...WING)) +
  paint(at(33, 22, "eee")) +
  paint(at(35, 27, ".bb..", "bbbb.", "bbbb.", ".bbbb", "..bbb", "....b"));

const TAIL = paint(at(20, 21, "..##..", ".#yy#.", "#yyyy#", "#yyyy#", ".####."));
const FEET = paint(at(17, 30, ...TOES)) + paint(at(24, 30, ...TOES));

export function sideChick(mood: Walker): string {
  const profile = `<use href="#side-${mood}"/>`;
  const gait = `<g class="stride">${STRIDE}</g>
<g class="pass">${PASS}</g>
<g class="gait">${profile}</g>`;
  const views: Record<Exclude<SideView, "waddle">, string> = {
    walk: gait,
    dash: gait,
    skip: `<g class="bounce">${STRIDE}${profile}</g>`,
    stand: `${STRIDE}${profile}`,
    back: `${FEET}${strand(mood)}<use href="#${bodyId(mood)}"/>${TAIL}`,
    bow: `${STRIDE}${BOW}<g transform="translate(${8 * PX} ${PX})">${strand(mood)}</g>`,
  };
  return `<defs><g id="side-${mood}"${mood === "tired" ? ` transform="translate(0 ${PX})"` : ""}>
${strand(mood)}
${BODY}
${FACES[mood]}
</g></defs>
<g class="turn">
${VIEWS[mood]
  .filter((view) => view !== "waddle")
  .map((view) => `<g class="${view}">${shadow(14, 31)}${views[view]}</g>`)
  .join("\n")}
</g>
${waddle(mood)}`;
}
