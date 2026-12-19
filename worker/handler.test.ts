import { describe, expect, it, vi } from "vitest";
import { TTL_MS } from "./activity.ts";
import { type Deps, handle } from "./handler.ts";
import { EVENTS, github, memoryPet, memoryStore, NOW } from "./test-helpers.ts";

const CARD = "https://gh.kridi.dev/card/activity.svg";

function deps(overrides: Partial<Deps> = {}): Deps {
  let lag = 0;
  return {
    store: memoryStore(),
    fetch: github(EVENTS),
    font: "Zm9udA==",
    token: undefined,
    lag: { read: async () => lag, bump: async () => ++lag },
    limit: async () => true,
    pet: memoryPet({ now: NOW }),
    petLimit: async () => true,
    sheet: "c2hlZXQ=",
    now: NOW,
    timeoutMs: 20,
    ...overrides,
  };
}

describe("card", () => {
  it("answers an uncached SVG with an ETag", async () => {
    const response = await handle(new Request(CARD), deps());
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/svg+xml");
    expect(response.headers.get("Cache-Control")).toBe(
      "max-age=0, no-cache, no-store, must-revalidate",
    );
    expect(response.headers.get("ETag")).toMatch(/^"[0-9a-f]{32}"$/);
    const body = await response.text();
    expect(body).toContain("kridijaw/rains-or-gains");
    expect(body).toContain("2 HOURS AGO");
    expect(body).toContain('data-lag="0"');
  });

  it("answers 304 to a matching If-None-Match", async () => {
    const shared = deps();
    const first = await handle(new Request(CARD), shared);
    const etag = first.headers.get("ETag") ?? "";
    const again = await handle(
      new Request(CARD, { headers: { "If-None-Match": `W/${etag}` } }),
      shared,
    );
    expect(again.status).toBe(304);
    expect(again.headers.get("ETag")).toBe(etag);
    expect(await again.text()).toBe("");
  });

  it("changes the ETag when the lag counter moves", async () => {
    const shared = deps();
    const before = (await handle(new Request(CARD), shared)).headers.get("ETag");
    await handle(new Request("https://gh.kridi.dev/card/lag", { method: "POST" }), shared);
    const after = await handle(new Request(CARD), shared);
    expect(after.headers.get("ETag")).not.toBe(before);
    expect(await after.text()).toContain('data-lag="1"');
  });

  it("serves the last good card while GitHub is down", async () => {
    const store = memoryStore();
    const fetch = github(EVENTS, 500);
    await handle(new Request(CARD), deps({ store, fetch }));
    const later = await handle(new Request(CARD), deps({ store, fetch, now: NOW + TTL_MS }));
    expect(later.status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(await later.text()).toContain("kridijaw/rains-or-gains");
  });

  it("still draws a card when nothing good was ever fetched", async () => {
    const response = await handle(new Request(CARD), deps({ fetch: github("hang") }));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("unavailable right now");
  });

  it("drops the lag marker when the counter fails", async () => {
    const lag = { read: () => Promise.reject(new Error("down")), bump: async () => 1 };
    const response = await handle(new Request(CARD), deps({ lag }));
    expect(response.status).toBe(200);
    expect(await response.text()).not.toContain("data-lag");
  });

  it("has no body for HEAD", async () => {
    const head = await handle(new Request(CARD, { method: "HEAD" }), deps());
    expect(head.status).toBe(200);
    expect(head.headers.get("ETag")).toBeTruthy();
    expect(await head.text()).toBe("");
  });

  it("refuses other methods", async () => {
    const response = await handle(new Request(CARD, { method: "POST" }), deps());
    expect(response.status).toBe(405);
  });
});

describe("card link", () => {
  const LINK = "https://gh.kridi.dev/card/activity";

  it("redirects to the repo the card shows", async () => {
    const response = await handle(new Request(LINK), deps());
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("https://github.com/kridijaw/rains-or-gains");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("falls back to the profile with no push or no data", async () => {
    for (const fetch of [github([]), github("hang")]) {
      const response = await handle(new Request(LINK), deps({ fetch }));
      expect(response.headers.get("Location")).toBe("https://github.com/kridijaw");
    }
  });

  it("refuses other methods", async () => {
    const response = await handle(new Request(LINK, { method: "POST" }), deps());
    expect(response.status).toBe(405);
  });
});

describe("lag counter", () => {
  const LAG = "https://gh.kridi.dev/card/lag";

  it("bumps on POST, rate limited per IP", async () => {
    const limit = vi.fn(async (_key: string) => true);
    const response = await handle(
      new Request(LAG, { method: "POST", headers: { "cf-connecting-ip": "203.0.113.9" } }),
      deps({ limit }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ lag: 1 });
    expect(limit).toHaveBeenCalledWith("203.0.113.9");
  });

  it("answers 429 over the limit and 405 to GET", async () => {
    const bump = vi.fn(async () => 1);
    const shared = deps({ limit: async () => false, lag: { read: async () => 0, bump } });
    expect((await handle(new Request(LAG, { method: "POST" }), shared)).status).toBe(429);
    expect(bump).not.toHaveBeenCalled();
    expect((await handle(new Request(LAG), shared)).status).toBe(405);
  });
});

it("answers 404 elsewhere", async () => {
  expect((await handle(new Request("https://gh.kridi.dev/"), deps())).status).toBe(404);
});

describe("pet", () => {
  const PET = "https://gh.kridi.dev/pet.svg";
  const FEED = "https://gh.kridi.dev/pet/feed";

  it("draws the pet as an uncached SVG with an ETag", async () => {
    const response = await handle(new Request(PET), deps());
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/svg+xml");
    expect(response.headers.get("Cache-Control")).toBe(
      "max-age=0, no-cache, no-store, must-revalidate",
    );
    const body = await response.text();
    expect(body).toContain("NEVER UPDATED");
    expect(body).toContain("base64,c2hlZXQ=");
    const etag = response.headers.get("ETag") ?? "";
    const again = await handle(new Request(PET, { headers: { "If-None-Match": etag } }), deps());
    expect(again.status).toBe(304);
  });

  it.each([
    ["feed", "Fed."],
    ["clean", "Cleaned."],
    ["overclock", "Overclocked."],
    ["sleep", "Put to sleep."],
  ])("applies %s once and shows the result page", async (action, message) => {
    const pet = memoryPet({ now: NOW });
    const act = vi.spyOn(pet, "act");
    const limit = vi.fn(async (_key: string) => true);
    const shared = deps({ pet, petLimit: limit });
    const before = await (await handle(new Request(PET), shared)).text();
    const response = await handle(
      new Request(`https://gh.kridi.dev/pet/${action}`, {
        headers: { "cf-connecting-ip": "203.0.113.9" },
      }),
      shared,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const page = await response.text();
    expect(page).toContain(`<p>${message}</p>`);
    expect(page).toContain('src="/pet.svg"');
    expect(page).toContain('href="https://github.com/kridijaw"');
    expect(act).toHaveBeenCalledExactlyOnceWith(action);
    expect(limit).toHaveBeenCalledWith("203.0.113.9");
    const after = await (await handle(new Request(PET), shared)).text();
    expect(after).not.toBe(before);
    expect(after).toContain("UPDATED 2026-12-19 12:00 UTC");
  });

  it("says so and ignores the action over the rate limit", async () => {
    const pet = memoryPet({ now: NOW });
    const act = vi.spyOn(pet, "act");
    const response = await handle(new Request(FEED), deps({ pet, petLimit: async () => false }));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("<p>Too many actions. Try again in a minute.</p>");
    expect(act).not.toHaveBeenCalled();
  });

  it("does not act on HEAD, refuses POST and unknown actions", async () => {
    const pet = memoryPet({ now: NOW });
    const act = vi.spyOn(pet, "act");
    const shared = deps({ pet });
    const head = await handle(new Request(FEED, { method: "HEAD" }), shared);
    expect(head.status).toBe(200);
    expect(await head.text()).toBe("");
    expect((await handle(new Request(FEED, { method: "POST" }), shared)).status).toBe(405);
    expect((await handle(new Request("https://gh.kridi.dev/pet/pet"), shared)).status).toBe(404);
    expect((await handle(new Request(PET, { method: "POST" }), shared)).status).toBe(405);
    expect(act).not.toHaveBeenCalled();
  });
});
