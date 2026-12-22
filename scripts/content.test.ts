import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { escapeXml, parseContent, parseShots } from "./content.ts";

const valid = {
  name: "kridi",
  intro: "Hello.",
  links: [{ label: "kridi.dev", url: "https://kridi.dev/" }],
  projects: [{ title: "A", blurb: "B", shot: "a", url: "https://a.example/" }],
};

describe("parseContent", () => {
  it("accepts the checked-in content.json", () => {
    const content = parseContent(JSON.parse(readFileSync("content.json", "utf8")));
    expect(content.projects.map((project) => project.title)).toEqual([
      "duoprint.design",
      "The Slop Machine",
      "Rains or Gains",
      "claude-tokens",
      "train-delay-metrics",
    ]);
  });

  it("rejects missing or empty fields with their path", () => {
    expect(() => parseContent({ ...valid, intro: " " })).toThrow("intro");
    expect(() => parseContent({ ...valid, projects: [] })).toThrow("projects");
    expect(() => parseContent({ ...valid, projects: [{ title: "A", url: "https://a/" }] })).toThrow(
      "projects[0].blurb",
    );
    expect(() =>
      parseContent({ ...valid, projects: [{ title: "A", blurb: "B", url: "https://a/" }] }),
    ).toThrow("projects[0].shot");
    expect(() =>
      parseContent({
        ...valid,
        projects: [{ title: "A", blurb: "B", shot: "../a", url: "https://a/" }],
      }),
    ).toThrow("projects[0].shot");
  });

  it("rejects URLs that are not https or mailto", () => {
    expect(() =>
      parseContent({ ...valid, links: [{ label: "x", url: "http://kridi.dev/" }] }),
    ).toThrow("links[0].url");
    expect(() =>
      parseContent({ ...valid, links: [{ label: "x", url: "javascript:alert(1)" }] }),
    ).toThrow("links[0].url");
  });
});

describe("parseShots", () => {
  it("finds a screenshot in both themes for every project in content.json", () => {
    const content = parseContent(JSON.parse(readFileSync("content.json", "utf8")));
    const shots = parseShots(JSON.parse(readFileSync("reel.json", "utf8")), content);
    expect(shots.light).toHaveLength(content.projects.length);
    expect(shots.dark).toHaveLength(content.projects.length);
  });

  it("lists the screenshots in project order and names a missing one", () => {
    const content = parseContent({
      ...valid,
      projects: [
        { title: "B", blurb: "B", shot: "b", url: "https://b.example/" },
        { title: "A", blurb: "A", shot: "a", url: "https://a.example/" },
      ],
    });
    const reel = { light: { a: "LA", b: "LB" }, dark: { a: "DA", b: "DB" } };
    expect(parseShots(reel, content)).toEqual({ light: ["LB", "LA"], dark: ["DB", "DA"] });
    expect(() => parseShots({ ...reel, dark: { a: "DA" } }, content)).toThrow("dark.b");
    expect(() => parseShots(null, content)).toThrow("light.b");
  });
});

describe("escapeXml", () => {
  it("escapes the five XML special characters", () => {
    expect(escapeXml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;",
    );
  });
});
