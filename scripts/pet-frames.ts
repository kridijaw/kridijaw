import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { type Browser, type BrowserType, chromium, type Page, webkit } from "playwright";
import { chick } from "../worker/chick.ts";
import type { Cue } from "../worker/chick-poses.ts";
import { isWalker, LIFT, sideChick, VIEWS, WALKERS, type Walker } from "../worker/chick-side.ts";
import { ACTS, AFTER, actsOf, lasts, type Turn } from "../worker/pet-acts.ts";
import { PET_WIDTH, poseStyle, renderPet } from "../worker/pet-card.ts";
import { renderPetPage, renderStage } from "../worker/pet-page.ts";
import { REACTIONS } from "../worker/pet-reactions.ts";
import { type RoamLayout, STRIDE, type Stage, stages, type View } from "../worker/pet-roam.ts";
import { FAR, isMove, type Script, script as scriptOf, stay } from "../worker/pet-script.ts";
import {
  ACTIONS,
  type Action,
  initialState,
  type Mood,
  type PetState,
} from "../worker/pet-state.ts";
import { CHICK_H, CHICK_W } from "../worker/pixels.ts";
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
const SEED = 1;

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
    times: range(-100, 1300, 100).map((ms) => stay(mood, SEED).pats[0] + ms),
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
// The longest line beside the chick, "had coffee 59 minutes ago", leaves it the least room.
const LAST: Action = "coffee";
const LAST_MS = 59 * 60_000;
// In the card's units.
const CLEARANCE = 12;
const HIGHEST: Record<Walker, number> = { happy: FAR, content: FAR, hungry: FAR, tired: 12 };

function script(mood: Walker, seed: number): Script {
  return scriptOf(mood, seed, LAST);
}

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
  await page.setContent(renderPetPage({ template, state: STATES[mood], font, seed: SEED }));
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

// Every pose of every act of a mood, one row per act.
async function shootActs(browser: Browser, mood: Mood): Promise<void> {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 1200 },
    deviceScaleFactor: 2,
  });
  const acts: Turn[] = [];
  const times: number[] = [];
  let now = 1000;
  const all = [...actsOf(mood), ...(mood === "asleep" ? [] : Object.values(AFTER))];
  const rows = all.map((act) => {
    acts.push({ act, start: now });
    const poses = new Map<string, number>();
    let at = now;
    for (const [ms, cue] of ACTS[act] as [number, Cue][]) {
      const pose = JSON.stringify(cue);
      if (!poses.has(pose)) poses.set(pose, at + ms / 2);
      at += ms;
    }
    times.push(...poses.values());
    now = at + 1000;
    const { muted } = THEMES.dark;
    const cell = `<svg class="cell" viewBox="0 0 ${CHICK_W} ${CHICK_H}" width="${CHICK_W}" overflow="visible">${chick(mood, muted, all)}</svg>`;
    return `<h2>${act}, ${lasts(act)} ms</h2><div class="row">${cell.repeat(poses.size)}</div>`;
  });
  const { bg, text, muted } = THEMES.dark;
  await page.setContent(`<!doctype html><style>
body{width:max-content;margin:0;padding:16px;background:${bg};color:${text};font:14px/1 monospace}
h2{margin:8px 0 40px;font-size:14px}
.row{display:flex;gap:24px}
.shadow{fill:${muted};opacity:.25}
${poseStyle(mood, { cycle: now, acts, pats: [] })}
</style>${rows.join("")}`);
  await page.evaluate(
    ({ times, cycle, idleAt }) => {
      const cells = [...document.querySelectorAll(".cell")];
      for (const animation of document.getAnimations()) {
        const effect = animation.effect as KeyframeEffect;
        const cell = cells.indexOf((effect.target as Element).closest(".cell") as Element);
        animation.pause();
        animation.currentTime = effect.getTiming().duration === cycle ? times[cell] : idleAt;
      }
    },
    { times, cycle: now, idleAt: IDLE_AT },
  );
  save(`acts-${mood}`, await page.locator("body").screenshot());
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
    MOODS.map((mood) => renderStage(STATES[mood], SEED)),
  );
  save("rest", await page.locator("#pet").screenshot());
  await page.close();
}

