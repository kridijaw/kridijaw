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

  it("follows with the intro, links, heading and project list as themed images", () => {
    expect(readme).toContain(`<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="assets/intro-dark.svg"><img alt="I build *things*." src="assets/intro-light.svg"></picture>
<br>
<a href="https://kridi.dev/"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/link-1-dark.svg"><img alt="kridi.dev" src="assets/link-1-light.svg" width="23.455%"></picture></a><a href="mailto:hi@kridi.dev"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/link-2-dark.svg"><img alt="hi@kridi.dev" src="assets/link-2-light.svg" width="23.455%"></picture></a>
</p>

<h2><picture><source media="(prefers-color-scheme: dark)" srcset="assets/projects-dark.svg"><img alt="Projects" src="assets/projects-light.svg"></picture></h2>

<p>
<a href="https://one.example/"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/project-1-dark.svg"><img alt="One: First one" src="assets/project-1-light.svg"></picture></a>
<br>
<a href="https://two.example/"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/project-2-dark.svg"><img alt="two_tool: Second" src="assets/project-2-light.svg"></picture></a>
</p>
`);
    expect(readme).not.toContain("pitch");
  });

  it("ends with the activity card, then the pet with a row of action buttons", () => {
    const tail = readme.slice(readme.indexOf('<p>\n<a href="https://gh.kridi.dev/card/activity">'));
    expect(tail).toBe(`<p>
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
<a href="https://gh.kridi.dev/pet/feed"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/pet-feed-dark.svg"><img alt="feed" src="assets/pet-feed-light.svg" width="24.645%"></picture></a><a href="https://gh.kridi.dev/pet/pat"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/pet-pat-dark.svg"><img alt="pat" src="assets/pet-pat-light.svg" width="25.355%"></picture></a><a href="https://gh.kridi.dev/pet/coffee"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/pet-coffee-dark.svg"><img alt="coffee" src="assets/pet-coffee-light.svg" width="25.355%"></picture></a><a href="https://gh.kridi.dev/pet/sleep"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/pet-sleep-dark.svg"><img alt="sleep" src="assets/pet-sleep-light.svg" width="24.645%"></picture></a>
</p>
`);
  });
});
