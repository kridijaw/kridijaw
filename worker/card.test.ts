import { describe, expect, it } from "vitest";
import { THEMES } from "../scripts/hero.ts";
import { clip, renderCard, timeAgo } from "./card.ts";

const NOW = Date.parse("2026-12-19T12:00:00Z");

function card(activity: Parameters<typeof renderCard>[0]["activity"], lag: number | null = 3) {
  return renderCard({ activity, now: NOW, theme: THEMES.dark, font: "Zm9udA==", lag });
}

describe("timeAgo", () => {
  it("counts down to the largest whole unit", () => {
    expect(timeAgo("2026-12-19T11:59:30Z", NOW)).toBe("just now");
    expect(timeAgo("2026-12-19T11:59:00Z", NOW)).toBe("1 minute ago");
    expect(timeAgo("2026-12-19T11:01:00Z", NOW)).toBe("59 minutes ago");
    expect(timeAgo("2026-12-19T11:00:00Z", NOW)).toBe("1 hour ago");
    expect(timeAgo("2026-12-18T12:00:01Z", NOW)).toBe("23 hours ago");
    expect(timeAgo("2026-12-16T12:00:00Z", NOW)).toBe("3 days ago");
  });
});

describe("clip", () => {
  it("keeps short text and cuts long text to the limit", () => {
    expect(clip("kridijaw/x", 20)).toBe("kridijaw/x");
    expect(clip("abcdef", 4)).toBe("abc…");
  });
});

describe("renderCard", () => {
  it("shows the repo and its age, escaped, in both layouts", () => {
    const svg = card({ repo: "kridijaw/a&b", at: "2026-12-19T09:00:00Z" });
    expect(svg.match(/kridijaw\/a&amp;b</g)).toHaveLength(2);
    expect(svg.match(/>3 HOURS AGO</g)).toHaveLength(2);
    expect(svg).toContain(
      '<title id="title">Latest public push: kridijaw/a&amp;b, 3 hours ago</title>',
    );
    expect(svg).toContain('class="wide"');
    expect(svg).toContain('class="narrow"');
    expect(svg).toContain("@media (max-width:500px){.wide{display:none}.narrow{display:inline}}");
  });

  it("uses the theme colors and inlines the font", () => {
    const svg = card({ repo: "kridijaw/a", at: "2026-12-19T09:00:00Z" });
    expect(svg).toContain('fill="#0d0e12"');
    expect(svg).toContain('fill="#ffb547"');
    expect(svg).toContain("base64,Zm9udA==");
    const light = renderCard({
      activity: "none",
      now: NOW,
      theme: THEMES.light,
      font: "",
      lag: null,
    });
    expect(light).toContain('fill="#e9e1c9"');
    expect(light).not.toContain("#0d0e12");
  });

  it("cuts a long repo name harder in the narrow layout", () => {
    const svg = card({ repo: `kridijaw/${"x".repeat(80)}`, at: "2026-12-19T09:00:00Z" });
    const names = [...svg.matchAll(/>(kridijaw\/x+…)</g)].map((match) => match[1]?.length);
    expect(names).toEqual([55, 33]);
  });

  it("says when there is no push or no data", () => {
    expect(card("none")).toContain(">none lately<");
    expect(card("unavailable")).toContain(">unavailable right now<");
  });

  it("carries the lag counter only when it is known", () => {
    expect(card("none", 7)).toContain('data-lag="7"');
    expect(card("none", null)).not.toContain("data-lag");
  });
});
