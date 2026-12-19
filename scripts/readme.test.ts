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
    expect(readme).toContain("- [One](https://one.example/): First one\n");
    expect(readme).toContain("- [two\\_tool](https://two.example/): Second\n");
    expect(readme).not.toContain("pitch");
  });

  it("ends with the activity card, then the pet with a row of action buttons", () => {
    const tail = readme.slice(readme.indexOf("- [two\\_tool]"));
    expect(tail).toBe(`- [two\\_tool](https://two.example/): Second

<p>
<a href="https://gh.kridi.dev/card/activity">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://gh.kridi.dev/card/activity.svg">
  <img alt="Activity card" src="https://gh.kridi.dev/card/activity.svg?theme=light">
</picture>
</a>
</p>

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://gh.kridi.dev/pet.svg">
  <img alt="Pet" src="https://gh.kridi.dev/pet.svg?theme=light">
</picture>
<br>
<a href="https://gh.kridi.dev/pet/feed"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/pet-feed-dark.svg"><img alt="feed" src="assets/pet-feed-light.svg" width="24.645%"></picture></a><a href="https://gh.kridi.dev/pet/clean"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/pet-clean-dark.svg"><img alt="clean" src="assets/pet-clean-light.svg" width="25.355%"></picture></a><a href="https://gh.kridi.dev/pet/overclock"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/pet-overclock-dark.svg"><img alt="overclock" src="assets/pet-overclock-light.svg" width="25.355%"></picture></a><a href="https://gh.kridi.dev/pet/sleep"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/pet-sleep-dark.svg"><img alt="sleep" src="assets/pet-sleep-light.svg" width="24.645%"></picture></a>
</p>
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
