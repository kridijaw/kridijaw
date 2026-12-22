import { describe, expect, it } from "vitest";
import { THEMES } from "../scripts/hero.ts";
import { patOnce, renderPet, stamp } from "./pet-card.ts";
import { initialState, type PetState } from "./pet-state.ts";
import { NOW } from "./test-helpers.ts";

function pet(overrides: Partial<PetState> = {}, theme = THEMES.dark) {
  const state = { ...initialState(NOW), ...overrides };
  return renderPet({ state, theme, font: "Zm9udA==" });
}

describe("stamp", () => {
  it("prints the last update in UTC to the minute", () => {
    expect(stamp(Date.parse("2026-12-19T09:05:59Z"))).toBe("updated 2026-12-19 09:05 UTC");
    expect(stamp(null)).toBe("never updated");
  });
});

describe("patOnce", () => {
  it("plays each motion of the pat once, under the scope", () => {
    const looped = pet({ mood: 80 }).match(/\{animation:\w+ 60000ms /g);
    const css = patOnce("#x");
    expect(css.match(/^#x \.[^{]+\{animation:\w+-once \d+ms [^}]+ \d+ms both\}$/gm)).toHaveLength(
      looped?.length ?? 0,
    );
    expect(css.match(/@keyframes \w+-once\{0%\{/g)).toHaveLength(looped?.length ?? 0);
    expect(css).toContain("#x .rise.h2{animation:rise2-once 1000ms ease 300ms both}");
    expect(css).not.toContain("infinite");
  });
});

describe("renderPet", () => {
  it("shows the mood and the last update in both layouts", () => {
    const svg = pet({ mood: 80, updated: Date.parse("2026-12-19T11:30:00Z") });
    expect(svg.match(/>HAPPY</g)).toHaveLength(2);
    expect(svg.match(/>UPDATED 2026-12-19 11:30 UTC</g)).toHaveLength(2);
    expect(svg).not.toContain(THEMES.dark.accent);
    expect(svg).toContain(
      '<title id="title">The chick is happy. Updated 2026-12-19 11:30 UTC.</title>',
    );
    expect(svg).toContain(
      "@media (max-width:500px){.wide{display:none}.narrow{display:inline}.meters{",
    );
  });

  it("fills an icon per stat from the bottom, a row at a time", () => {
    const levels = (svg: string) =>
      [...svg.matchAll(/<clipPath id="meter\d"><rect y="([\d.]+)"/g)].map((match) => match[1]);
    expect(levels(pet())).toEqual(["2", "2", "3"]);
    expect(levels(pet({ hunger: 100, energy: 100, mood: 0 }))).toEqual(["7", "0", "7"]);
  });

  it("hangs the meters under the mood in its pixels", () => {
    const svg = pet();
    expect(svg).toContain(".meters{transform:translate(730px,105px) scale(3)}");
    expect(svg).toContain(
      ".narrow{display:inline}.meters{transform:translate(700px,122px) scale(4)}}",
    );
    expect(pet({}, THEMES.light)).toContain(
      ".slot,.shadow{fill:#4f4a3f;opacity:0.25}\n.slot{opacity:0.4}",
    );
  });

  it("deepens the meter inks on the light theme", () => {
    expect(pet()).toContain('<path fill="#e5819b" d="M1 0h2v1h-2zM4 0h2v1h-2z');
    expect(pet({}, THEMES.light)).toContain('<path fill="#d6577a" d="M1 0h2v1h-2zM4 0h2v1h-2z');
  });

  it("draws the chick in pixels and plays the pat at the end of each loop", () => {
    const svg = pet({ mood: 80 });
    expect(svg).toContain("base64,Zm9udA==");
    expect(svg).not.toMatch(/<(image|ellipse|circle)/);
    for (const [, d] of svg.matchAll(/ d="([^"]+)"/g))
      expect(d).toMatch(/^(M\d+ \d+h\d+v\d+h-\d+z)+$/);
    expect(svg).toContain('viewBox="0 0 184 136" overflow="visible"');
    expect(svg).toContain(".hop{animation:hop 60000ms ease infinite}");
    expect(svg).toContain("@keyframes hop{0%,97.833%{");
    expect(svg.match(/class="rise h\d"/g)).toHaveLength(3);
    expect(svg).toContain(".wing.l{animation:flapl 60000ms ease-in-out infinite}");
    expect(pet()).toContain(".eye{animation:squint 60000ms ease-in-out infinite}");
  });

  it("blinks about every 6.4s while waiting for the pat and breathes throughout", () => {
    const svg = pet({ mood: 80 });
    expect(svg).toContain(
      "@keyframes squint{0%,5.435%{transform:scaleY(1)}5.755%{transform:scaleY(.1)}6.289%{transform:scaleY(1)}16.306%{",
    );
    expect(svg.match(/\{transform:scaleY\(\.1\)\}/g)).toHaveLength(9);
    expect(pet({ mood: 10 })).toContain(
      ".breath{animation:breath 3400ms ease-in-out infinite alternate}",
    );
    expect(pet({ asleepUntil: NOW + 1 })).not.toContain(".breath{animation");
  });

  it("bobs to the beat with notes leaving the earcup when happy or content", () => {
    for (const svg of [pet(), pet({ mood: 80 })]) {
      expect(svg).toContain(".breath{animation:beat 1000ms ease-in-out infinite}");
      expect(svg).toContain(".lean{animation:sway 1000ms ease-in-out -500ms infinite alternate}");
      expect(svg).toContain(
        ".note{animation:note 4000ms linear infinite}\n.n1{animation-delay:-2000ms}",
      );
      expect(svg.match(/class="note n\d"/g)).toHaveLength(2);
    }
    expect(pet()).toContain(".n0{opacity:1;transform:");
    expect(pet({ mood: 80 })).not.toContain(".n0{opacity:1");
    expect(pet({ hunger: 90 })).not.toContain('class="note');
  });

  it("moves each other mood's own tell", () => {
    const asleep = pet({ asleepUntil: NOW + 1 });
    expect(asleep.match(/class="z z\d"/g)).toHaveLength(3);
    expect(asleep).toContain(".z0{animation:z0 4s ease-in-out infinite}");
    expect(asleep).toContain("@keyframes z2{0%,30%,84%,100%{");
    const grumpy = pet({ mood: 10 });
    expect(grumpy).toContain('<g class="vein">');
    expect(grumpy).toContain(".vein{animation:throb 2400ms ease-in-out infinite}");
    const hungry = pet({ hunger: 90 });
    expect(hungry).toContain('<g class="look">');
    expect(hungry).toContain(".look{animation:look 6400ms ease-in-out infinite}");
    expect(hungry).toContain(".hop{animation:dip 6400ms ease-in-out infinite}");
    expect(hungry).toContain('<path class="drool"');
    expect(hungry).toContain(".drool{animation:drip 3200ms ease-in infinite}");
    const tired = pet({ energy: 10 });
    expect(tired).toContain(".lean{animation:nod 6400ms ease-in-out infinite}");
    expect(tired).toContain(".lean{transform-origin:78px 124px}");
    expect(grumpy).not.toMatch(/animation:(look|dip|drip|nod|z0)/);
  });

  it("sets the marks that leave the chick in the card's font", () => {
    expect(pet({ asleepUntil: NOW + 1 })).toContain(
      '<text class="z z0" x="143" y="46" font-size="33" fill="#a9adb7">z</text>',
    );
    expect(pet()).toContain('<text class="note n0" x="148" y="60" font-size="22"');
    expect(pet({ mood: 80 })).toContain(
      '<text class="rise h0" x="156" y="62" font-size="44" fill="#e5819b" text-anchor="middle">♥</text>',
    );
    expect(pet()).toContain(".n0{opacity:1;transform:translate(6px,-14px)}");
  });

  it("keeps every animation behind the reduced-motion query", () => {
    const svg = pet({ mood: 80 });
    const [still, motion] = svg.split("@media (prefers-reduced-motion:no-preference){");
    expect(still).not.toContain("animation");
    expect(motion).toContain("animation:");
    expect(still).toContain(".rise.h0{transform:");
  });

  it("picks a pose for each mood", () => {
    const asleep = pet({ asleepUntil: NOW + 1 });
    expect(asleep).toContain(".hop{animation:breathe 2s ease-in-out infinite alternate}");
    expect(asleep).toContain("@keyframes breathe{from{transform:scale(1,1)}to{");
    expect(asleep).not.toContain('class="eye"');
    expect(asleep).not.toContain('class="rise');
    const hungry = pet({ hunger: 90 });
    expect(hungry).toContain(".eye{animation:blink 6400ms ease-in-out infinite}");
    expect(hungry).toContain(".breath{animation:breath");
    expect(hungry).not.toContain('class="rise');
    expect(hungry).toContain(">HUNGRY<");
  });

  it("gives every mood its own face", () => {
    const faces = [
      pet({ mood: 80 }),
      pet(),
      pet({ asleepUntil: NOW + 1 }),
      pet({ hunger: 90 }),
      pet({ energy: 10 }),
      pet({ mood: 10 }),
    ].map((svg) => svg.slice(svg.indexOf('<g class="hop">'), svg.indexOf("</svg>")));
    expect(new Set(faces).size).toBe(6);
    expect(pet({ mood: 80 })).not.toContain('class="eye"');
  });

  it("keeps every still pose on the pixel grid", () => {
    for (const svg of [pet({ energy: 10 }), pet({ asleepUntil: NOW + 1 }), pet({ mood: 10 })]) {
      const [still] = svg.split("@media (prefers-reduced-motion:no-preference){");
      expect(still).not.toMatch(/\.(hop|breath|lean)\{transform:/);
      expect(still).not.toContain("rotate(");
    }
  });

  it("poses the body for each mood", () => {
    const feet = "M72 120h12v4h-12z";
    const wings = '<g class="wing l"><path fill="#4a2f0b" d="M36 88h12v4h-12zM36 92h16v4h-16z';
    expect(pet()).toContain(feet);
    expect(pet()).toContain(wings);
    const happy = pet({ mood: 80 });
    expect(happy).toContain('<g class="wing l"><path fill="#4a2f0b" d="M24 76h8v4h-8z');
    expect(happy).not.toContain(wings);
    const tired = pet({ energy: 10 });
    expect(tired).toContain('<g transform="translate(0 4)">');
    expect(tired).toContain("M68 120h12v4h-12z");
    const grumpy = pet({ mood: 10 });
    expect(grumpy).toContain("M64 120h12v4h-12z");
    expect(grumpy).not.toContain(wings);
    const asleep = pet({ asleepUntil: NOW + 1 });
    expect(asleep).not.toMatch(/M\d+ 120h12v4/);
    expect(asleep).toContain('<g transform="translate(0 12)">');
  });

  it("grounds the chick on a shadow that follows the hop", () => {
    const happy = pet({ mood: 80 });
    expect(happy).toContain(
      '<path class="shadow" d="M64 128h56v4h-56zM56 132h72v4h-72zM64 136h56v4h-56z"/>\n<g class="hop">',
    );
    expect(happy).toContain(".shadow{animation:cast 60000ms ease infinite}");
    expect(happy).toContain("@keyframes cast{0%,97.833%{transform:scale(1,1);opacity:0.25;");
    expect(happy).toContain("{transform:scale(0.733,0.8);opacity:0.145;");
    expect(pet({ energy: 10 })).toContain("M48 132h88v4h-88z");
    expect(pet({ asleepUntil: NOW + 1 })).toContain("M40 132h104v4h-104z");
    expect(pet({ hunger: 90 })).not.toContain("animation:cast");
  });

  it("shades the underside of the body", () => {
    expect(pet()).toContain('<path fill="#eeb53a" d="M56 108h12v4h-12z');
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
