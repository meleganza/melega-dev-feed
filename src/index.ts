import widgetSource from "./client/feed.widget.js";
import { resolveConfig } from "./config";
import { GitHubError, loadGitHubSnapshot } from "./github";
import { empty, json, text } from "./http";
import { buildMockRaw } from "./mock";
import { PREVIEW_HTML } from "./preview";
import { emptySnapshot, sanitizeSnapshot, toPublicSnapshot } from "./sanitize";
import { readSnapshot, withRefreshLock, writeSnapshot } from "./store";
import { FRESH_MS, MAX_ITEMS, type Env, type Snapshot, type WorkerContext } from "./types";
import { LLMS_TXT } from "./llms";

const LIVE_CACHE = "public, max-age=60, stale-while-revalidate=120";

type Loaded = { ok: true; snapshot: Snapshot } | { ok: false };

function ageMs(snapshot: Snapshot, now: number): number {
  const time = Date.parse(snapshot.generatedAt);
  if (!Number.isFinite(time)) return Number.POSITIVE_INFINITY;
  return now - time;
}

function logRefreshFailure(err: unknown): void {
  const status = err instanceof GitHubError ? err.status : 0;
  console.error(`melega-dev-feed refresh failed (${status})`);
}

/** Fetch GitHub, sanitize, and store only the public snapshot. */
export async function refresh(env: Env, fetchImpl: typeof fetch = fetch): Promise<Snapshot> {
  const token = env.GITHUB_TOKEN;
  if (!token) return emptySnapshot(new Date());
  const cfg = resolveConfig(env);
  return withRefreshLock(env.FEED_CACHE, async () => {
    const snapshot = await loadGitHubSnapshot(token, cfg, fetchImpl, new Date());
    const safe = toPublicSnapshot(snapshot, cfg);
    await writeSnapshot(env.FEED_CACHE, safe);
    return safe;
  });
}

export async function loadSnapshot(env: Env, ctx: WorkerContext, fetchImpl: typeof fetch, mock: boolean): Promise<Loaded> {
  const cfg = resolveConfig(env);
  const now = new Date();
  if (mock) {
    return { ok: true, snapshot: sanitizeSnapshot(buildMockRaw(now), cfg, now, "mock") };
  }

  const cached = await readSnapshot(env.FEED_CACHE);
  const fresh = cached !== null && ageMs(cached, now.getTime()) < FRESH_MS;
  if (cached && fresh) {
    return { ok: true, snapshot: toPublicSnapshot(cached, cfg) };
  }

  if (!env.GITHUB_TOKEN) {
    if (cached) return { ok: true, snapshot: toPublicSnapshot({ ...cached, stale: true }, cfg) };
    return { ok: true, snapshot: emptySnapshot(now) };
  }

  if (cached) {
    ctx.waitUntil(refresh(env, fetchImpl).catch(logRefreshFailure));
    return { ok: true, snapshot: toPublicSnapshot({ ...cached, stale: true }, cfg) };
  }

  try {
    return { ok: true, snapshot: await refresh(env, fetchImpl) };
  } catch (err) {
    logRefreshFailure(err);
    return { ok: false };
  }
}

export async function handleScheduled(env: Env, fetchImpl: typeof fetch = fetch): Promise<void> {
  if (!env.GITHUB_TOKEN) return;
  try {
    await refresh(env, fetchImpl);
  } catch (err) {
    logRefreshFailure(err);
  }
}

function routePath(url: URL): string {
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) return url.pathname.slice(0, -1);
  return url.pathname;
}

function wantsMock(url: URL, env: Env): boolean {
  return env.MOCK_FEED === "true" || env.MOCK_FEED === "1" || url.searchParams.get("mock") === "1";
}

function parseLimit(url: URL): number {
  const raw = url.searchParams.get("limit");
  if (!raw) return 50;
  const value = Number(raw);
  if (!Number.isFinite(value)) return 50;
  return Math.min(MAX_ITEMS, Math.max(1, Math.floor(value)));
}

function presentFeed(snapshot: Snapshot, limit: number) {
  return {
    generatedAt: snapshot.generatedAt,
    source: snapshot.source,
    stale: snapshot.stale,
    stats: snapshot.stats,
    items: snapshot.items.slice(0, limit),
  };
}

function presentStats(snapshot: Snapshot) {
  return {
    generatedAt: snapshot.generatedAt,
    source: snapshot.source,
    stale: snapshot.stale,
    commitsToday: snapshot.stats.commitsToday,
    commits7d: snapshot.stats.commits7d,
    commits30d: snapshot.stats.commits30d,
    activeRepos30d: snapshot.stats.activeRepos30d,
    openPullRequests: snapshot.stats.openPullRequests,
  };
}

function edgeKey(request: Request): Request {
  return new Request(request.url, { method: "GET" });
}

async function fromEdgeCache(request: Request): Promise<Response | null> {
  if (typeof caches === "undefined") return null;
  try {
    const cached = await caches.default.match(edgeKey(request));
    if (!cached) return null;
    const cachedAt = Number(cached.headers.get("x-melega-cached-at"));
    if (!Number.isFinite(cachedAt) || Date.now() - cachedAt > 60_000) return null;
    return cached;
  } catch {
    return null;
  }
}

function storeEdgeCache(ctx: WorkerContext, request: Request, response: Response): void {
  if (typeof caches === "undefined" || !response.ok) return;
  const copy = response.clone();
  ctx.waitUntil(caches.default.put(edgeKey(request), copy).catch(() => undefined));
}

export async function handleRequest(
  request: Request,
  env: Env,
  ctx: WorkerContext,
  deps: { fetch?: typeof fetch } = {},
): Promise<Response> {
  if (request.method === "OPTIONS") return empty(204);
  if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "method_not_allowed" }, 405);

  const url = new URL(request.url);
  const path = routePath(url);

  if (path === "/widget.js") {
    return text(widgetSource, "application/javascript; charset=utf-8", "public, max-age=300");
  }
  if (path === "/" || path === "/preview") {
    return text(PREVIEW_HTML, "text/html; charset=utf-8", "public, max-age=60");
  }
  if (path === "/llms.txt") return text(LLMS_TXT, "text/plain; charset=utf-8", "public, max-age=3600");
  if (path === "/health") return json({ ok: true });
  if (path !== "/v1/feed" && path !== "/v1/stats") return json({ error: "not_found" }, 404);

  const cachedResponse = await fromEdgeCache(request);
  if (cachedResponse) return cachedResponse;

  const loaded = await loadSnapshot(env, ctx, deps.fetch ?? fetch, wantsMock(url, env));
  if (!loaded.ok) return json({ error: "feed_unavailable" }, 503);

  const cacheControl = loaded.snapshot.source === "unconfigured" ? "no-store" : LIVE_CACHE;
  const body = path === "/v1/stats" ? presentStats(loaded.snapshot) : presentFeed(loaded.snapshot, parseLimit(url));
  const response = json(body, 200, cacheControl);
  // Mock fixtures are not edge-cached, so a demo always renders "just now".
  if (cacheControl !== "no-store" && loaded.snapshot.source !== "mock") {
    const headers = new Headers(response.headers);
    headers.set("x-melega-cached-at", String(Date.now()));
    const cachedResponse = new Response(response.clone().body, { status: response.status, headers });
    storeEdgeCache(ctx, request, cachedResponse);
  }
  return response;
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return handleRequest(request, env, ctx);
  },
  scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): void {
    ctx.waitUntil(handleScheduled(env));
  },
};
