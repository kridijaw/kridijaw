import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { type Browser, type BrowserType, chromium, type Page, webkit } from "playwright";
import { CHICK_H, CHICK_W, chick } from "../worker/chick.ts";
import { LIFT, sideChick, WALKERS, type Walker } from "../worker/chick-side.ts";
import { PET_WIDTH, renderPet } from "../worker/pet-card.ts";
import { renderPetPage, renderStage } from "../worker/pet-page.ts";
import { REACTIONS } from "../worker/pet-reactions.ts";
import { type RoamLayout, route, STRIDE, walks } from "../worker/pet-roam.ts";
import {
  ACTIONS,
  type Action,
  initialState,
  type Mood,
  type PetState,
} from "../worker/pet-state.ts";
import { THEMES } from "./hero.ts";

const { values } = parseArgs({
  options: {
    out: { type: "string", default: ".shots/frames" },
    only: { type: "string", default: "" },
  },
});
const out = resolve(values.out);
const template = readFileSync(new URL("../worker/pet.html", import.meta.url), "utf8");
const font = readFileSync(
  new URL("../fonts/DepartureMono-Regular.woff2", import.meta.url),
  "base64",
);

const awake = initialState(1000);
const STATES: Record<Mood, PetState> = {
  content: awake,
  happy: { ...awake, mood: 80 },
  hungry: { ...awake, hunger: 80 },
  tired: { ...awake, energy: 20 },
  grumpy: { ...awake, mood: 20 },
  asleep: { ...awake, asleepUntil: 5000 },
};
const MOODS = Object.keys(STATES) as Mood[];
// Where the idle loops stand while a reaction plays.
const IDLE_AT = 1250;

// Leaves room for what rises above and falls beside the chick, and lifts the page's own limits on #pet.
const GRID = `#pet{display:grid;grid-template-columns:repeat(12,184px);gap:56px 32px;width:max-content;max-width:none;min-height:0;margin:0;padding:56px 32px 24px}
#pet .chick{display:block;width:184px}
#pet figure{margin:0;text-align:center}
#pet figcaption{margin-top:12px;font-size:22px;line-height:1}`;

type Strip = { name: string; mood: Mood; action?: Action; times: number[] };

function range(from: number, to: number, step: number): number[] {
  return Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
}

const STRIPS: Strip[] = [
  ...ACTIONS.flatMap((action) =>
    MOODS.map((mood) => ({
      name: `react-${action}-${mood}`,
      mood,
      action,
      times: range(0, REACTIONS[action].ms, 50),
    })),
  ),
  ...MOODS.map((mood) => ({ name: `idle-${mood}`, mood, times: range(0, 9700, 100) })),
  ...(["happy", "content"] as const).map((mood) => ({
    name: `loop-pat-${mood}`,
    mood,
    times: range(58600, 60000, 100),
  })),
];

type Roam = { name: string; mood: Walker; layout: RoamLayout };

function roams(prefix: string): Roam[] {
  return WALKERS.flatMap((mood): Roam[] => [
    { name: `${prefix}-${mood}`, mood, layout: "wide" },
    { name: `${prefix}-narrow-${mood}`, mood, layout: "narrow" },
  ]).filter(({ name }) => wanted(name));
}

const ROAM_PAGES = {
  wide: { width: 2700, columns: 3, card: PET_WIDTH },
  narrow: { width: 480, columns: 1, card: PET_WIDTH / 2 },
};
// A real timestamp is longer than "never updated", so it leaves the chick less room.
const UPDATED = Date.parse("2026-12-19T11:30:00Z");
// In the card's units.
const CLEARANCE = 12;

function wanted(name: string): boolean {
  return name.startsWith(values.only);
}

function save(name: string, image: Buffer): void {
  const path = resolve(out, `${name}.png`);
  writeFileSync(path, image);
  console.log(path);
}

async function openPet(browser: Browser, mood: Mood): Promise<Page> {
  const page = await browser.newPage({
    viewport: { width: 2700, height: 1200 },
    deviceScaleFactor: 1,
  });
  await page.setContent(renderPetPage({ template, state: STATES[mood], font }));
  await page.addStyleTag({ content: GRID });
  return page;
}

