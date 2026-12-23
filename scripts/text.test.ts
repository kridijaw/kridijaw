import { describe, expect, it } from "vitest";
import type { Link } from "./content.ts";
import { THEMES, WIDTH } from "./hero.ts";
import {
  linkPercent,
  renderHeading,
  renderIntro,
  renderLink,
  renderProject,
  wrap,
} from "./text.ts";

const FONT = "Zm9udA==";
const links: Link[] = [
  { label: "kridi.dev", url: "https://kridi.dev/" },
  { label: "itch.io", url: "https://itch.example/" },
  { label: "hi@kridi.dev", url: "mailto:hi@kridi.dev" },
];

describe("wrap", () => {
  it("breaks between words once a line is full", () => {
    expect(wrap("one two three four", 9)).toEqual(["one two", "three", "four"]);
    expect(wrap("fits exactly", 12)).toEqual(["fits exactly"]);
  });
});

describe("renderIntro", () => {
  const svg = renderIntro("Builds <things> & games. ".repeat(5).trim(), THEMES.dark, FONT);

  it("wraps each layout to the card width and sizes the image for the taller one", () => {
    const [wide, narrow] = svg.split('<g class="narrow"');
    expect(wide.match(/<text /g)).toHaveLength(2);
    expect(narrow.match(/<text /g)).toHaveLength(3);
    expect(svg).toContain(`viewBox="0 0 ${WIDTH} 99"`);
  });

  it("escapes the text, inlines the font and switches layout with the cards", () => {
    expect(svg).toContain("Builds &lt;things&gt; &amp; games.");
    expect(svg).toContain("url(data:font/woff2;base64,Zm9udA==)");
    expect(svg).toContain("@media (max-width:500px)");
    expect(svg).toContain(`fill="${THEMES.dark.text}"`);
  });

  it("ties its scale to the width, so WebKit's floored height does not shrink it", () => {
    expect(svg).toContain('preserveAspectRatio="xMinYMid slice"');
  });
});

describe("renderHeading", () => {
  it("draws the heading at both sizes in one box", () => {
    const svg = renderHeading(THEMES.light, FONT);
    expect(svg).toContain(`viewBox="0 0 ${WIDTH} 40"`);
    expect(svg).toContain('<g class="wide" font-size="22">');
    expect(svg).toContain('<g class="narrow" font-size="33">');
    expect(svg.match(/>Projects<\/text>/g)).toHaveLength(2);
  });
});

describe("links", () => {
  it("spread from edge to edge with equal gaps on both layouts", () => {
    const starts = links.map((_, i) =>
      [...renderLink(links, i, THEMES.dark, FONT).matchAll(/<text x="([^"]+)"/g)].map(
        (match) => Number(match[1]) + (i * WIDTH) / links.length,
      ),
    );
    for (const [layout, size] of [16, 26].entries()) {
      const x = starts.map((item) => item[layout]);
      const end = (i: number) => x[i] + links[i].label.length * size * 0.636;
      expect(x[0]).toBe(0);
      expect(x[1] - end(0)).toBeCloseTo(x[2] - end(1), 2);
      expect(end(2)).toBeCloseTo(WIDTH, 2);
    }
  });

  it("never add up to more than the line", () => {
    expect(linkPercent(links)).toBe("33.333%");
    expect(linkPercent([...links, ...links])).toBe("16.666%");
  });

  it("draw only the label, in the accent color", () => {
    const first = renderLink(links, 0, THEMES.dark, FONT);
    expect(first).toContain(
      `fill="${THEMES.dark.accent}" dominant-baseline="central">kridi.dev</text>`,
    );
    expect(first).toContain("@media (max-width:167px)");
  });

  it("reject labels that do not fit one row", () => {
    const long = Array.from({ length: 4 }, () => ({ label: "x".repeat(20), url: "https://x/" }));
    expect(() => renderLink(long, 0, THEMES.dark, FONT)).toThrow("too long for one row");
  });
});

describe("renderProject", () => {
  const projects = [
    { title: "Two & Co", blurb: "Second", shot: "two", url: "https://two.example/" },
    { title: "train", blurb: "x".repeat(73), shot: "train", url: "https://t.example/" },
  ];
  const short = renderProject(projects, 0, THEMES.dark, FONT);
  const full = renderProject(projects, 1, THEMES.dark, FONT);

  it("puts the title and blurb on one wide line and only the title on the narrow one", () => {
    expect(short).toContain(`viewBox="0 0 ${WIDTH} 33"`);
    expect(short).toContain(
      `fill="${THEMES.dark.accent}" dominant-baseline="central">Two &amp; Co<tspan x="101.76" fill="${THEMES.dark.text}">Second</tspan></text>`,
    );
    const narrow = short.slice(short.indexOf('<g class="narrow"'));
    expect(narrow).toContain(">Two &amp; Co</text>");
    expect(narrow).not.toContain("Second");
  });

  it("starts every blurb in the column after the longest title, at one height", () => {
    expect(full).toContain(`viewBox="0 0 ${WIDTH} 33"`);
    expect(full).toContain('>train<tspan x="101.76"');
  });

  it("rejects a blurb that does not fit one row", () => {
    const long = [{ ...projects[0], blurb: "x".repeat(74) }];
    expect(() => renderProject(long, 0, THEMES.dark, FONT)).toThrow(
      'the blurb of "Two & Co" is 74 characters, and one row holds 73',
    );
  });
});
