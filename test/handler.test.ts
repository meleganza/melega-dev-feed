import { afterEach, describe, expect, it, vi } from "vitest";
import { handleRequest, handleScheduled } from "../src/index";
import { CANARY } from "../src/mock";
import { resetSnapshotMemory } from "../src/store";
import type { Env, FeedCache, WorkerContext } from "../src/types";

class MemoryKV implements FeedCache {
  readonly store = new Map<string, string>();

  async get(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  async put(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }
}

function context(): { ctx: WorkerContext; pending: Promise<unknown>[] } {
  const pending: Promise<unknown>[] = [];
  return {
    pending,
    ctx: {
      waitUntil(promise) {
        pending.push(promise);
      },
    },
  };
}

function request(path: string, method = "GET"): Request {
  return new Request(`https://feed.melega.ai${path}`, { method });
}

afterEach(() => {
  resetSnapshotMemory();
  vi.restoreAllMocks();
});

describe("HTTP API", () => {
  it("answers CORS preflight and rejects unsupported methods", async () => {
    const { ctx } = context();
    const preflight = await handleRequest(request("/v1/feed", "OPTIONS"), {}, ctx);
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe("*");

    const posted = await handleRequest(request("/v1/feed", "POST"), {}, ctx);
    expect(posted.status).toBe(405);
  });

  it("serves health, the widget, and the preview page", async () => {
    const { ctx } = context();
    const health = await handleRequest(request("/health"), {}, ctx);
    expect(await health.json()).toEqual({ ok: true });

    const widget = await handleRequest(request("/widget.js"), {}, ctx);
    const source = await widget.text();
    expect(widget.headers.get("content-type")).toContain("javascript");
    expect(source).toContain("مباشر");
    expect(source).toContain("textContent");
    expect(source).not.toContain("innerHTML");
    expect(source).toContain("melega-pulse");

    const preview = await handleRequest(request("/"), {}, ctx);
    const html = await preview.text();
    expect(html).toContain("/widget.js");
    // Exactly one feed container and one language selector.
    expect(html.match(/id="melega-dev-feed"/g)).toHaveLength(1);
    expect(html.match(/class="melega-dev-feed"/g) ?? []).toHaveLength(0);
    expect(html.match(/role="listbox"/g)).toHaveLength(1);
    expect(html.match(/<li role="option"/g)).toHaveLength(8);
    for (const code of ["en", "it", "es", "fr", "de", "zh-Hans", "ar", "ur"]) {
      expect(html).toContain('data-code="' + code + '"');
    }
    for (const name of ["English", "Italiano", "Español", "Français", "Deutsch", "简体中文", "العربية", "اردو"]) {
      expect(html).toContain(name);
    }
    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain("melega.feed.locale");
    expect(html).not.toContain("innerHTML");
  });

  it("returns an empty feed when no token is configured", async () => {
    const { ctx } = context();
    const response = await handleRequest(request("/v1/feed"), {}, ctx);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body).toMatchObject({ source: "unconfigured", items: [] });
  });

  it("serves fixture data that cannot leak private canaries", async () => {
    const { ctx } = context();
    const response = await handleRequest(request("/v1/feed?mock=1&limit=100"), {}, ctx);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    const body = (await response.json()) as {
      source: string;
      stats: { commits30d: number; activeRepos30d: number; openPullRequests: number };
      items: Array<{ repo: string; private: boolean; title: string | null; author: string | null }>;
    };
    const blob = JSON.stringify(body);
    expect(body.source).toBe("mock");
    expect(body.stats.commits30d).toBe(142);
    expect(body.stats.activeRepos30d).toBe(18);
    expect(body.stats.openPullRequests).toBe(4);
    expect(body.items.some((item) => item.repo === "melega-protocol" && item.title)).toBe(true);
    for (const value of Object.values(CANARY)) expect(blob).not.toContain(value);
    for (const item of body.items.filter((entry) => entry.private)) {
      expect(item.title).toBeNull();
      expect(item.author).toBeNull();
    }

    const stats = await handleRequest(request("/v1/stats?mock=1"), {}, ctx);
    const statsBody = (await stats.json()) as { commits30d: number; openPullRequests: number };
    expect(statsBody.commits30d).toBe(142);
    expect(statsBody.openPullRequests).toBe(4);
  });

  it("clamps limit and honors the denylist", async () => {
    const { ctx } = context();
    const one = await handleRequest(request("/v1/feed?mock=1&limit=1"), {}, ctx);
    const oneBody = (await one.json()) as { items: unknown[] };
    expect(oneBody.items).toHaveLength(1);

    const huge = await handleRequest(request("/v1/feed?mock=1&limit=999"), {}, ctx);
    const hugeBody = (await huge.json()) as { items: unknown[] };
    expect(hugeBody.items).toHaveLength(100);

    const hidden = await handleRequest(request("/v1/feed?mock=1&limit=100"), { DENYLIST: "melega-core,treasury-ops" }, ctx);
    const hiddenBody = (await hidden.json()) as { items: Array<{ repo: string }> };
    expect(hiddenBody.items.some((item) => item.repo === "melega-core" || item.repo === "treasury-ops")).toBe(false);
  });

  it("ignores corrupt cache JSON", async () => {
    const kv = new MemoryKV();
    await kv.put("snapshot:v1", "{not json");
    const { ctx } = context();
    const response = await handleRequest(request("/v1/feed"), { FEED_CACHE: kv }, ctx);
    expect(response.status).toBe(200);
    const body = (await response.json()) as { source: string };
    expect(body.source).toBe("unconfigured");
  });

  it("strips a poisoned cached private item on the way out", async () => {
    const kv = new MemoryKV();
    await kv.put(
      "snapshot:v1",
      JSON.stringify({
        generatedAt: new Date().toISOString(),
        source: "github",
        stale: false,
        stats: { commitsToday: 1, commits7d: 1, commits30d: 1, activeRepos30d: 1, openPullRequests: 0 },
        items: [
          {
            id: "private:secret-core:2026-12-12",
            kind: "private_activity",
            repo: "secret-core",
            repoDescription: "Internal orchestration",
            repoUrl: "https://github.com/meleganza/secret-core",
            private: true,
            timestamp: new Date().toISOString(),
            url: "https://github.com/meleganza/secret-core/commit/abc",
            title: "CANARY_PRIVATE_MESSAGE_do_not_leak",
            author: "CANARY_AUTHOR_NAME",
            count: 2,
            branch: "feature/CANARY_BRANCH",
          },
        ],
      }),
    );
    const { ctx } = context();
    const response = await handleRequest(request("/v1/feed"), { FEED_CACHE: kv }, ctx);
    const body = (await response.json()) as { items: Array<{ title: string | null; author: string | null; url: string | null }> };
    const blob = JSON.stringify(body);
    expect(body.items[0]?.title).toBeNull();
    expect(body.items[0]?.author).toBeNull();
    expect(body.items[0]?.url).toBeNull();
    expect(blob).not.toContain("CANARY_");
    expect(blob).not.toContain("feature/");
  });

  it("refreshes from GitHub on a cold cache and stores only the sanitized snapshot", async () => {
    const kv = new MemoryKV();
    const iso = new Date().toISOString();
    const fetchImpl: typeof fetch = async (input) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url);
      if (url.pathname === "/user/repos") {
        return new Response(
          JSON.stringify([
            {
              name: "public-ui",
              private: false,
              description: "Public dashboard",
              html_url: "https://github.com/meleganza/public-ui",
              pushed_at: iso,
              topics: [],
            },
            {
              name: "secret-core",
              private: true,
              description: "Internal orchestration",
              html_url: "https://github.com/meleganza/secret-core",
              pushed_at: iso,
              topics: [],
            },
          ]),
          { status: 200, headers: { "X-RateLimit-Remaining": "4000" } },
        );
      }
      if (url.pathname.endsWith("/secret-core/commits")) {
        return new Response(
          JSON.stringify([
            {
              sha: "deadbeef",
              html_url: "https://github.com/meleganza/secret-core/commit/deadbeef",
              commit: {
                message: "CANARY_PRIVATE_MESSAGE_do_not_leak feature/CANARY_BRANCH src/CANARY_FILE.ts",
                committer: { date: iso },
              },
              author: { login: "CANARY_AUTHOR_NAME" },
            },
          ]),
          { status: 200 },
        );
      }
      if (url.pathname.endsWith("/public-ui/commits")) {
        return new Response(
          JSON.stringify([
            {
              sha: "abc123",
              html_url: "https://github.com/meleganza/public-ui/commit/abc123",
              commit: { message: "Launch the public dashboard", committer: { date: iso } },
              author: { login: "meleganza" },
            },
          ]),
          { status: 200 },
        );
      }
      if (url.pathname.endsWith("/pulls") && url.searchParams.get("state") === "all") {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (url.pathname.endsWith("/releases")) return new Response(JSON.stringify([]), { status: 200 });
      if (url.pathname.endsWith("/pulls")) {
        return new Response(JSON.stringify([{ title: "CANARY_OPEN_PR_TITLE" }]), { status: 200 });
      }
      return new Response("no", { status: 404 });
    };

    const { ctx } = context();
    const env: Env = { GITHUB_TOKEN: "github_pat_test_token", FEED_CACHE: kv };
    const response = await handleRequest(request("/v1/feed?limit=20"), env, ctx, { fetch: fetchImpl });
    const body = (await response.json()) as { source: string; items: Array<{ repo: string; title: string | null }> };
    const blob = JSON.stringify(body);
    expect(response.status).toBe(200);
    expect(body.source).toBe("github");
    expect(body.items.some((item) => item.title === "Launch the public dashboard")).toBe(true);
    expect(body.items.find((item) => item.repo === "secret-core")?.title).toBeNull();
    expect(blob).not.toContain("CANARY_");
    expect(blob).not.toContain("github_pat_test_token");

    const stored = kv.store.get("snapshot:v1") ?? "";
    expect(stored).not.toContain("CANARY_");
    expect(stored).not.toContain("github_pat_test_token");
    expect(stored).toContain("Launch the public dashboard");
  });

  it("returns a generic error when GitHub rejects the token", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const fetchImpl: typeof fetch = async () =>
      new Response(JSON.stringify({ message: "bad credentials ghp_canarytokenvalue1234" }), { status: 401 });
    const { ctx } = context();
    const response = await handleRequest(request("/v1/feed"), { GITHUB_TOKEN: "github_pat_test_token" }, ctx, { fetch: fetchImpl });
    expect(response.status).toBe(503);
    const text = await response.text();
    expect(text).toBe('{"error":"feed_unavailable"}');
    expect(text).not.toContain("ghp_");
    expect(text).not.toContain("github_pat_test_token");
  });

  it("does not throw when the cron runs without a token", async () => {
    await expect(handleScheduled({})).resolves.toBeUndefined();
  });

  it("returns 404 for unknown routes", async () => {
    const { ctx } = context();
    const response = await handleRequest(request("/v1/other"), {}, ctx);
    expect(response.status).toBe(404);
  });
});
