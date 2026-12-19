import { describe, expect, it } from "vitest";
import type { Content } from "./content.ts";
import { displayUrl, reelKeyframes, renderHero, slideDelays, THEMES } from "./hero.ts";

const content: Content = {
  name: "kridi",
  intro: "Builds <things> & games.",
  links: [{ label: "kridi.dev", url: "https://kridi.dev/" }],
  projects: [
    { title: "One", blurb: "First", pitch: "First pitch", url: "https://one.example/" },
    {
      title: "Two & Co",
      blurb: "Second",
      pitch: "Second pitch",
      url: "https://github.com/kridijaw/two",
    },
    {
      title: "Three",
      blurb: "Third",
      pitch: "Third pitch",
      url: "https://www.three.example/path/",
    },
    { title: "Four", blurb: "Fourth", pitch: "Fourth pitch", url: "https://four.example" },
  ],
};

const dark = renderHero(content, THEMES.dark, "Zm9udA==");
const light = renderHero(content, THEMES.light, "Zm9udA==");

describe("displayUrl", () => {
  it("drops the scheme, www and a trailing slash", () => {
    expect(displayUrl("https://duoprint.design/")).toBe("duoprint.design");
    expect(displayUrl("https://www.three.example/path/")).toBe("three.example/path");
    expect(displayUrl("https://github.com/kridijaw/claude-tokens")).toBe(
      "github.com/kridijaw/claude-tokens",
    );
    expect(displayUrl("mailto:hi@kridi.dev")).toBe("hi@kridi.dev");
  });
});

describe("reel timeline", () => {
  it("gives each slide one slot of the cycle", () => {
    expect(slideDelays(4)).toEqual(["0s", "12s", "24s", "36s"]);
    expect(reelKeyframes(4, THEMES.dark)).toContain(
      "@keyframes reel{0%{visibility:visible}25%,100%{visibility:hidden}}",
    );
    expect(reelKeyframes(5, THEMES.dark)).toContain(
      `@keyframes fade-accent{0%{color:#0d0e12}0.833%,19.167%{color:#ffb547}20%,100%{color:#0d0e12}}`,
    );
  });

  it("runs the whole cycle once per slide count", () => {
    expect(dark).toContain("animation:reel 48s steps(1,end) infinite");
    expect(dark).toContain(
      ".slide:nth-child(4),.slide:nth-child(4)>*,.pip:nth-child(4){animation-delay:36s}",
    );
  });
});

describe("renderHero", () => {
  it("renders one slide per project with escaped text", () => {
    expect(dark.match(/class="slide"/g)).toHaveLength(4);
    expect(dark).toContain('<p class="title">Two &amp; Co</p><p class="pitch">Second pitch</p>');
    expect(dark).toContain("Builds &lt;things&gt; &amp; games.");
    expect(dark).not.toMatch(/&(?!amp;|lt;|gt;|quot;|#39;)/);
  });

  it("inlines the font and uses each theme's colors", () => {
    expect(dark).toContain("url(data:font/woff2;base64,Zm9udA==)");
    expect(dark).toContain("background:#0d0e12");
    expect(light).toContain("background:#e9e1c9");
    expect(light).toContain("color:#15130f");
  });

  it("reflows when narrow and stops animating under reduced motion", () => {
    expect(dark).toContain("@media (max-width:500px)");
    expect(dark).toMatch(
      /@media \(prefers-reduced-motion:reduce\)\{\n\.slide,\.slide>\*\{animation:none\}/,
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
      "@keyframes pip{0%{border-color:#ffb547;background-color:#ffb547}25%,100%{border-color:#2b2f3a;background-color:#0d0e12}}",
    );
    expect(dark).toContain("animation:pip 48s steps(1,end) infinite");
  });

  it("is deterministic", () => {
    expect(renderHero(content, THEMES.dark, "Zm9udA==")).toBe(dark);
  });
});
