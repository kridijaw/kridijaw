export const TTL_MS = 10 * 60_000;
export const TIMEOUT_MS = 3_000;
const KEEP_SECONDS = 30 * 24 * 60 * 60;

export type Push = { repo: string; at: string };
export type Activity = Push | "none" | "unavailable";

export const MISSING = { none: "none lately", unavailable: "unavailable right now" };

function plural(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? "" : "s"} ago`;
}

export function timeAgo(at: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(at)) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return plural(minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return plural(hours, "hour");
  return plural(Math.floor(hours / 24), "day");
}

export function clip(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

export type Snapshot = { push: Push | null; checkedAt: number; failed?: true };

export type SnapshotStore = {
  get(): Promise<Snapshot | undefined>;
  put(snapshot: Snapshot): Promise<void>;
};

export type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

function isPush(event: unknown): event is { repo: { name: string }; created_at: string } {
  if (typeof event !== "object" || event === null) return false;
  const { type, repo, created_at } = event as Record<string, unknown>;
  return (
    type === "PushEvent" &&
    typeof created_at === "string" &&
    typeof repo === "object" &&
    repo !== null &&
    typeof (repo as Record<string, unknown>).name === "string"
  );
}

export function latestPush(events: unknown): Push | null {
  if (!Array.isArray(events)) throw new Error("GitHub events are not a list");
  const event = events.find(isPush);
  return event ? { repo: event.repo.name, at: event.created_at } : null;
}

export async function fetchLatestPush(
  fetcher: Fetch,
  user: string,
  token: string | undefined,
  timeoutMs = TIMEOUT_MS,
): Promise<Push | null> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "github-profile-worker",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetcher(
    `https://api.github.com/users/${user}/events/public?per_page=100`,
    { headers, signal: AbortSignal.timeout(timeoutMs) },
  );
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  return latestPush(await response.json());
}

export type LoadOptions = {
  store: SnapshotStore;
  fetch: Fetch;
  user: string;
  token: string | undefined;
  now: number;
  timeoutMs?: number;
};

export async function loadSnapshot(options: LoadOptions): Promise<Snapshot> {
  const { store, now } = options;
  const cached = await store.get();
  if (cached && now - cached.checkedAt < TTL_MS) return cached;
  try {
    const push = await fetchLatestPush(
      options.fetch,
      options.user,
      options.token,
      options.timeoutMs,
    );
    const fresh = { push, checkedAt: now };
    await store.put(fresh);
    return fresh;
  } catch {
    // Waits a full TTL before asking a slow or failing GitHub again, also with no good data yet.
    const kept: Snapshot =
      cached && !cached.failed
        ? { ...cached, checkedAt: now }
        : { push: null, checkedAt: now, failed: true };
    await store.put(kept);
    return kept;
  }
}

function newer(a: Snapshot | undefined, b: Snapshot | undefined): Snapshot | undefined {
  if (!a) return b;
  if (!b) return a;
  return a.checkedAt >= b.checkedAt ? a : b;
}

export function cacheStore(cache: () => Cache | undefined, key: string): SnapshotStore {
  let memory: Snapshot | undefined;
  return {
    async get() {
      let stored: Snapshot | undefined;
      try {
        const response = await cache()?.match(key);
        if (response) stored = (await response.json()) as Snapshot;
      } catch {
        stored = undefined;
      }
      memory = newer(memory, stored);
      return memory;
    },
    async put(snapshot) {
      memory = snapshot;
      try {
        await cache()?.put(
          key,
          new Response(JSON.stringify(snapshot), {
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": `max-age=${KEEP_SECONDS}`,
            },
          }),
        );
      } catch {
        // Memory still holds it.
      }
    },
  };
}