async function shootSide(browser: Browser): Promise<void> {
  const page = await browser.newPage({
    viewport: { width: 3600, height: 1200 },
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
        cell("on-stand", side),
        ...["stride", "pass"].flatMap((step) =>
          ["heel", "level"].map((pose) => cell(`waddles on-${step}-waddle on-${pose}`, side)),
        ),
        ...(VIEWS[mood].includes("bow") ? [cell("on-bow", side)] : []),
        ...(VIEWS[mood].includes("skip") ? [cell("on-air", side)] : []),
        ...(VIEWS[mood].includes("back") ? [cell("on-back", side)] : []),
      ].join("")}</div>`;
    });
    return `<section style="background:${bg};--muted:${muted}">${rows.join("")}</section>`;
  });
  await page.setContent(`<!doctype html><style>
body{margin:0;width:max-content}
section{padding:24px}
.row{display:flex;gap:24px;padding:24px 0}
.shut,.eye .wide,.gape,.chomp,.big,.rise,.note,.alt{opacity:0}
.shadow{fill:var(--muted);opacity:.25}
.walk,.dash,.skip,.waddle,.stand,.bow,.back{opacity:0}
.on-stride .walk,.on-pass .walk,.on-stand .stand,.on-bow .bow,.on-air .skip,.on-back .back,.waddles .waddle{opacity:1}
.on-stride .pass,.on-pass .stride,.on-stride-waddle .pass,.on-pass-waddle .stride,.on-heel .level,.on-level .heel{opacity:0}
.on-pass .gait{transform:translateY(var(--lift))}
.on-air .bounce{transform:translateY(-12px)}
</style>${sheets.join("")}`);
  save("side", await page.locator("body").screenshot());
  await page.close();
}

function firstSeed(mood: Walker, fits: (acts: Script) => boolean): number {
  let seed = 1;
  while (!fits(script(mood, seed))) seed++;
  return seed;
}

function startOf({ beats }: Script): number {
  const [first] = beats;
  return isMove(first) ? first.from : first.at;
}

function kindsOf({ beats }: Script): string[] {
  return beats.map(({ kind }) => kind);
}

function showcase(mood: Walker): number {
  const acts = new Set(range(0, 50, 1).flatMap((seed) => kindsOf(script(mood, seed))));
  const hasPat = mood === "happy" || mood === "content";
  // A seed gives moods of the same reach the same start, so each mood passes over the starts before it.
  const taken = WALKERS.slice(0, WALKERS.indexOf(mood)).map((other) =>
    startOf(script(other, showcase(other))),
  );
  return firstSeed(mood, (one) => {
    const kinds = kindsOf(one);
    const [pat] = one.pats;
    const patAway = one.beats.some(
      (beat) => !isMove(beat) && beat.at > 0 && beat.start < pat && pat < beat.end,
    );
    return (
      [...acts].every((act) => kinds.includes(act)) &&
      (!hasPat || patAway) &&
      !taken.includes(startOf(one))
    );
  });
}

const STRIP_STAGES = 8;

type Sample = Pick<Stage, "view" | "faces"> & { time: number; x: number };

function stageSamples({ start, end, view, from, to, faces }: Stage): Sample[] {
  const frames = Math.abs(to - from) / STRIDE;
  if (frames === 0) return [{ time: (start + end) / 2, x: to, view, faces }];
  const picks = new Set([0, 1, 2, 3, Math.floor(frames / 2), frames - 1]);
  return [...picks]
    .filter((k) => k < frames)
    .sort((a, b) => a - b)
    .map((k) => ({
      time: start + (k * (end - start)) / frames,
      x: from + k * faces * STRIDE,
      view,
      faces,
    }));
}

function patSamples(list: Stage[], pats: number[], after: number[]): Sample[] {
  return pats.flatMap((pat) =>
    after.map((ms): Sample => {
      const time = pat + ms;
      const { to, faces } = list.find(({ end }) => time < end) as Stage;
      return { time, x: to, view: "front", faces };
    }),
  );
}

function stripSamples(acts: Script, layout: RoamLayout): Sample[] {
  const list = stages(acts, layout);
  // A narrow pause starts before its beat does, so a stage belongs to the beat it ends in.
  const beatOf = (stage: Stage) => acts.beats.findIndex(({ end }) => stage.end <= end);
  const firsts = new Set(
    acts.beats.map(({ kind }) => acts.beats.findIndex((beat) => beat.kind === kind)),
  );
  return [
    ...list
      .filter((stage, i) => i < STRIP_STAGES || firsts.has(beatOf(stage)))
      .flatMap(stageSamples),
    ...patSamples(list, acts.pats.slice(0, 1), [250, 650, 1000]),
  ];
}

type Seen = { x: number; faces: number; shown: View[]; solid: View[]; gap: number };

// Runs in the page. With `times` it takes the one card there through them, without it reads every card as it is.
function readCards({
  layout,
  views,
  times,
}: {
  layout: RoamLayout;
  views: View[];
  times?: number[];
}): Seen[] {
  const figures = [...document.querySelectorAll("figure")];
  const read = (figure: Element): Seen => {
    const find = (selector: string) => figure.querySelector(selector) as Element;
    const roam = find(".roam");
    return {
      x: new DOMMatrix(getComputedStyle(roam).transform).e,
      faces: new DOMMatrix(getComputedStyle(find(".turn")).transform).a,
      shown: views.filter((view) => getComputedStyle(find(`.${view}`)).opacity !== "0"),
      solid: views.filter((view) => getComputedStyle(find(`.${view}`)).opacity === "1"),
      gap:
        find(`.${layout} .meta`).getBoundingClientRect().left - roam.getBoundingClientRect().right,
    };
  };
  if (!times) return figures.map(read);
  const animations = document.getAnimations();
  for (const animation of animations) animation.pause();
  return times.map((time) => {
    for (const animation of animations) animation.currentTime = time + 0.5;
    return read(figures[0]);
  });
}

// Returns the smallest gap to the timestamp, in the card's units.
function checkSamples(name: string, layout: RoamLayout, samples: Sample[], seen: Seen[]): number {
  const gaps = samples.map(({ time, x, view, faces }, i) => {
    const at = seen[i];
    const fail = (what: string) => {
      throw new Error(`${name} at ${time} ms: ${what}`);
    };
    if (at.x !== x) fail(`the chick is at ${at.x}, not ${x}`);
    if (at.shown.join() !== view || at.solid.join() !== view) {
      fail(`it shows ${at.shown.join(" and ") || "nothing"}, not ${view} alone`);
    }
    if (view !== "front" && at.faces !== faces) fail(`it faces ${at.faces}, not ${faces}`);
    const gap = at.gap / (ROAM_PAGES[layout].card / PET_WIDTH);
    if (gap < CLEARANCE) fail(`the chick is ${gap} units from the timestamp`);
    return gap;
  });
  return Math.min(...gaps);
}

async function openCards(
  browser: Browser,
  mood: Walker,
  layout: RoamLayout,
  seed: number,
  captions: string[],
): Promise<Page> {
  const { width, columns, card } = ROAM_PAGES[layout];
  const page = await browser.newPage({ viewport: { width, height: 1200 }, deviceScaleFactor: 1 });
  const svg = renderPet({
    state: { ...STATES[mood], updated: STATES[mood].at - LAST_MS, last: LAST },
    theme: THEMES.dark,
    font,
    seed,
  });
  const figures = captions.map(
    (caption) => `<figure>${svg}<figcaption>${caption}</figcaption></figure>`,
  );
  await page.setContent(`<!doctype html><style>
body{display:grid;grid-template-columns:repeat(${columns},${card}px);gap:16px;width:max-content;margin:0;padding:16px}
figure{margin:0;text-align:center}
figure>svg{display:block;width:${card}px;height:auto}
figcaption{margin-top:4px;font:16px/1 monospace}
</style>${figures.join("")}`);
  return page;
}

async function shootRoam(browser: Browser, { name, mood, layout }: Roam): Promise<void> {
  const { width } = ROAM_PAGES[layout];
  const seed = showcase(mood);
  const samples = stripSamples(script(mood, seed), layout);
  const captions = samples.map(({ time, view }) => `${time} ${view}`);
  const page = await openCards(browser, mood, layout, seed, captions);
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
  const seen = await page.evaluate(readCards, {
    layout,
    views: ["front", ...VIEWS[mood]] as View[],
  });
  await page.close();
  checkSamples(name, layout, samples, seen);
}

async function checkRoam(
  browser: Browser,
  name: string,
  mood: Walker,
  layout: RoamLayout,
  seed: number,
): Promise<number> {
  const acts = script(mood, seed);
  const list = stages(acts, layout);
  const samples = [...list.flatMap(stageSamples), ...patSamples(list, acts.pats, [650])];
  const page = await openCards(browser, mood, layout, seed, [""]);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const seen = await page.evaluate(readCards, {
    layout,
    views: ["front", ...VIEWS[mood]] as View[],
    times: samples.map(({ time }) => time),
  });
  await page.close();
  return checkSamples(`${name} with seed ${seed}`, layout, samples, seen);
}

async function shootRoams(browser: Browser, prefix: string): Promise<void> {
  const closest: Partial<Record<RoamLayout, number>> = {};
  for (const roam of roams(prefix)) {
    await shootRoam(browser, roam);
    const { name, mood, layout } = roam;
    const farthest = firstSeed(mood, ({ beats }) =>
      beats.some((beat) => (isMove(beat) ? beat.to : beat.at) === HIGHEST[mood]),
    );
    for (const seed of new Set([1, 2, 3, 4, 5, farthest])) {
      const gap = await checkRoam(browser, name, mood, layout, seed);
      closest[layout] = Math.min(closest[layout] ?? gap, gap);
    }
  }
  for (const [layout, gap] of Object.entries(closest)) {
    console.log(`${prefix} ${layout}: ${gap} units to the timestamp at the closest`);
  }
}

async function shootCards(browser: Browser, name: string): Promise<void> {
  const page = await browser.newPage({
    viewport: { width: 2200, height: 1100 },
    deviceScaleFactor: 1,
  });
  const cards = MOODS.flatMap((mood) => {
    const seed = isWalker(mood) ? showcase(mood) : 1;
    const [dark, light] = [THEMES.dark, THEMES.light].map((theme) =>
      renderPet({ state: STATES[mood], theme, font, seed }),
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
  for (const mood of MOODS) if (wanted(`acts-${mood}`)) await shootActs(browser, mood);
  if (wanted("rest")) await shootRest(browser);
  if (wanted("side")) await shootSide(browser);
  await shootRoams(browser, "roam");
  if (wanted("cards-chromium")) await shootCards(browser, "cards-chromium");
});
if (roams("roam-webkit").length > 0 || wanted("cards-webkit")) {
  await use(webkit, async (browser) => {
    await shootRoams(browser, "roam-webkit");
    if (wanted("cards-webkit")) await shootCards(browser, "cards-webkit");
  });
}
