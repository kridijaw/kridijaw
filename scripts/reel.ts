import { readFileSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { chromium } from "playwright";
import { parseContent } from "./content.ts";
import { SHOT_HEIGHT, SHOT_WIDTH, THEMES, type Theme } from "./hero.ts";

const root = new URL("../", import.meta.url);
const content = parseContent(JSON.parse(readFileSync(new URL("content.json", root), "utf8")));

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const head = Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(body));
  return Buffer.concat([head, body, tail]);
}

function rgb(hex: string): number[] {
  return [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function png(bits: number[], theme: Theme): string {
  const stride = Math.ceil(SHOT_WIDTH / 8) + 1;
  const rows = Buffer.alloc(stride * SHOT_HEIGHT);
  bits.forEach((bit, i) => {
    const x = i % SHOT_WIDTH;
    if (bit) rows[Math.floor(i / SHOT_WIDTH) * stride + 1 + (x >> 3)] |= 0x80 >> (x & 7);
  });
  const header = Buffer.alloc(13);
  header.writeUInt32BE(SHOT_WIDTH, 0);
  header.writeUInt32BE(SHOT_HEIGHT, 4);
  header.set([1, 3, 0, 0, 0], 8);
  const [dim, lit] = [theme.bg, theme.text].sort((a, b) => luminance(a) - luminance(b));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("PLTE", Buffer.from([...rgb(dim), ...rgb(lit)])),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]).toString("base64");
}

// Runs in the page: crops to fill, stretches the levels, then Atkinson-dithers to one bit.
async function dither({ src, width, height }: { src: string; width: number; height: number }) {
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
  const pixels = context.getImageData(0, 0, width, height).data;
  const light = Float32Array.from(
    { length: width * height },
    (_, i) =>
      (0.2126 * pixels[i * 4] + 0.7152 * pixels[i * 4 + 1] + 0.0722 * pixels[i * 4 + 2]) / 255,
  );
  const sorted = Float32Array.from(light).sort();
  const low = sorted[Math.floor(sorted.length * 0.02)];
  const high = sorted[Math.floor(sorted.length * 0.995)];
  const bits: number[] = [];
  for (let i = 0; i < light.length; i++) {
    light[i] = Math.min(1, Math.max(0, (light[i] - low) / (high - low || 1))) ** 0.6;
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const bit = light[i] > 0.5 ? 1 : 0;
      const share = (light[i] - bit) / 8;
      for (const [dx, dy] of [
        [1, 0],
        [2, 0],
        [-1, 1],
        [0, 1],
        [1, 1],
        [0, 2],
      ]) {
        if (x + dx >= 0 && x + dx < width && y + dy < height) light[i + dy * width + dx] += share;
      }
      bits.push(bit);
    }
  }
  return bits;
}

const browser = await chromium.launch({ headless: true });
const reel: Record<"light" | "dark", Record<string, string>> = { light: {}, dark: {} };
try {
  const page = await browser.newPage();
  for (const { shot } of content.projects) {
    const source = readFileSync(new URL(`reel/${shot}.png`, root)).toString("base64");
    const bits = await page.evaluate(dither, {
      src: `data:image/png;base64,${source}`,
      width: SHOT_WIDTH,
      height: SHOT_HEIGHT,
    });
    reel.light[shot] = png(bits, THEMES.light);
    reel.dark[shot] = png(bits, THEMES.dark);
    console.log(`${shot}: ${Buffer.from(reel.dark[shot], "base64").length} bytes`);
  }
} finally {
  await browser.close();
}
writeFileSync(new URL("reel.json", root), `${JSON.stringify(reel, null, 2)}\n`);