async function shootStrip(browser: Browser, { name, mood, action, times }: Strip): Promise<void> {
  const page = await openPet(browser, mood);
  await page.evaluate(
    async ({ times, action, idleAt }) => {
      const pet = document.querySelector("#pet") as HTMLElement;
      const chick = pet.querySelector("svg.chick") as SVGElement;
      const frames = new Map<Element, number>();
      pet.replaceChildren(
        ...times.map((time) => {
          const clone = chick.cloneNode(true) as SVGElement;
          frames.set(clone, time);
          const label = document.createElement("figcaption");
          label.textContent = String(time);
          const figure = document.createElement("figure");
          figure.append(clone, label);
          return figure;
        }),
      );
      if (action) pet.classList.add(`react-${action}`);
      for (const animation of document.getAnimations() as CSSAnimation[]) {
        const target = (animation.effect as KeyframeEffect).target as Element;
        const time = frames.get(target.closest("svg.chick") as Element) as number;
        const own = !action || animation.animationName.endsWith("-once");
        animation.pause();
        // Keyframe percentages are rounded, so a step can fall a fraction of a ms after its time.
        animation.currentTime = (own ? time : idleAt) + 0.5;
      }
      await document.fonts.ready;
    },
    { times, action, idleAt: IDLE_AT },
  );
  save(name, await page.locator("#pet").screenshot());
  await page.close();
}

async function shootRest(browser: Browser): Promise<void> {
  const page = await openPet(browser, MOODS[0]);
  await page.addStyleTag({ content: "*{animation:none !important}" });
  await page.evaluate(
    async (stages) => {
      const pet = document.querySelector("#pet") as HTMLElement;
      pet.style.gridTemplateColumns = `repeat(${stages.length},184px)`;
      pet.replaceChildren(
        ...stages.map((stage) => {
          const holder = document.createElement("template");
          holder.innerHTML = stage;
          const chick = holder.content.querySelector("svg.chick") as SVGElement;
          // Each mood's rules would reach the other five chicks.
          const style = chick.querySelector("style") as Element;
          style.textContent = `@scope{${style.textContent}}`;
          return chick;
        }),
      );
      await document.fonts.ready;
    },
    MOODS.map((mood) => renderStage(STATES[mood])),
  );
  save("rest", await page.locator("#pet").screenshot());
  await page.close();
}

async function shootSide(browser: Browser): Promise<void> {
  const page = await browser.newPage({
    viewport: { width: 2400, height: 1200 },
    deviceScaleFactor: 1,
  });
  const cell = (name: string, content: string) =>
    `<svg class="${name}" viewBox="0 0 ${CHICK_W} ${CHICK_H}" width="${CHICK_W * 3}" overflow="visible">${content}</svg>`;
  const sheets = [THEMES.dark, THEMES.light].map(({ bg, muted }) => {
    const rows = WALKERS.map((mood) => {
      const side = sideChick(mood);
      return `<div class="row" style="--lift:${-LIFT[mood]}px">${[
        cell("front", chick(mood, muted)),
        cell("on-stride", side),
        cell("on-pass", side),
        cell("on-pass", `<g transform="matrix(-1 0 0 1 ${CHICK_W} 0)">${side}</g>`),
      ].join("")}</div>`;
    });
    return `<section style="background:${bg};--muted:${muted}">${rows.join("")}</section>`;
  });
  await page.setContent(`<!doctype html><style>
body{margin:0;width:max-content}
section{padding:24px}
.row{display:flex;gap:24px;padding:24px 0}
.shut,.eye .wide,.gape,.chomp,.big,.rise,.note{opacity:0}
.shadow{fill:var(--muted);opacity:.25}
.on-stride .pass,.on-pass .stride{opacity:0}
.on-pass .gait{transform:translateY(var(--lift))}
</style>${sheets.join("")}`);
  save("side", await page.locator("body").screenshot());
  await page.close();
}

type Sample = { time: number; x: number; walking: boolean };

function roamSamples(mood: Walker, layout: RoamLayout): Sample[] {
  const { frame, cycle } = route(mood);
  const list = walks(mood, layout);
  const samples = list.flatMap(({ from, to, start, end, frames }, i): Sample[] => {
    const step = Math.sign(to - from) * STRIDE;
    const next = list[i + 1]?.start ?? cycle;
    return [
      ...[0, 1, 2, 3, Math.floor(frames / 2), frames - 1].map((k) => ({
        time: start + k * frame,
        x: from + k * step,
        walking: true,
      })),
      { time: end, x: to, walking: false },
      { time: (end + next) / 2, x: to, walking: false },
    ];
  });
  if (mood === "happy" || mood === "content") {
    samples.push({ time: cycle - 650, x: 0, walking: false });
  }
  return samples;
}

