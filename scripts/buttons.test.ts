import { describe, expect, it } from "vitest";
import { ACTIONS } from "../worker/pet-state.ts";
import { buttonBox, buttonPercent, renderButton } from "./buttons.ts";
import { THEMES, WIDTH } from "./hero.ts";

describe("pet buttons", () => {
  it("fill the card width exactly between them", () => {
    const total = ACTIONS.reduce((sum, _, i) => sum + buttonBox(i).width, 0);
    expect(total).toBe(WIDTH);
    const percent = ACTIONS.reduce((sum, _, i) => sum + Number.parseFloat(buttonPercent(i)), 0);
    expect(percent).toBeCloseTo(100, 2);
  });

  it("draw faces of equal width, flush with the row's outer edges", () => {
    const first = renderButton("feed", 0, THEMES.light, "Zm9udA==");
    const last = renderButton("sleep", ACTIONS.length - 1, THEMES.light, "Zm9udA==");
    expect(first).toContain('<rect x="1" y="5" width="200.5"');
    expect(last).toContain('<rect x="7" y="5" width="200.5"');
    expect(last).toContain(`viewBox="0 0 ${buttonBox(ACTIONS.length - 1).width} 52"`);
  });

  it("label the button with its action and switch to the narrow face with the cards", () => {
    const svg = renderButton("coffee", 2, THEMES.dark, "Zm9udA==");
    expect(svg).toContain('<title id="title">coffee</title>');
    expect(svg).toContain("@media (max-width:127px)");
    expect(svg).toContain(`fill="${THEMES.dark.bg}" stroke="${THEMES.dark.line}"`);
    expect(svg.match(new RegExp(`fill="${THEMES.dark.accent}"`, "g"))).toHaveLength(2);
  });
});
