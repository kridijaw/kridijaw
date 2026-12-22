import type { Mood } from "./pet-state.ts";

export const CHICK_W = 184;
export const CHICK_H = 136;

export const LINE = "#4a2f0b";
const INK = {
  yolk: "#ffd75e",
  shade: "#eeb53a",
  hair: "#d8632a",
  shine: "#f0935c",
  eye: "#1a1208",
  glint: "#fff",
  beak: "#f58a1f",
  mouth: "#7f2a1e",
  tongue: "#ef7a7a",
  blush: "#ff7d5c",
  flush: "#ff5c4a",
  bags: "#d79a2e",
  drool: "#9bd8ff",
  anger: "#e5534b",
  cream: "#f4efe6",
  cup: "#2b2118",
};

const EYES = [75, 109];

function stroke(d: string, color: string, width: number): string {
  return `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
}

function piped(d: string, color: string, width: number): string {
  return stroke(d, LINE, width + 4.4) + stroke(d, color, width);
}

type Glint = [dx: number, dy: number, r: number];

function eyes(cy: number, rx: number, ry: number, glints: Glint[]): string {
  const pair = EYES.map((cx) => {
    const dots = glints.map(
      ([dx, dy, r]) => `<circle cx="${cx + dx}" cy="${cy + dy}" r="${r}" fill="${INK.glint}"/>`,
    );
    return `<g class="eye"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${INK.eye}"/>${dots.join("")}</g>`;
  }).join("");
  return `<g class="look">${pair}</g>`;
}

function lidded(): string {
  return EYES.map(
    (cx) =>
      `<g class="eye"><path fill="${INK.eye}" d="M${cx - 5.6} 73A5.6 6.6 0 0 0 ${cx + 5.6} 73Z"/><circle cx="${cx + 2}" cy="75.4" r="1.3" fill="${INK.glint}"/>${stroke(`M${cx - 7} 73H${cx + 7}`, LINE, 2.4)}</g>`,
  ).join("");
}

function blush(opacity: number, color = INK.blush, rx = 7, ry = 4): string {
  return [62, 122]
    .map(
      (cx) =>
        `<ellipse class="blush" cx="${cx}" cy="86" rx="${rx}" ry="${ry}" fill="${color}" opacity="${opacity}"/>`,
    )
    .join("");
}

function beak(d: string, inside = ""): string {
  return `<g class="beak"><path fill="${INK.beak}" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round" d="${d}"/>${inside}</g>`;
}

// The left wing; the right one mirrors it.
function wing(cx: number, cy: number, deg: number): string {
  return `<ellipse cx="${cx}" cy="${cy}" rx="8" ry="12" transform="rotate(${deg} ${cx} ${cy})"/>`;
}

function feet(spread: number): string {
  const d = [92 - spread, 92 + spread]
    .map((x) => `M${x} 120V128M${x} 128L${x - 7} 132M${x} 128V133M${x} 128L${x + 7} 132`)
    .join("");
  return piped(d, INK.beak, 3);
}

type Shadow = [cx: number, rx: number];

type Look = {
  strand: string;
  face: string;
  marks?: (muted: string) => string;
  wing?: string;
  feet?: string;
  // Moves everything above the feet.
  body?: string;
  shadow?: Shadow;
};

// Two eighth notes leaving the right earcup.
function notes(muted: string): string {
  return [
    [149, 44, 1.3],
    [155, 48, 1],
  ]
    .map(
      ([x, y, scale], i) =>
        `<g class="note n${i}"><g transform="translate(${x} ${y}) scale(${scale})" stroke="${muted}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="3.4" cy="11" rx="2.6" ry="1.9" fill="${muted}" transform="rotate(-20 3.4 11)"/><path fill="none" d="M6 10.4V1.4Q6.8 4.2 10.2 5.6"/></g></g>`,
    )
    .join("");
}

const WING = wing(45, 102, 24);
const FEET = feet(15);
const SHADOW: Shadow = [92, 36];

