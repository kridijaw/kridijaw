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
    const looped = pet({ mood: 80 }).match(
      /\{animation:(?!(?:roam|front|side|turn) )\w+ 60000ms /g,
    );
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
    expect(pet()).toContain(".open{animation:squint 60000ms step-end infinite}");
    expect(pet()).toContain(".shut{animation:peek 60000ms step-end infinite}");
    expect(pet()).toContain(".whip{animation:whip 60000ms ease-in-out infinite}");
  });

  it("blinks with drawn frames, unevenly, and breathes throughout", () => {
    const content = pet();
    const squint = content.match(/@keyframes squint\{.+\}/)?.[0] ?? "";
    const peek = content.match(/@keyframes peek\{.+\}/)?.[0] ?? "";
    expect(squint).toContain(
      "{0%{opacity:1}4.833%{opacity:0}5.05%{opacity:1}12.333%{opacity:0}12.55%{opacity:1}12.833%{opacity:0}13.05%{opacity:1}16.306%{opacity:1}",
    );
    expect(squint.match(/\{opacity:0\}/g)).toHaveLength(19);
    expect(peek.match(/\{opacity:1\}/g)).toHaveLength(19);
    for (const svg of [pet({ hunger: 90 }), pet({ mood: 10 })]) {
      expect(svg).toContain(
        ".open{animation:blink 9700ms step-end infinite}\n@keyframes blink{0%,100%{opacity:1}29.897%{opacity:0}31.237%{opacity:1}",
      );
      expect(svg).toContain(
        ".shut{animation:wink 9700ms step-end infinite}\n@keyframes wink{0%,100%{opacity:0}29.897%{opacity:1}31.237%{opacity:0}",
      );
    }
    expect(pet({ energy: 10 })).toContain(".open{animation:blink 6400ms step-end infinite}");
    for (const svg of [pet({ hunger: 90 }), pet({ energy: 10 }), pet({ mood: 10 })]) {
      expect(svg).toContain(
        ".breath{animation:breath 4300ms step-end infinite}\n@keyframes breath{0%,100%{transform:translateY(0)}55%{transform:translateY(4px)}}",
      );
      expect(svg).toContain(".wing,.strand{animation:drag 4300ms step-end infinite}");
    }
  });

  it("sways to the music with notes leaving the earcup when happy or content", () => {
    for (const svg of [pet(), pet({ mood: 80 })]) {
      expect(svg).toContain(
        ".lean{animation:sway 4000ms step-end infinite}\n@keyframes sway{0%,100%{transform:translate(-4px,4px)}4.5%{transform:translate(-4px,0)}",
      );
      expect(svg).toContain(".strand{animation:trail 4000ms step-end infinite}");
      expect(svg).not.toContain(".breath{animation");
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
    expect(grumpy).toContain(
      ".small{animation:throb 2400ms step-end infinite}\n@keyframes throb{0%,100%{opacity:1}9%{opacity:0}18%{opacity:1}27%{opacity:0}36%{opacity:1}}",
    );
    expect(grumpy).toContain(".big{animation:swell 2400ms step-end infinite}");
    expect(grumpy).toContain(
      ".foot.r{animation:tap 3100ms step-end infinite}\n@keyframes tap{0%,100%{transform:translateY(0)}58%{transform:translateY(-4px)}62%{transform:translateY(0)}68%{transform:translateY(-4px)}72%{transform:translateY(0)}}",
    );
    const hungry = pet({ hunger: 90 });
    expect(hungry).toContain('<g class="look">');
    expect(hungry).toContain(".look{animation:look 8300ms step-end infinite}");
    expect(hungry).toContain(
      ".lean{animation:dip 8300ms step-end infinite}\n@keyframes dip{0%,100%{transform:translateY(0)}36.145%{transform:translateY(4px)}56.627%{transform:translateY(0)}73.494%{transform:translateY(4px)}78.313%{transform:translateY(0)}}",
    );
    expect(hungry).not.toContain(".hop{animation");
    expect(hungry).toContain('<path class="drool"');
    expect(hungry).toContain(".drool{animation:drip 3200ms ease-in infinite}");
    expect(pet({ energy: 10 })).toContain(
      ".lean{animation:nod 6400ms step-end infinite}\n@keyframes nod{0%,100%{transform:translateY(0)}60%{transform:translateY(4px)}80%{transform:translateY(-4px)}84%{transform:translateY(0)}}",
    );
    expect(grumpy).not.toMatch(/animation:(look|dip|drip|nod|z0)/);
  });

  it("keeps the idle motion on the pixel grid", () => {
    const smooth = /^(hop|cast|flap[lr]|blush|beak|whip|rise\d|drift\d|note|z\d|drip)$/;
    const moods: Partial<PetState>[] = [
      {},
      { mood: 80 },
      { hunger: 90 },
      { energy: 10 },
      { mood: 10 },
      { asleepUntil: NOW + 1 },
    ];
    for (const mood of moods) {
      const stepped = [
        ...pet(mood).matchAll(/@keyframes (\w+)\{((?:[^{}]+\{[^{}]*\})+)\}/g),
      ].filter(([, name]) => !smooth.test(name));
      expect(stepped.length).toBeGreaterThan(1);
      if (mood === moods[0])
        expect(stepped.map(([, name]) => name)).toEqual(
          expect.arrayContaining([
            "roam",
            "roamnarrow",
            "turn",
            "front",
            "side",
            "stride",
            "pass",
            "gait",
          ]),
        );
      for (const [, , css] of stepped) {
        expect(css).not.toContain("rotate(");
        for (const [call] of css.matchAll(/scale\w*\([^)]*\)/g))
          expect(call).toMatch(/^scaleX\(-?1\)$/);
        for (const [, args] of css.matchAll(/translate[XY]?\(([^)]*)\)/g))
          for (const value of args.split(",")) {
            expect(value).toMatch(/^(0|-?\d+px)$/);
            expect(Math.abs(Number.parseInt(value, 10) % 4)).toBe(0);
          }
      }
    }
  });

  it("sets the marks that leave the chick in the card's font", () => {
    expect(pet({ asleepUntil: NOW + 1 })).toContain(
      '<text class="z z0" x="143" y="46" font-size="33" fill="#a9adb7">z</text>',
    );
    expect(pet()).toContain('<text class="note n0" x="36" y="60" font-size="22"');
    expect(pet().match(/class="note[^>]+text-anchor="end"/g)).toHaveLength(2);
    expect(pet({ mood: 80 })).toContain(
      '<text class="rise h0" x="156" y="62" font-size="44" fill="#e5819b" text-anchor="middle">♥</text>',
    );
    expect(pet()).toContain(".n0{opacity:1;transform:translate(-6px,-14px)}");
  });

  it("keeps every animation behind the reduced-motion query", () => {
    const svg = pet({ mood: 80 });
    const [still, motion] = svg.split("@media (prefers-reduced-motion:no-preference){");
    expect(still).not.toContain("animation");
    expect(motion).toContain("animation:");
    expect(still).toContain(".rise.h0{transform:");
  });

  it("puts both views of a walker in a roam group", () => {
    const count = (svg: string, part: string) => svg.split(part).length - 1;
    for (const svg of [pet({ mood: 80 }), pet(), pet({ hunger: 90 }), pet({ energy: 10 })]) {
      for (const group of [
        '<g class="roam">',
        '<g class="front">',
        '<g class="side"><g class="turn">',
      ])
        expect(count(svg, group)).toBe(1);
      expect(svg).toContain(".roam{animation:roam ");
    }
    for (const svg of [pet({ mood: 10 }), pet({ asleepUntil: NOW + 1 })])
      for (const part of ['class="roam"', 'class="front"', 'class="side"', "roam"])
        expect(svg).not.toContain(part);
  });

  it("roams only without reduced motion, on its own route when narrow", () => {
    for (const svg of [pet({ mood: 80 }), pet(), pet({ hunger: 90 }), pet({ energy: 10 })]) {
      const [still] = svg.split("@media (prefers-reduced-motion:no-preference){");
      expect(still).toContain(".side,.pass{opacity:0}");
      expect(still).toContain(".turn{transform-origin:92px 0}");
      expect(still).not.toContain("animation");
      const [before, narrow] = svg.split(
        "@media (prefers-reduced-motion:no-preference) and (max-width:500px){",
      );
      for (const name of ["roamnarrow", "frontnarrow", "sidenarrow", "turnnarrow"]) {
        expect(before).not.toContain(name);
        expect(narrow).toContain(`@keyframes ${name}{`);
      }
    }
  });

  it("picks a pose for each mood", () => {
    const asleep = pet({ asleepUntil: NOW + 1 });
    expect(asleep).toContain(".breath{animation:breathe 4000ms step-end infinite}");
    expect(asleep).toContain(".wing,.strand{animation:doze 4000ms step-end infinite}");
    expect(asleep).not.toContain(".hop{animation");
    expect(asleep).not.toContain('class="eye"');
    expect(asleep).not.toContain('class="rise');
    const hungry = pet({ hunger: 90 });
    expect(hungry).toContain(".open{animation:blink 9700ms step-end infinite}");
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

  it("draws the hidden frames of the eyes and the beak", () => {
    const count = (svg: string, name: string) => svg.split(`<g class="${name}">`).length - 1;
    const awake = [pet(), pet({ hunger: 90 }), pet({ energy: 10 }), pet({ mood: 10 })];
    for (const svg of awake) {
      const eyes = svg.split('<g class="eye">').slice(1);
      expect(eyes).toHaveLength(2);
      for (const eye of eyes)
        for (const frame of ["open", "shut", "wide"]) expect(count(eye, frame)).toBe(1);
    }
    const asleep = pet({ asleepUntil: NOW + 1 });
    for (const svg of [...awake, pet({ mood: 80 }), asleep]) {
      for (const frame of ["rest", "gape", "chomp"]) expect(count(svg, frame)).toBe(1);
      const [still] = svg.split("@media (prefers-reduced-motion:no-preference){");
      expect(still).toContain(".shut,.eye .wide,.gape,.chomp,.big{opacity:0}");
      expect(still).not.toMatch(/[,\n]\.wide[^{]*\{opacity:0/);
    }
    expect(asleep).not.toContain('class="foot');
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
