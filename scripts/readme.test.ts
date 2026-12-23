import { describe, expect, it } from "vitest";
import type { Content } from "./content.ts";
import { renderReadme } from "./readme.ts";

const content: Content = {
  name: "kridi",
  intro: "I build *things*.",
  links: [
    { label: "kridi.dev", url: "https://kridi.dev/" },
    { label: "hi@kridi.dev", url: "mailto:hi@kridi.dev" },
  ],
  projects: [
    { title: "One", blurb: "First one", shot: "one", url: "https://one.example/" },
    { title: "two_tool", blurb: "Second", shot: "two", url: "https://two.example/" },
  ],
};

const readme = renderReadme(content);

describe("renderReadme", () => {
  it("puts the hero first in a picture with both themes", () => {
    const picture = readme.indexOf("<picture>");
    expect(picture).toBeGreaterThan(-1);
    expect(readme.slice(0, picture).trim()).toMatch(/^<!--.*-->$/s);
    expect(readme).toContain(
      '<source media="(prefers-color-scheme: dark)" srcset="https://gh.kridi.dev/hero.svg">',
    );
    expect(readme).toContain(
      '<img alt="kridi: a reel of featured projects" src="https://gh.kridi.dev/hero.svg?theme=light">',
    );
  });

  it("follows with the intro, links, heading and project list as themed images", () => {
    expect(readme).toContain(`<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="assets/intro-dark.svg"><img alt="I build *things*." src="assets/intro-light.svg"></picture>
<br>
<a href="https://kridi.dev/"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/link-1-dark.svg"><img alt="kridi.dev" src="assets/link-1-light.svg" width="21.501%"></picture></a><a href="mailto:hi@kridi.dev"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/link-2-dark.svg"><img alt="hi@kridi.dev" src="assets/link-2-light.svg" width="23.455%"></picture></a>
</p>

<h2><picture><source media="(prefers-color-scheme: dark)" srcset="assets/projects-dark.svg"><img alt="Projects" src="assets/projects-light.svg"></picture></h2>

<p>
<a href="https://one.example/"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/project-1-dark.svg"><img alt="One: First one" src="assets/project-1-light.svg"></picture></a>
<br>
<a href="https://two.example/"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/project-2-dark.svg"><img alt="two_tool: Second" src="assets/project-2-light.svg"></picture></a>
</p>
`);
  });

  it("ends with the pet linking to its page", () => {
    expect(readme).not.toContain("card/activity");
    const tail = readme.slice(readme.lastIndexOf("<p>"));
    expect(tail).toBe(`<p>
<a href="https://gh.kridi.dev/pet"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://gh.kridi.dev/pet.svg">
  <img alt="Pet" src="https://gh.kridi.dev/pet.svg?theme=light">
</picture></a>
</p>
`);
  });
});
