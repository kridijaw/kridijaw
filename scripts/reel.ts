import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { parseContent } from "./content.ts";
import { SHOT_HEIGHT, SHOT_WIDTH } from "./hero.ts";

const root = new URL("../", import.meta.url);
const content = parseContent(JSON.parse(readFileSync(new URL("content.json", root), "utf8")));
const QUALITY = 0.8;

type Job = { src: string; width: number; height: number; quality: number };

// Runs in the page: crops to fill and encodes as WebP.
async function shrink({ src, width, height, quality }: Job) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no 2d context");
  context.imageSmoothingQuality = "high";
  const scale = Math.max(width / image.width, height / image.height);
  context.drawImage(
    image,
    (width - image.width * scale) / 2,
    (height - image.height * scale) / 2,
    image.width * scale,
    image.height * scale,
  );
  const [head, data] = canvas.toDataURL("image/webp", quality).split(",");
  if (head !== "data:image/webp;base64") throw new Error(`no WebP encoder: ${head}`);
  return data;
}

const browser = await chromium.launch({ headless: true });
const reel: Record<string, string> = {};
try {
  const page = await browser.newPage();
  for (const { shot } of content.projects) {
    const source = readFileSync(new URL(`reel/${shot}.png`, root)).toString("base64");
    reel[shot] = await page.evaluate(shrink, {
      src: `data:image/png;base64,${source}`,
      width: SHOT_WIDTH * 2,
      height: SHOT_HEIGHT * 2,
      quality: QUALITY,
    });
    console.log(`${shot}: ${Buffer.from(reel[shot], "base64").length} bytes`);
  }
} finally {
  await browser.close();
}
writeFileSync(new URL("reel.json", root), `${JSON.stringify(reel, null, 2)}\n`);
