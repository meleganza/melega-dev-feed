import { describe, expect, it } from "vitest";
import { defaultConfig } from "../src/config";
import { GitHubError, loadGitHubSnapshot } from "../src/github";

const now = new Date("2026-12-12T15:00:00.000Z");
const iso = now.toISOString();

function response(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "X-RateLimit-Remaining": "4000",
      ...headers,
    },
  });
}

function fixtureFetch(options?: { failCommitsFor?: string }): { fetch: typeof fetch; calls: string[] } {
  const calls: string[] = [];
  const fetchImpl: typeof fetch = async (input) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url);
    const path = `${url.pathname}${url.search}`;
    calls.push(path);

    if (url.pathname === "/user/repos") {
      return response([
        {
          name: "public-ui",
          private: false,
          fork: false,
          archived: false,
          description: "Public dashboard",
          html_url: "https://github.com/meleganza/public-ui",
          pushed_at: iso,
          topics: ["product"],
        },
        {
          name: "secret-core",
          private: true,
          fork: false,
          archived: false,
          description: "Internal orchestration",
          html_url: "https://github.com/meleganza/secret-core",
          pushed_at: iso,
          topics: [],
        },
        {
          name: "zz-promo-fork",
          private: false,
          fork: true,
          archived: false,
          description: "CANARY_FORK_MESSAGE",
          html_url: "https://github.com/meleganza/zz-promo-fork",
          pushed_at: iso,
          topics: [],
        },
        {
          name: "zz-legacy-v0",
          private: false,
          fork: false,
          archived: false,
          description: "CANARY_LEGACY_MESSAGE",
          html_url: "https://github.com/meleganza/zz-legacy-v0",
          pushed_at: iso,
          topics: ["legacy"],
        },
      ]);
    }

    if (url.pathname.endsWith("/commits")) {
      const repo = url.pathname.split("/")[3] ?? "";
      if (options?.failCommitsFor === repo) return new Response("missing", { status: 404 });
      if (repo === "secret-core") {
        return response([
          {
            sha: "deadbeef",
            html_url: "https://github.com/meleganza/secret-core/commit/deadbeef",
            commit: {
              message: "CANARY_PRIVATE_MESSAGE_do_not_leak on feature/CANARY_BRANCH\n\nsrc/CANARY_FILE.ts canary.private@example.com",
              author: { name: "CANARY_AUTHOR_NAME", email: "canary.private@example.com", date: iso },
              committer: { date: iso },
            },
            author: { login: "meleganza" },
            files: [{ filename: "src/CANARY_FILE.ts" }],
          },
        ]);
      }
      return response([
        {
          sha: "abc123",
          html_url: "https://github.com/meleganza/public-ui/commit/abc123",
          commit: {
            message: "Launch the public dashboard\n\nCANARY_PUBLIC_BODY",
            author: { name: "Marco Melega", date: iso },
          },
          author: { login: "meleganza" },
        },
      ]);
    }

    if (url.pathname.endsWith("/pulls") && url.searchParams.get("state") === "all") {
      return response([
        {
          number: 4,
          title: "Refresh the market page typography",
          html_url: "https://github.com/meleganza/public-ui/pull/4",
          updated_at: iso,
          state: "open",
          user: { login: "lab-ops" },
          head: { ref: "feature/CANARY_BRANCH" },
          body: "CANARY_PR_BODY",
        },
      ]);
    }

    if (url.pathname.endsWith("/pulls") && url.searchParams.get("state") === "open") {
      return response([{ title: "CANARY_OPEN_PR_TITLE", head: { ref: "feature/CANARY_BRANCH" }, user: { login: "CANARY_AUTHOR_NAME" } }]);
    }

    if (url.pathname.endsWith("/releases")) {
      return response([
        {
          name: "v1.2.0",
          tag_name: "v1.2.0",
          published_at: iso,
          html_url: "https://github.com/meleganza/public-ui/releases/tag/v1.2.0",
          draft: false,
          body: "CANARY_RELEASE_BODY",
        },
      ]);
    }

    return new Response("not found", { status: 404 });
  };

  return { fetch: fetchImpl, calls };
}

describe("GitHub collection", () => {
  it("sanitizes private payloads and does not request excluded or private detail routes", async () => {
    const { fetch: fetchImpl, calls } = fixtureFetch();
    const snapshot = await loadGitHubSnapshot("github_pat_test_token", defaultConfig, fetchImpl, now);
    const blob = JSON.stringify(snapshot);

    expect(blob).toContain("Launch the public dashboard");
    expect(blob).toContain("Refresh the market page typography");
    expect(blob).toContain("v1.2.0");
    expect(blob).toContain("Melega Labs");
    expect(blob).toContain("lab-ops");
    expect(blob).toContain("Internal orchestration");
    expect(blob).not.toContain("Marco");
    expect(blob).not.toContain("CANARY_");
    expect(blob).not.toContain("feature/");
    expect(blob).not.toContain("src/CANARY_FILE.ts");
    expect(blob).not.toContain("canary.private@example.com");
    expect(blob).not.toContain("zz-promo-fork");
    expect(blob).not.toContain("zz-legacy-v0");

    const secret = snapshot.items.find((item) => item.repo === "secret-core");
    expect(secret).toMatchObject({
      private: true,
      kind: "private_activity",
      title: null,
      author: null,
      url: null,
      repoUrl: null,
      count: 1,
    });
    expect(snapshot.stats.openPullRequests).toBe(2);

    const joined = calls.join("\n");
    expect(joined).not.toContain("zz-promo-fork");
    expect(joined).not.toContain("zz-legacy-v0");
    expect(joined).not.toContain("/secret-core/releases");
    expect(joined).not.toContain("/secret-core/pulls?state=all");
    expect(joined).toContain("/secret-core/commits");
    expect(joined).toContain("/secret-core/pulls?state=open");
    expect(joined).not.toContain("/contents");
    expect(joined).not.toContain("/git/");
  });

  it("skips a missing repo without failing the snapshot", async () => {
    const { fetch: fetchImpl } = fixtureFetch({ failCommitsFor: "public-ui" });
    const snapshot = await loadGitHubSnapshot("github_pat_test_token", defaultConfig, fetchImpl, now);
    expect(snapshot.items.some((item) => item.repo === "public-ui" && item.kind === "commit")).toBe(false);
    expect(snapshot.items.some((item) => item.title === "Refresh the market page typography")).toBe(true);
  });

  it("stops before fetching commits when the rate limit is low", async () => {
    const calls: string[] = [];
    const fetchImpl: typeof fetch = async (input) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url);
      calls.push(url.pathname);
      return response([], 200, { "X-RateLimit-Remaining": "10" });
    };
    await expect(loadGitHubSnapshot("github_pat_test_token", defaultConfig, fetchImpl, now)).rejects.toBeInstanceOf(GitHubError);
    expect(calls).toEqual(["/user/repos"]);
  });

  it("rejects a bad token without forwarding the response body", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(JSON.stringify({ message: "bad token ghp_canarytokenvalue1234" }), { status: 401 });
    await expect(loadGitHubSnapshot("github_pat_test_token", defaultConfig, fetchImpl, now)).rejects.toMatchObject({
      status: 401,
      message: "GitHub token was rejected",
    });
  });
});
