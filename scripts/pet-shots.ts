import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { type Browser, chromium, type Page, webkit } from "playwright";
import { LANDINGS, REACTIONS, TICK } from "../worker/pet-reactions.ts";
import { ACTIONS, type Action, type Mood } from "../worker/pet-state.ts";
import { sources } from "../worker/pet-voice.ts";

declare global {
  interface Window {
    voices: number;
  }
}

const { values } = parseArgs({
  options: {
    out: { type: "string", default: ".shots" },
    url: { type: "string", default: "http://localhost:8787" },
  },
});
const out = resolve(values.out);
const browsers = { chromium, webkit };
const widths = [1280, 390];
const schemes = ["light", "dark"] as const;

type Run = { name: string; width: number; colorScheme: "light" | "dark"; action: Action };

// Playwright mutes Chromium only, so nothing may reach the speakers.
function countSilently(): void {
  window.voices = 0;
  const sources = AudioContext.prototype as unknown as Record<string, () => AudioNode>;
  for (const method of ["createOscillator", "createBufferSource"])
    sources[method] = new Proxy(sources[method], {
      apply(create, context, args) {
        window.voices++;
        return Reflect.apply(create, context, args);
      },
    });
  AudioNode.prototype.connect = new Proxy(AudioNode.prototype.connect, {
    apply(connect, node, args) {
      const [target] = args;
      return target instanceof AudioDestinationNode ? target : Reflect.apply(connect, node, args);
    },
  });
}

async function open(browser: Browser, { width, colorScheme }: Omit<Run, "action">) {
  const page = await browser.newPage({
    viewport: { width, height: 740 },
    deviceScaleFactor: 2,
    colorScheme,
  });
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(countSilently);
  await page.goto(new URL("/pet", values.url).href);
  await page.evaluate(() => document.fonts.ready);
  return { page, errors };
}

async function tap(page: Page, action: Action, during?: () => Promise<unknown>): Promise<void> {
  const answer = page.waitForResponse((response) => response.request().method() === "POST");
  await page.locator(`[data-action="${action}"]`).click();
  await during?.();
  const status = (await answer).status();
  await page.waitForFunction(() => !document.querySelector("[data-action]:disabled"));
  if (status === 429) throw new Error("rate limited, rerun in a minute");
  if (status !== 200) throw new Error(`${page.url()}: POST answered ${status}`);
}

async function look(page: Page): Promise<{ mood: Mood; levels: number[]; voices: number }> {
  return page.evaluate(() => ({
    mood: document.querySelector(".mood")?.textContent?.toLowerCase() as Mood,
    levels: [...document.querySelectorAll("#stage clipPath rect")].map((rect) =>
      Number(rect.getAttribute("y")),
    ),
    voices: window.voices,
  }));
}

async function shoot(browser: Browser, run: Run): Promise<void> {
  const { name, width, colorScheme, action } = run;
  const { page, errors } = await open(browser, run);
  const path = resolve(out, `pet-${name}-${width}-${colorScheme}.png`);
  await page.screenshot({ path, fullPage: true });
  console.log(path);

  await page.locator(".stamp").evaluate((stamp) => stamp.setAttribute("data-before", ""));
  const before = await look(page);
  await tap(page, action, async () => {
    await page.waitForTimeout(REACTIONS[action].ms / 2);
    await page.screenshot({ path: path.replace(/\.png$/, "-react.png"), fullPage: true });
  });

  if (await page.locator("[data-before]").count()) throw new Error(`${path}: stage not replaced`);
  const stamp = await page.locator(".stamp").innerText();
  if (!stamp.startsWith("UPDATED")) throw new Error(`${path}: stamp reads ${stamp}`);
  // The meters tick on for up to seven rows of 70 ms.
  await page.waitForTimeout(700);
  const after = await look(page);
  const { tones, asleep } = REACTIONS[action];
  const cue = (before.mood === "asleep" && asleep) || tones;
  const landing = after.mood === before.mood ? [] : LANDINGS[after.mood];
  const ticks = Math.max(...after.levels.map((level, i) => Math.abs(level - before.levels[i])));
  const steps = Array.from({ length: ticks }, () => TICK).flat();
  const expected = [...cue, ...landing, ...steps].reduce((sum, tone) => sum + sources(tone), 0);
  if (after.voices !== expected)
    throw new Error(`${path}: ${after.voices} voices instead of ${expected}`);
  console.log(`${action}: ${before.mood} to ${after.mood}, ${ticks} ticks, ${expected} voices`);
  if (errors.length) throw new Error(`${path}: ${errors.join("; ")}`);
  await page.close();
}

async function checkMuted(browser: Browser, name: string): Promise<void> {
  const { page, errors } = await open(browser, {
    name,
    width: 390,
    colorScheme: "dark",
  });
  await page.locator("#mute").click();
  await page.reload();
  const label = await page.locator("#mute").innerText();
  if (label !== "sound off") throw new Error(`${name}: mute reads ${label} after a reload`);
  await tap(page, "feed");
  const played = await page.evaluate(() => window.voices);
  if (played !== 0) throw new Error(`${name}: ${played} voices while muted`);
  if (errors.length) throw new Error(`${name} muted: ${errors.join("; ")}`);
  await page.close();
}

mkdirSync(out, { recursive: true });
let run = 0;
for (const [name, type] of Object.entries(browsers)) {
  const browser = await type.launch({ headless: true });
  try {
    for (const width of widths) {
      for (const colorScheme of schemes) {
        const action = ACTIONS[run++ % ACTIONS.length];
        await shoot(browser, { name, width, colorScheme, action });
      }
    }
    await checkMuted(browser, name);
  } finally {
    await browser.close();
  }
}
