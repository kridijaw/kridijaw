import { describe, expect, it } from "vitest";
import {
  cacheStore,
  clip,
  fetchLatestPush,
  latestPush,
  loadSnapshot,
  TTL_MS,
  timeAgo,
} from "./activity.ts";
import { EVENTS, github, memoryStore, NOW } from "./test-helpers.ts";

const PUSH = { repo: "kridijaw/rains-or-gains", at: "2026-12-19T10:00:00Z" };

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

describe("latestPush", () => {
  it("takes the newest push and skips other events", () => {
    expect(latestPush(EVENTS)).toEqual(PUSH);
  });

  it("is null without a push and throws on a non-list", () => {
    expect(latestPush([{ type: "WatchEvent" }, null, { type: "PushEvent" }])).toBeNull();
    expect(() => latestPush({ message: "API rate limit exceeded" })).toThrow();
  });
});

describe("fetchLatestPush", () => {
  it("sends the token only when there is one", async () => {
    const withToken = github(EVENTS);
    await fetchLatestPush(withToken, "kridijaw", "secret");
    const [url, init] = withToken.mock.calls[0] ?? [];
    expect(url).toBe("https://api.github.com/users/kridijaw/events/public?per_page=100");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer secret");

    const without = github(EVENTS);
    await fetchLatestPush(without, "kridijaw", undefined);
    expect(new Headers(without.mock.calls[0]?.[1]?.headers).has("Authorization")).toBe(false);
    expect(new Headers(without.mock.calls[0]?.[1]?.headers).get("User-Agent")).toBeTruthy();
  });
});

describe("loadSnapshot", () => {
  const options = { user: "kridijaw", token: undefined, timeoutMs: 20 };

  it("asks GitHub once per 10 minutes", async () => {
    const store = memoryStore();
    const fetch = github(EVENTS, EVENTS);
    await expect(loadSnapshot({ ...options, store, fetch, now: NOW })).resolves.toEqual({
      push: PUSH,
      checkedAt: NOW,
    });
    await loadSnapshot({ ...options, store, fetch, now: NOW + TTL_MS - 1 });
    expect(fetch).toHaveBeenCalledTimes(1);
    await loadSnapshot({ ...options, store, fetch, now: NOW + TTL_MS });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["an error status", 502],
    ["a network error", "throw"],
    ["no answer in time", "hang"],
  ] as const)("serves the last good snapshot on %s", async (_, answer) => {
    const store = memoryStore({ push: PUSH, checkedAt: NOW - TTL_MS });
    const fetch = github(answer);
    await expect(loadSnapshot({ ...options, store, fetch, now: NOW })).resolves.toEqual({
      push: PUSH,
      checkedAt: NOW,
    });
    expect(store.value).toEqual({ push: PUSH, checkedAt: NOW });
    await loadSnapshot({ ...options, store, fetch, now: NOW + 1000 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("marks a failure before any good answer and waits a full TTL to ask again", async () => {
    const store = memoryStore();
    const fetch = github(503, EVENTS);
    const failed = { push: null, checkedAt: NOW, failed: true };
    await expect(loadSnapshot({ ...options, store, fetch, now: NOW })).resolves.toEqual(failed);
    await expect(loadSnapshot({ ...options, store, fetch, now: NOW + 1 })).resolves.toEqual(failed);
    expect(fetch).toHaveBeenCalledTimes(1);
    await expect(loadSnapshot({ ...options, store, fetch, now: NOW + TTL_MS })).resolves.toEqual({
      push: PUSH,
      checkedAt: NOW + TTL_MS,
    });
  });
});

describe("cacheStore", () => {
  function fakeCache() {
    const entries = new Map<string, string>();
    return {
      entries,
      cache: {
        match: async (key: string) => {
          const body = entries.get(key);
          return body === undefined ? undefined : new Response(body);
        },
        put: async (key: string, response: Response) => {
          entries.set(key, await response.text());
        },
      } as unknown as Cache,
    };
  }

  it("reads back what it stored and prefers the newer copy", async () => {
    const { cache, entries } = fakeCache();
    const store = cacheStore(() => cache, "https://example.com/key");
    await store.put({ push: PUSH, checkedAt: NOW });
    expect(JSON.parse(entries.get("https://example.com/key") ?? "")).toEqual({
      push: PUSH,
      checkedAt: NOW,
    });
    entries.set("https://example.com/key", JSON.stringify({ push: null, checkedAt: NOW + 5 }));
    await expect(store.get()).resolves.toEqual({ push: null, checkedAt: NOW + 5 });
    entries.set("https://example.com/key", JSON.stringify({ push: PUSH, checkedAt: NOW - 5 }));
    await expect(store.get()).resolves.toEqual({ push: null, checkedAt: NOW + 5 });
  });

  it("falls back to memory without a cache", async () => {
    const store = cacheStore(() => undefined, "https://example.com/key");
    await store.put({ push: PUSH, checkedAt: NOW });
    await expect(store.get()).resolves.toEqual({ push: PUSH, checkedAt: NOW });
  });
});
