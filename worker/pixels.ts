// One pixel of the chick, in the card's units.
export const PX = 4;
export const COLS = 46;
export const CHICK_W = COLS * PX;
export const CHICK_H = 34 * PX;

// In painting order. An ink that sits on another is also painted in that one, so no seam opens between them when the card is scaled.
export const INKS: Record<string, [color: string, on?: string]> = {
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
  u: ["#3f7fd6"],
  d: ["#9bd8ff"],
  a: ["#e5534b"],
  p: ["#e5819b"],
  f: ["#94522a", "#"],
  v: ["#d3c6b0", "c"],
};
export const BLUSH = "#ff7d5c";
export const FLUSH = "#ff5c4a";

// One string per row and one character per pixel; "." is empty.
export type Sprite = { x: number; y: number; rows: string[] };

export function at(x: number, y: number, ...rows: string[]): Sprite {
  return { x, y, rows };
}

export function mirror(rows: string[]): string[] {
  return rows.map((row) => row + [...row].reverse().join(""));
}

function sits(cell: string, ink: string): boolean {
  const under = INKS[cell]?.[1];
  return cell === ink || (under !== undefined && sits(under, ink));
}

export function trace({ x, y, rows }: Sprite, ink: string): string {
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
