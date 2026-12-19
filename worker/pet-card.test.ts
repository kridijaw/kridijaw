import { describe, expect, it } from "vitest";
import { THEMES } from "../scripts/hero.ts";
import { renderPet, stamp } from "./pet-card.ts";
import { initialState, type PetState } from "./pet-state.ts";
import { NOW } from "./test-helpers.ts";

function pet(overrides: Partial<PetState> = {}, theme = THEMES.dark) {
  const state = { ...initialState(NOW), ...overrides };
  return renderPet({ state, theme, font: "Zm9udA==", sheet: "c2hlZXQ=" });
}

describe("stamp", () => {
  it("prints the last update in UTC to the minute", () => {
    expect(stamp(Date.parse("2026-12-19T09:05:59Z"))).toBe("updated 2026-12-19 09:05 UTC");
    expect(stamp(null)).toBe("never updated");
  });
});

describe("renderPet", () => {
  it("shows the mood and the last update in both layouts", () => {
    const svg = pet({ mood: 80, updated: Date.parse("2026-12-19T11:30:00Z") });
    expect(svg.match(/>HAPPY</g)).toHaveLength(2);
    expect(svg.match(/>UPDATED 2026-12-19 11:30 UTC</g)).toHaveLength(2);
    expect(svg).toContain(
      '<title id="title">The Slop Machine creature is happy. Updated 2026-12-19 11:30 UTC.</title>',
    );
    expect(svg).toContain("@media (max-width:500px){.wide{display:none}.narrow{display:inline}}");
  });

  it("inlines the sheet and font and animates the pat with steps()", () => {
    const svg = pet({ mood: 80 });
    expect(svg).toContain('href="data:image/webp;base64,c2hlZXQ="');
    expect(svg).toContain("base64,Zm9udA==");
    expect(svg).toContain('class="sprite happy"');
    expect(svg).toContain(".happy{animation:happy 7.2s steps(30) infinite}");
    expect(svg).toContain("@keyframes happy{0%,87.5%{transform:translateX(0)}");
    expect(svg).toContain("@media (prefers-reduced-motion:reduce){.sprite{animation:none}}");
  });

  it("picks a pose for each mood", () => {
    expect(pet()).toContain('class="sprite content"');
    const asleep = pet({ asleepUntil: NOW + 1 });
    expect(asleep).toContain('class="sprite breathe"');
    expect(asleep).toContain('viewBox="1 21 30 23"');
    expect(asleep).toContain('width="120" height="92"');
    expect(asleep).toContain('transform="translate(-96 0)"');
    expect(pet({ hunger: 90 })).toContain('class="sprite"');
    expect(pet({ hunger: 90 })).toContain(">HUNGRY<");
  });

  it("uses the light theme's ink on paper", () => {
    const svg = pet({}, THEMES.light);
    expect(svg).toContain('fill="#e9e1c9"');
    expect(svg).not.toContain("#ffb547");
  });

  it("avoids what breaks SVG in WebKit", () => {
    expect(pet()).not.toMatch(/foreignObject|backdrop-filter|perspective|3d\(/);
  });
});
