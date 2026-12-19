import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { chromium, webkit } from "playwright";

const { values } = parseArgs({
  options: { out: { type: "string", default: ".shots" }, url: { type: "string" } },
});
const out = resolve(values.out);
const live = values.url;
const target = live ?? new URL("../preview.html", import.meta.url).href;
const browsers = { chromium, webkit };
// On the live page the README column is narrower than the viewport, so desktop needs more room.
const widths = live ? [1280, 390] : [846, 390];
const schemes = ["light", "dark"] as const;
// GitHub's sticky bars and progress line would cover the README on a phone-width element shot.
const GITHUB_CHROME =
  "header, .AppHeader, .js-user-profile-sticky-bar, .turbo-progress-bar { visibility: hidden !important; }";

mkdirSync(out, { recursive: true });
for (const [name, type] of Object.entries(browsers)) {
  const browser = await type.launch({ headless: true });
  try {
    for (const width of widths) {
      for (const colorScheme of schemes) {
        const page = await browser.newPage({
          viewport: { width, height: 600 },
          deviceScaleFactor: 2,
          colorScheme,
        });
        await page.goto(target);
        const hero = page.locator(live ? "article.markdown-body picture img" : "img").first();
        await hero.scrollIntoViewIfNeeded();
        await hero.evaluate((img: HTMLImageElement) => img.decode());
        // Lets the font inside the SVG load and the first slide finish fading in.
        await page.waitForTimeout(1200);
        const path = resolve(out, `${name}-${live ? "live-" : ""}${width}-${colorScheme}.png`);
        if (live)
          await page.locator("article.markdown-body").screenshot({ path, style: GITHUB_CHROME });
        else await page.screenshot({ path, fullPage: true });
        console.log(path);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
