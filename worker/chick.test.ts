import { describe, expect, it } from "vitest";
import { chick, MOUTH } from "./chick.ts";
import type { Mood } from "./pet-state.ts";

describe("MOUTH", () => {
  it.each(Object.keys(MOUTH) as Mood[])("is the row where the %s beak starts", (mood) => {
    const svg = chick(mood, "#000");
    const sink = Number(svg.match(/<g transform="translate\(0 (\d+)\)">/)?.[1] ?? 0);
    const rest = svg.match(/<g class="rest">(.*?)<\/g>/)?.[1] ?? "";
    const rows = [...rest.matchAll(/M\d+ (\d+)h/g)].map((match) => Number(match[1]));
    expect(Math.min(...rows) + sink).toBe(MOUTH[mood] * 4);
  });
});
