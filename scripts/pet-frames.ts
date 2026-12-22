import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { type Browser, type BrowserType, chromium, type Page, webkit } from "playwright";
import { renderPet } from "../worker/pet-card.ts";
import { renderPetPage, renderStage } from "../worker/pet-page.ts";
import { REACTIONS } from "../worker/pet-reactions.ts";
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
  await page.setContent(renderPetPage({ template, state: STATES[mood], primed: "feed", font }));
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

async function shootCards(browser: Browser, name: string): Promise<void> {
  const page = await browser.newPage({
    viewport: { width: 1740, height: 1100 },
    deviceScaleFactor: 1,
  });
  const cards = MOODS.flatMap((mood) =>
    [THEMES.dark, THEMES.light].map((theme) => {
      const svg = renderPet({ state: STATES[mood], theme, font });
      return `<img src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}">`;
    }),
  );
  await page.setContent(
    `<!doctype html><style>body{display:grid;grid-template-columns:repeat(2,846px);gap:16px;margin:16px}</style>${cards.join("")}`,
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
  if (wanted("cards-chromium")) await shootCards(browser, "cards-chromium");
});
if (wanted("cards-webkit")) await use(webkit, (browser) => shootCards(browser, "cards-webkit"));
