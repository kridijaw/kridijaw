import { describe, expect, it } from "vitest";
import type { Content } from "./content.ts";
import { escapeMarkdown, renderReadme } from "./readme.ts";

const content: Content = {
  name: "kridi",
  intro: "I build *things*.",
  links: [
    { label: "kridi.dev", url: "https://kridi.dev/" },
    { label: "hi@kridi.dev", url: "mailto:hi@kridi.dev" },
  ],
  projects: [
    { title: "One", blurb: "First one", pitch: "One pitch", url: "https://one.example/" },
    { title: "two_tool", blurb: "Second", pitch: "Two pitch", url: "https://two.example/" },
  ],
};

const readme = renderReadme(content);

describe("renderReadme", () => {
  it("puts the hero first in a picture with both themes", () => {
    const picture = readme.indexOf("<picture>");
    expect(picture).toBeGreaterThan(-1);
    expect(readme.slice(0, picture).trim()).toMatch(/^<!--.*-->$/s);
    expect(readme).toContain(
      '<source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">',
    );
    expect(readme).toContain(
      '<img alt="kridi: a reel of featured projects" src="assets/hero-light.svg">',
    );
  });

  it("follows with the intro, links and project list as Markdown", () => {
    expect(readme).toContain("I build \\*things\\*.");
    expect(readme).toContain(
      "[kridi.dev](https://kridi.dev/) · [hi@kridi.dev](mailto:hi@kridi.dev)",
    );
    expect(readme).toContain("- **[One](https://one.example/)**: First one\n");
    expect(readme).toContain("- **[two\\_tool](https://two.example/)**: Second\n");
  });

  it("ends with the activity card, then the pet and its action links", () => {
    const tail = readme.slice(readme.indexOf("- **[two\\_tool]"));
    expect(tail).toBe(`- **[two\\_tool](https://two.example/)**: Second

<a href="https://gh.kridi.dev/card/activity">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://gh.kridi.dev/card/activity.svg">
  <img alt="Activity card" src="https://gh.kridi.dev/card/activity.svg?theme=light">
</picture>
</a>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://gh.kridi.dev/pet.svg">
  <img alt="Pet" src="https://gh.kridi.dev/pet.svg?theme=light">
</picture>

[feed](https://gh.kridi.dev/pet/feed) · [clean](https://gh.kridi.dev/pet/clean) · [overclock](https://gh.kridi.dev/pet/overclock) · [sleep](https://gh.kridi.dev/pet/sleep)
`);
  });
});

describe("escapeMarkdown", () => {
  it("escapes characters Markdown would interpret", () => {
    expect(escapeMarkdown("a_b *c* [d] <e> `f` #g |h")).toBe(
      "a\\_b \\*c\\* \\[d\\] \\<e\\> \\`f\\` \\#g \\|h",
    );
  });
});
