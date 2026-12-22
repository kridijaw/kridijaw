import { describe, expect, it } from "vitest";
import type { Content } from "./content.ts";
import {
  type HeroOptions,
  REPO_CHARS,
  reelKeyframes,
  renderHero,
  slideDelays,
  THEMES,
} from "./hero.ts";

const content: Content = {
  name: "kridi",
  intro: "Builds <things> & games.",
  links: [{ label: "kridi.dev", url: "https://kridi.dev/" }],
  projects: [
    { title: "One", blurb: "First", shot: "one", url: "https://one.example/" },
    { title: "Two & Co", blurb: "Second", shot: "two", url: "https://github.com/kridijaw/two" },
    { title: "Three", blurb: "Third", shot: "three", url: "https://www.three.example/path/" },
    { title: "Four", blurb: "Fourth", shot: "four", url: "https://four.example" },
  ],
};

const NOW = Date.parse("2026-12-19T12:00:00Z");
const PUSH = { repo: "kridijaw/a&b", at: "2026-12-19T09:00:00Z" };

function hero(options: Partial<HeroOptions> = {}): string {
  return renderHero({
    content,
    theme: THEMES.dark,
    font: "Zm9udA==",
    activity: PUSH,
    now: NOW,
    lag: 3,
    shots: ["T05F", "VFdP", "VEhSRUU=", "Rk9VUg=="],
    ...options,
  });
}

const dark = hero();
const light = hero({ theme: THEMES.light });

describe("reel timeline", () => {
  it("gives each slide one slot of the cycle", () => {
    expect(slideDelays(4)).toEqual(["0s", "5s", "10s", "15s"]);
    expect(reelKeyframes(4, THEMES.dark)).toContain(
      "@keyframes reel{0%{visibility:visible}25%,100%{visibility:hidden}}",
    );
    expect(reelKeyframes(5, THEMES.dark)).toContain(
      "@keyframes fade-text{0%{color:#0d0e12}2%,18%{color:#ebe8e2}20%,100%{color:#0d0e12}}",
    );
  });

  it("runs the whole cycle once per slide count", () => {
    expect(dark).toContain(
      "animation:reel 20s steps(1,end) infinite,fade-text 20s linear infinite",
    );
    expect(dark).toContain(
      ".slide:nth-child(4),.shot:nth-child(4),.pip:nth-child(4){animation-delay:15s}",
    );
  });
});

describe("renderHero", () => {
  it("renders one slide per project with escaped text", () => {
    expect(dark.match(/class="slide"/g)).toHaveLength(4);
    expect(dark).toContain('<p class="slide">Two &amp; Co</p>');
    expect(dark).toContain("Builds &lt;things&gt; &amp; games.");
    expect(dark).not.toMatch(/&(?!amp;|lt;|gt;|quot;|#39;)/);
  });

  it("inlines one screenshot per project, in project order", () => {
    expect(dark.match(/class="shot"/g)).toHaveLength(4);
    expect(dark).toContain(
      '<img class="shot" alt="" src="data:image/webp;base64,T05F"/>\n<img class="shot" alt="" src="data:image/webp;base64,VFdP"/>',
    );
  });

  it("fades the screenshots under a curtain of the background color, once per slot", () => {
    expect(dark).toContain('"/>\n<div class="curtain"></div>\n</div>');
    expect(dark).toContain(".curtain{grid-area:1/1;animation:curtain 5s linear infinite}");
    expect(reelKeyframes(4, THEMES.dark)).toContain(
      "@keyframes curtain{0%,100%{background-color:#0d0e12}10%,90%{background-color:#0d0e1200}}",
    );
    expect(reelKeyframes(4, THEMES.light)).toContain("10%,90%{background-color:#e9e1c900}");
  });

  it("inlines the font and uses each theme's colors", () => {
    expect(dark).toContain("url(data:font/woff2;base64,Zm9udA==)");
    expect(dark).toContain("background:#0d0e12");
    expect(light).toContain("background:#e9e1c9");
    expect(light).toContain("color:#15130f");
  });

  it("keeps the accent for the name alone, since nothing in the hero is a link", () => {
    expect(dark.match(/#ffb547/g)).toHaveLength(1);
    expect(dark).toContain(".name{font-size:55px;line-height:1;color:#ffb547}");
  });

  it("reflows when narrow and stops animating under reduced motion", () => {
    expect(dark).toContain("@media (max-width:500px)");
    expect(dark).toMatch(
      /@media \(prefers-reduced-motion:reduce\)\{\n\.slide,\.shot,\.curtain\{animation:none\}/,
    );
  });

  it("uses no CSS that WebKit misrenders inside a foreignObject", () => {
    const css = dark.slice(dark.indexOf("<style>"), dark.indexOf("</style>"));
    expect(css).not.toMatch(
      /backdrop-filter|perspective|3d\(|rotate[XY]|position:|opacity|(?<!-)transform:|overflow|will-change/,
    );
  });

  it("marks the current slide with one pip per project", () => {
    expect(dark.match(/class="pip"/g)).toHaveLength(4);
    expect(reelKeyframes(4, THEMES.dark)).toContain(
      "@keyframes pip{0%{border-color:#ebe8e2;background-color:#ebe8e2}25%,100%{border-color:#2b2f3a;background-color:#0d0e12}}",
    );
    expect(dark).toContain("animation:pip 20s steps(1,end) infinite");
  });

  it("ends with the latest push as a footer row", () => {
    expect(dark).toContain(
      '<p class="foot"><span class="label">LATEST PUBLIC PUSH</span><span class="repo pushed">kridijaw/a&amp;b</span><span class="age">3 HOURS AGO</span></p>\n</div>\n</foreignObject>',
    );
  });

  it("cuts a long repo name and says when there is no push or no data", () => {
    const long = { repo: `kridijaw/${"x".repeat(80)}`, at: PUSH.at };
    const cut = hero({ activity: long }).match(/>(kridijaw\/x+…)</)?.[1];
    expect(cut).toHaveLength(REPO_CHARS);
    expect(hero({ activity: "none" })).toContain(
      '<span class="repo">none lately</span><span class="age"></span>',
    );
    expect(hero({ activity: "unavailable" })).toContain(
      '<span class="repo">unavailable right now</span>',
    );
  });

  it("carries the lag counter only when it is known", () => {
    expect(hero({ lag: 7 })).toContain(' aria-labelledby="title" data-lag="7">');
    expect(hero({ lag: null })).not.toContain("data-lag");
  });

  it("is deterministic", () => {
    expect(hero()).toBe(dark);
  });
});