const LOOKS: Record<Mood, Look> = {
  content: {
    strand: "M92 26C89 16 94 7 103 8",
    face:
      eyes(72, 5.6, 7.6, [
        [2, -3.2, 2.1],
        [-1.6, 3.4, 1],
      ]) +
      blush(0.7) +
      beak("M85 81Q92 77 99 81Q92 93 85 81Z"),
    marks: notes,
  },
  happy: {
    wing: wing(33, 90, -42),
    body: "translate(0 -2)",
    strand: "M92 26C88 15 93 4 103 4",
    face:
      stroke("M69 75Q75 65 81 75M103 75Q109 65 115 75", INK.eye, 3) +
      blush(0.95, INK.blush, 8, 4.6) +
      beak(
        "M84 80Q92 76 100 80Q99 93 92 93Q85 93 84 80Z",
        `<path fill="${INK.mouth}" d="M87.5 83Q92 81.5 96.5 83Q96 90 92 90Q88 90 87.5 83Z"/>`,
      ),
    marks: notes,
  },
  hungry: {
    strand: "M92 26C91 17 98 11 106 15",
    face:
      eyes(72, 6, 8.2, [
        [2, -3.6, 2.8],
        [-2.2, 3.6, 1.6],
      ]) +
      stroke("M67 62L78 58.5M117 62L106 58.5", LINE, 2.2) +
      blush(0.7) +
      beak(
        "M83 81Q92 76 101 81Q100 98 92 98Q84 98 83 81Z",
        `<path fill="${INK.mouth}" d="M86.5 84Q92 82 97.5 84Q97 94.5 92 94.5Q87 94.5 86.5 84Z"/><ellipse cx="92" cy="92.6" rx="3" ry="1.7" fill="${INK.tongue}"/>`,
      ) +
      `<path class="drool" fill="${INK.drool}" stroke="${LINE}" stroke-width="1.2" stroke-linejoin="round" d="M102 92Q106 99 102 101.5Q98 99 102 92Z"/>`,
  },
  tired: {
    wing: wing(47, 110, 4),
    feet: feet(19),
    body: "translate(92 125) rotate(-8) scale(1.06 .9) translate(-92 -124)",
    shadow: [88, 42],
    strand: "M92 26C91 17 99 12 107 17C110 20 110 24 107 27",
    face:
      lidded() +
      stroke("M70 83.5Q75 85.8 80 83.5M104 83.5Q109 85.8 114 83.5", INK.bags, 1.5) +
      blush(0.4) +
      beak("M86 83Q92 80 98 83Q92 91 86 83Z"),
  },
  grumpy: {
    wing: `<path d="M54 86C42 88 31 96 32 102C33 108 44 112 58 110Z"/>`,
    feet: feet(21),
    body: "translate(92 124) scale(1.05 1.03) translate(-92 -124)",
    shadow: [92, 42],
    strand: "M92 26L87 17L96 14L91 5",
    face:
      eyes(73.5, 5.4, 6.4, [[1.6, -0.5, 1.5]]) +
      `<path fill="${INK.yolk}" d="M67 63L83 70V62L67 60ZM117 63L101 70V62L117 60Z"/>` +
      stroke("M67 63L83 70M117 63L101 70", LINE, 3) +
      blush(0.85, INK.flush) +
      beak("M85 86Q92 78 99 86Q92 89 85 86Z") +
      stroke("M50 94Q44 101 50 108M134 94Q140 101 134 108", LINE, 2.2),
    marks: () =>
      `<g class="vein">${stroke(
        "M148 24Q152 28 148 32M160 24Q156 28 160 32M150 22Q154 26 158 22M150 34Q154 30 158 34",
        INK.anger,
        2.2,
      )}</g>`,
  },
  asleep: {
    wing: wing(47, 106, 10),
    feet: "",
    body: "translate(0 10)",
    shadow: [92, 50],
    strand: "M92 26C92 19 100 17 106 23",
    face:
      stroke("M69 72Q75 78 81 72M103 72Q109 78 115 72", INK.eye, 3) +
      blush(0.7) +
      beak("M86 82Q92 79 98 82Q92 90 86 82Z"),
    marks: (muted) =>
      [
        ["M146 35h11l-11 11h11", 3],
        ["M160 20h8l-8 8h8", 2.2],
        ["M171 9.5h5.5l-5.5 5.5h5.5", 1.6],
      ]
        .map(
          ([d, width], i) =>
            `<path class="z z${i}" fill="none" stroke="${muted}" stroke-width="${width}" stroke-linejoin="round" d="${d}"/>`,
        )
        .join(""),
  },
};

// Drawn twice, outline then fill, so the wings and the body share one outline.
function body(shape: string): string {
  const shapes = `<g class="wing l">${shape}</g>
<g class="wing r"><g transform="matrix(-1 0 0 1 184 0)">${shape}</g></g>
<ellipse cx="92" cy="79" rx="48" ry="45"/>`;
  return `<g fill="${LINE}" stroke="${LINE}" stroke-width="5">
${shapes}
</g>
<g fill="${INK.yolk}">
${shapes}
</g>
<path fill="${INK.shade}" d="M49.55 100A48 45 0 0 0 134.45 100Q92 128 49.55 100Z"/>`;
}

const BOWL = `<path fill="${INK.hair}" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round" d="M40 63C38 38 62 24 92 24C122 24 146 38 144 63C128 54 56 54 40 63Z"/>
${stroke("M58 44C64 36 74 32 84 31", INK.shine, 1.5)}`;

const HEADPHONES = `${piped("M46 72C46 39.5 68 28 92 28C116 28 138 39.5 138 72", INK.cream, 4.6)}
<g stroke="${LINE}" stroke-width="2.4" fill="${INK.cup}"><rect x="35" y="64" width="17" height="30" rx="8"/><rect x="132" y="64" width="17" height="30" rx="8"/></g>
<rect x="38.5" y="70" width="4" height="18" rx="2" fill="${INK.cream}"/><rect x="141.5" y="70" width="4" height="18" rx="2" fill="${INK.cream}"/>`;

export function chick(mood: Mood, muted: string): string {
  const look = LOOKS[mood];
  const [cx, rx] = look.shadow ?? SHADOW;
  return `<ellipse class="shadow" cx="${cx}" cy="133" rx="${rx}" ry="5"/>
<g class="hop">
<g class="breath">
${look.feet ?? FEET}
<g class="lean">
<g${look.body ? ` transform="${look.body}"` : ""}>
${body(look.wing ?? WING)}
${BOWL}
${piped(look.strand, INK.hair, 3.4)}
${HEADPHONES}
${look.face}
</g>
</g>
</g>
</g>${look.marks ? `\n${look.marks(muted)}` : ""}`;
}