async function shootRoam(browser: Browser, { name, mood, layout }: Roam): Promise<void> {
  const { width, columns, card } = ROAM_PAGES[layout];
  const samples = roamSamples(mood, layout);
  const page = await browser.newPage({ viewport: { width, height: 1200 }, deviceScaleFactor: 1 });
  const svg = renderPet({
    state: { ...STATES[mood], updated: UPDATED },
    theme: THEMES.dark,
    font,
  });
  const figures = samples.map(
    ({ time }) => `<figure>${svg}<figcaption>${time}</figcaption></figure>`,
  );
  await page.setContent(`<!doctype html><style>
body{display:grid;grid-template-columns:repeat(${columns},${card}px);gap:16px;width:max-content;margin:0;padding:16px}
figure{margin:0;text-align:center}
figure>svg{display:block;width:${card}px;height:auto}
figcaption{margin-top:4px;font:16px/1 monospace}
</style>${figures.join("")}`);
  // Chromium resizes a too short viewport for the shot, which flips the width query and restarts the roam.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width, height });
  await page.evaluate(
    async (times) => {
      const figures = [...document.querySelectorAll("figure")];
      for (const animation of document.getAnimations()) {
        const target = (animation.effect as KeyframeEffect).target as Element;
        const time = times[figures.indexOf(target.closest("figure") as HTMLElement)];
        animation.pause();
        animation.currentTime = time + 0.5;
      }
      await document.fonts.ready;
    },
    samples.map(({ time }) => time),
  );
  save(name, await page.locator("body").screenshot());
  // Read after the shot, so the checks cover what it shows.
  const seen = await page.evaluate(
    (layout) =>
      [...document.querySelectorAll("figure")].map((figure) => {
        const find = (selector: string) => figure.querySelector(selector) as Element;
        const roam = find(".roam");
        return {
          x: new DOMMatrix(getComputedStyle(roam).transform).e,
          side: getComputedStyle(find(".side")).opacity,
          front: getComputedStyle(find(".front")).opacity,
          gap:
            find(`.${layout} .meta`).getBoundingClientRect().left -
            roam.getBoundingClientRect().right,
        };
      }),
    layout,
  );
  await page.close();
  for (const [i, { time, x, walking }] of samples.entries()) {
    const at = seen[i];
    const fail = (what: string) => {
      throw new Error(`${name} at ${time} ms: ${what}`);
    };
    if (at.x !== x) fail(`the chick is at ${at.x}, not ${x}`);
    if (at.side !== (walking ? "1" : "0") || at.front !== (walking ? "0" : "1")) {
      fail(
        `side opacity ${at.side} and front ${at.front} while ${walking ? "walking" : "resting"}`,
      );
    }
    const gap = at.gap / (card / PET_WIDTH);
    if (gap < CLEARANCE) fail(`the chick is ${gap} units from the timestamp`);
  }
}

async function shootCards(browser: Browser, name: string): Promise<void> {
  const page = await browser.newPage({
    viewport: { width: 2200, height: 1100 },
    deviceScaleFactor: 1,
  });
  const cards = MOODS.flatMap((mood) => {
    const [dark, light] = [THEMES.dark, THEMES.light].map((theme) =>
      renderPet({ state: STATES[mood], theme, font }),
    );
    const src = (svg: string) =>
      `src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}"`;
    // One URL at two sizes shares one image, whose width query then flips and restarts the roam.
    return [
      `<img ${src(dark)}>`,
      `<img ${src(light)}>`,
      `<img ${src(`${dark}<!-- narrow -->`)} width="${PET_WIDTH / 2}">`,
    ];
  });
  await page.setContent(
    `<!doctype html><style>body{display:grid;grid-template-columns:846px 846px 423px;gap:16px;margin:16px}</style>${cards.join("")}`,
  );
  const loaded = Date.now();
  const shootAt = async (ms: number) => {
    await page.waitForTimeout(Math.max(0, loaded + ms - Date.now()));
    return page.screenshot({ fullPage: true });
  };
  const early = await shootAt(600);
  const late = await shootAt(1600);
  if (early.equals(late)) throw new Error(`${name}: the cards do not animate inside <img>`);
  save(name, late);
  save(`${name}-late`, await shootAt(5000));
  await page.close();
}

async function use(type: BrowserType, shoot: (browser: Browser) => Promise<void>): Promise<void> {
  const browser = await type.launch({ headless: true });
  try {
    await shoot(browser);
  } finally {
    await browser.close();
  }
}

mkdirSync(out, { recursive: true });
await use(chromium, async (browser) => {
  for (const strip of STRIPS) if (wanted(strip.name)) await shootStrip(browser, strip);
  if (wanted("rest")) await shootRest(browser);
  if (wanted("side")) await shootSide(browser);
  for (const roam of roams("roam")) await shootRoam(browser, roam);
  if (wanted("cards-chromium")) await shootCards(browser, "cards-chromium");
});
const webkitRoams = roams("roam-webkit");
if (webkitRoams.length > 0 || wanted("cards-webkit")) {
  await use(webkit, async (browser) => {
    for (const roam of webkitRoams) await shootRoam(browser, roam);
    if (wanted("cards-webkit")) await shootCards(browser, "cards-webkit");
  });
}
