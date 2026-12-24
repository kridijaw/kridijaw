import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { THEMES } from "../scripts/hero.ts";
import { PROFILE } from "./handler.ts";
import { renderPetPage, renderStage } from "./pet-page.ts";
import {
  CUT_MS,
  LAND_MS,
  LANDINGS,
  props,
  REACTIONS,
  reactionStyle,
  TICK,
} from "./pet-reactions.ts";
import { ACTIONS, initialState, type Mood, type PetState } from "./pet-state.ts";
import { NOW } from "./test-helpers.ts";

const template = readFileSync(new URL("./pet.html", import.meta.url), "utf8");

function pet(overrides: Partial<PetState> = {}): PetState {
  return { ...initialState(NOW), ...overrides };
}

function page(font = "Zm9udA==") {
  return renderPetPage({ template, state: pet(), font, seed: 1 });
}

describe("renderStage", () => {
  it("shows the stamp, the mood and a gauge per ground", () => {
    const stage = renderStage(pet({ updated: NOW, last: "feed" }), 1);
    expect(stage).toContain('<p class="stamp">FED JUST NOW</p>');
    expect(stage).toContain('<p class="mood">CONTENT</p>');
    expect(stage).toContain('<svg class="gauge dark" viewBox="0 0 27 7">');
    expect(stage).toContain('<svg class="gauge light" viewBox="0 0 27 7">');
    const ids = [...stage.matchAll(/<clipPath id="([^"]+)"/g)].map((match) => match[1]);
    expect(ids).toEqual(["meter-d0", "meter-d1", "meter-d2", "meter-l0", "meter-l1", "meter-l2"]);
    for (const id of ids) expect(stage).toContain(`clip-path="url(#${id})"`);
    expect(stage).not.toContain("@font-face");
    expect(stage).not.toContain("<html");
  });

  it.each<[Mood, Partial<PetState>]>([
    ["happy", { mood: 80 }],
    ["content", {}],
    ["asleep", { asleepUntil: NOW + 1 }],
    ["hungry", { hunger: 90 }],
    ["tired", { energy: 10 }],
    ["grumpy", { mood: 10 }],
  ])("draws the %s chick with its hearts", (mood, overrides) => {
    const stage = renderStage(pet(overrides), 1);
    expect(stage).toContain(`<svg class="chick ${mood}" `);
    expect(stage).toContain(`aria-label="The chick is ${mood}."`);
    expect(stage).toContain(`<p class="mood">${mood.toUpperCase()}</p>`);
    expect(stage.match(/class="rise h\d"/g)).toHaveLength(3);
    expect(stage).toContain(props(mood));
  });
});

describe("renderPetPage", () => {
  it("plays the acts of the seed", () => {
    expect(renderStage(pet(), 1)).toContain(".duck{animation:duck 180000ms step-end infinite}");
    expect(renderStage(pet(), 1)).not.toBe(renderStage(pet(), 2));
  });

  it("keeps the chick at home on the page", () => {
    for (const html of [renderStage(pet(), 1), page()])
      for (const part of ['class="roam"', 'class="side"', "animation:roam"])
        expect(html).not.toContain(part);
    for (const part of ['class="turn"', 'class="stand"', "<use"])
      expect(renderStage(pet(), 1)).not.toContain(part);
  });

  it("leaves the act of the last action to the card", () => {
    const after = renderStage(pet({ updated: NOW, last: "coffee" }), 1);
    expect(after).not.toContain("handsMug");
  });

  it("offers every action", () => {
    const html = page();
    for (const action of ACTIONS) expect(html).toContain(`data-action="${action}"`);
    expect(html.match(/<button [^>]*data-action=/g)).toHaveLength(ACTIONS.length);
  });

  it("times each button and carries the reactions once", () => {
    const html = page();
    for (const action of ACTIONS)
      expect(html).toContain(`data-ms="${REACTIONS[action].ms}">${action}</button>`);
    expect(html.split(reactionStyle())).toHaveLength(2);
  });

  it("hands the reactions to the script as JSON", () => {
    const json = page().match(/<script type="application\/json" id="cues">(.*?)<\/script>/s)?.[1];
    const cues = JSON.parse(json ?? "");
    expect(Object.keys(cues.actions).sort()).toEqual([...ACTIONS].sort());
    expect(cues).toEqual({ actions: REACTIONS, landings: LANDINGS, tick: TICK });
  });

  it("times the cut and the landing like their styles", () => {
    expect(template).toContain(`const CUT_MS = ${CUT_MS};`);
    expect(template).toContain(`const LAND_MS = ${LAND_MS};`);
  });

  it("has one mute button", () => {
    expect(page().match(/<button [^>]*id="mute"/g)).toHaveLength(1);
  });

  it("links to the profile and carries both themes", () => {
    const html = page();
    expect(html).toContain(`href="${PROFILE}"`);
    const [dark, light] = html.split("@media (prefers-color-scheme: light){");
    for (const [css, theme] of [
      [dark, THEMES.dark],
      [light, THEMES.light],
    ] as const)
      for (const [name, color] of Object.entries(theme))
        expect(css).toContain(`--${name}:${color}`);
  });

  it("fills every placeholder and inserts the text as it is", () => {
    const html = page("$&$'");
    expect(html).toContain("base64,$&$')");
    for (const placeholder of ["/*style*/", "<!--stage-->", "<!--actions-->", "<!--cues-->"])
      expect(html).not.toContain(placeholder);
  });

  it("throws on a template without placeholders", () => {
    expect(() =>
      renderPetPage({ template: "<html></html>", state: pet(), font: "", seed: 1 }),
    ).toThrow("/*style*/");
  });
});
