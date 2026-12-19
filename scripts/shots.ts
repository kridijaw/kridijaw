import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { chromium, webkit } from "playwright";

const { values } = parseArgs({ options: { out: { type: "string", default: ".shots" } } });
const out = resolve(values.out);
const preview = new URL("../preview.html", import.meta.url).href;
const browsers = { chromium, webkit };
const widths = [846, 390];
const schemes = ["light", "dark"] as const;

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
        await page.goto(preview);
        await page.locator("img").evaluate((img: HTMLImageElement) => img.decode());
        // Lets the font inside the SVG load and the first slide finish fading in.
        await page.waitForTimeout(1200);
        const path = resolve(out, `${name}-${width}-${colorScheme}.png`);
        await page.screenshot({ path, fullPage: true });
        console.log(path);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
