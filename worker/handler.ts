import { THEMES } from "../scripts/hero.ts";
import { type Fetch, loadSnapshot, type SnapshotStore } from "./activity.ts";
import { renderCard } from "./card.ts";
import { renderPet } from "./pet-card.ts";
import { renderPetPage } from "./pet-page.ts";
import { type Action, isAction, type PetState } from "./pet-state.ts";

export const USER = "kridijaw";
export const CARD_PATH = "/card/activity.svg";
export const CARD_LINK_PATH = "/card/activity";
export const LAG_PATH = "/card/lag";
export const PET_PATH = "/pet.svg";
export const PROFILE = `https://github.com/${USER}`;

export type Counter = { read(): Promise<number>; bump(): Promise<number> };
export type PetStore = { view(): Promise<PetState>; act(action: Action): Promise<PetState> };

export type Deps = {
  store: SnapshotStore;
  fetch: Fetch;
  font: string;
  token: string | undefined;
  lag: Counter;
  limit: (key: string) => Promise<boolean>;
  pet: PetStore;
  petLimit: (key: string) => Promise<boolean>;
  sheet: string;
  now: number;
  timeoutMs?: number;
};

export async function handle(request: Request, deps: Deps): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === CARD_PATH) {
    if (!readOnly(request)) return text(405, "Method not allowed", { Allow: "GET, HEAD" });
    return card(request, deps);
  }
  if (url.pathname === CARD_LINK_PATH) {
    if (!readOnly(request)) return text(405, "Method not allowed", { Allow: "GET, HEAD" });
    return cardLink(deps);
  }
  if (url.pathname === PET_PATH) {
    if (!readOnly(request)) return text(405, "Method not allowed", { Allow: "GET, HEAD" });
    const state = await deps.pet.view();
    return svg(
      request,
      renderPet({ state, theme: THEMES.dark, font: deps.font, sheet: deps.sheet }),
    );
  }
  const action = url.pathname.match(/^\/pet\/([a-z]+)$/)?.[1];
  if (action !== undefined && isAction(action)) {
    if (!readOnly(request)) return text(405, "Method not allowed", { Allow: "GET, HEAD" });
    return petAction(request, action, deps);
  }
  if (url.pathname === LAG_PATH) {
    if (request.method !== "POST") return text(405, "Method not allowed", { Allow: "POST" });
    return bumpLag(request, deps);
  }
  return text(404, "Not found");
}

async function card(request: Request, deps: Deps): Promise<Response> {
  const [snapshot, lag] = await Promise.all([
    loadSnapshot({ ...deps, user: USER }),
    deps.lag.read().catch(() => null),
  ]);
  const body = renderCard({
    activity: snapshot.failed ? "unavailable" : (snapshot.push ?? "none"),
    now: deps.now,
    theme: THEMES.dark,
    font: deps.font,
    lag,
  });
  return svg(request, body);
}

async function cardLink(deps: Deps): Promise<Response> {
  const snapshot = await loadSnapshot({ ...deps, user: USER });
  return redirect(snapshot.push ? `https://github.com/${snapshot.push.repo}` : PROFILE);
}

async function petAction(request: Request, action: Action, deps: Deps): Promise<Response> {
  const done = request.method === "GET" && (await deps.petLimit(clientKey(request)));
  if (done) await deps.pet.act(action);
  const page = renderPetPage({
    action,
    done,
    theme: THEMES.dark,
    font: deps.font,
    pet: PET_PATH,
    profile: PROFILE,
  });
  return new Response(request.method === "HEAD" ? null : page, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function redirect(location: string): Response {
  return new Response(null, {
    status: 302,
    headers: { Location: location, "Cache-Control": "no-store" },
  });
}

function readOnly(request: Request): boolean {
  return request.method === "GET" || request.method === "HEAD";
}

function clientKey(request: Request): string {
  return request.headers.get("cf-connecting-ip") ?? "unknown";
}

async function svg(request: Request, body: string): Promise<Response> {
  const etag = `"${await digest(body)}"`;
  const headers = {
    "Content-Type": "image/svg+xml",
    "Cache-Control": "max-age=0, no-cache, no-store, must-revalidate",
    ETag: etag,
  };
  if (matches(request.headers.get("If-None-Match"), etag)) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(request.method === "HEAD" ? null : body, { headers });
}

async function bumpLag(request: Request, deps: Deps): Promise<Response> {
  if (!(await deps.limit(clientKey(request)))) return text(429, "Too many requests");
  const lag = await deps.lag.bump();
  return new Response(JSON.stringify({ lag }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function matches(header: string | null, etag: string): boolean {
  if (header === null) return false;
  return header.split(",").some((tag) => {
    const value = tag.trim();
    return value === "*" || value.replace(/^W\//, "") === etag;
  });
}

async function digest(body: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body));
  return Array.from(new Uint8Array(hash).slice(0, 16), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function text(status: number, body: string, headers: Record<string, string> = {}): Response {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/plain", "Cache-Control": "no-store", ...headers },
  });
}
