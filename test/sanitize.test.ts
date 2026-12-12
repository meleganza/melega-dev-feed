import { describe, expect, it } from "vitest";
import { defaultConfig, resolveConfig } from "../src/config";
import { CANARY, buildMockRaw } from "../src/mock";
import { sanitizeSnapshot, selectRepos, toPublicItem } from "../src/sanitize";
import type { FeedConfig, FeedItem, RawActivity, RepoMeta } from "../src/types";

const now = new Date("2026-12-12T15:00:00.000Z");

function snapshotFrom(raw: RawActivity, cfg: FeedConfig = defaultConfig) {
  return sanitizeSnapshot(raw, cfg, now, "mock");
}

describe("mock feed privacy", () => {
  const snapshot = snapshotFrom(buildMockRaw(now));
  const blob = JSON.stringify(snapshot);
  const privateItems = snapshot.items.filter((item) => item.private);

  it("publishes the expected activity totals", () => {
    expect(snapshot.stats).toEqual({
      commitsToday: 8,
      commits7d: 44,
      commits30d: 142,
      activeRepos30d: 18,
      openPullRequests: 4,
    });
    expect(snapshot.items.length).toBe(100);
  });

  it("never includes canary secrets, excluded repos, or commit bodies", () => {
    for (const value of Object.values(CANARY)) {
      expect(blob).not.toContain(value);
    }
    expect(blob).not.toContain("ghp_");
    expect(blob).not.toContain("feature/");
    expect(blob).not.toContain("src/");
  });

  it("keeps private items limited to name, description, count, and time", () => {
    expect(privateItems.map((item) => item.repo).sort()).toEqual(["melega-core", "treasury-ops"]);
    for (const item of privateItems) {
      expect(item.kind).toBe("private_activity");
      expect(item.title).toBeNull();
      expect(item.author).toBeNull();
      expect(item.url).toBeNull();
      expect(item.repoUrl).toBeNull();
      expect(item.count).toBe(5);
      expect(Object.keys(item).sort()).toEqual(
        ["author", "count", "id", "kind", "private", "repo", "repoDescription", "repoUrl", "siteUrl", "timestamp", "title", "url"].sort(),
      );
    }
    const core = privateItems.find((item) => item.repo === "melega-core");
    expect(core?.siteUrl).toBe("https://core.melega.example/");
    expect(privateItems.find((item) => item.repo === "treasury-ops")?.siteUrl).toBeNull();
    expect(core?.repoDescription).toBe("Internal orchestration services.");
    expect(privateItems.find((item) => item.repo === "treasury-ops")?.repoDescription).toBeNull();
    const privateBlob = JSON.stringify(privateItems);
    expect(privateBlob).not.toContain("Melega Labs");
    expect(privateBlob).not.toContain("meleganza");
    expect(privateBlob).not.toContain("CANARY");
  });

  it("shows public titles, links, and brand authors, without bodies or branches", () => {
    const settlement = snapshot.items.find((item) => item.title === "Add batched settlement for vault exits");
    expect(settlement).toMatchObject({
      kind: "commit",
      repo: "melega-protocol",
      private: false,
      author: "Melega Labs",
      repoDescription: "On-chain settlement and vault coordination.",
    });
    expect(settlement?.url).toContain("https://github.com/meleganza/melega-protocol/commit/");
    expect(settlement?.repoUrl).toBe("https://github.com/meleganza/melega-protocol");

    const runbook = snapshot.items.find((item) => item.title === "Document operator runbooks");
    expect(runbook).toMatchObject({ kind: "pull_request", author: "lab-ops", repo: "melega-protocol" });

    const release = snapshot.items.find((item) => item.kind === "release");
    expect(release).toMatchObject({ repo: "melega-contracts", title: "v0.9.4", author: "Melega Labs" });

    const rotated = snapshot.items.find((item) => item.title?.startsWith("Rotate a leaked credential"));
    expect(rotated?.title).toBe("Rotate a leaked credential [redacted] before the next publish");
  });
});

describe("repo selection", () => {
  const repos: RepoMeta[] = [
    { name: "public-ui", description: "Public", private: false, fork: false, archived: false, topics: [], htmlUrl: "", pushedAt: null },
    { name: "secret-core", description: "Internal", private: true, fork: false, archived: false, topics: [], htmlUrl: "", pushedAt: null },
    { name: "zz-promo-fork", description: "Fork", private: false, fork: true, archived: false, topics: [], htmlUrl: "", pushedAt: null },
    { name: "zz-archived-desk", description: "Old", private: false, fork: false, archived: true, topics: [], htmlUrl: "", pushedAt: null },
    { name: "zz-legacy-v0", description: "Legacy", private: false, fork: false, archived: false, topics: ["Legacy"], htmlUrl: "", pushedAt: null },
    { name: "personal-notes", description: "Notes", private: true, fork: false, archived: false, topics: [], htmlUrl: "", pushedAt: null },
  ];

  it("drops forks, archived repos, and legacy topics by default and keeps private repos", () => {
    expect(selectRepos(repos, defaultConfig).map((repo) => repo.name)).toEqual(["public-ui", "secret-core", "personal-notes"]);
  });

  it("applies a denylist and an allowlist", () => {
    const denied = selectRepos(repos, { ...defaultConfig, denylist: ["personal-notes", "MelegaNza/secret-core"] });
    expect(denied.map((repo) => repo.name)).toEqual(["public-ui"]);

    const allowed = selectRepos(repos, { ...defaultConfig, allowlist: ["public-ui", "zz-promo-fork", "zz-legacy-v0"] });
    expect(allowed.map((repo) => repo.name)).toEqual(["public-ui"]);
  });

  it("reads allow and deny lists from the environment", () => {
    const cfg = resolveConfig({ ALLOWLIST: "public-ui, secret-core", DENYLIST: "secret-core" });
    expect(selectRepos(repos, cfg).map((repo) => repo.name)).toEqual(["public-ui"]);
    expect(resolveConfig({}).displayName).toBe("Melega Labs");
    expect(resolveConfig({ DISPLAY_NAME: "Lab" }).displayName).toBe("Lab");
  });
});

describe("egress filter", () => {
  it("strips private fields even when a stored item was poisoned", () => {
    const poisoned = {
      id: "private:secret-core:2026-12-12",
      kind: "commit",
      repo: "secret-core",
      repoDescription: "Internal ghp_canarytokenvalue1234",
      repoUrl: "https://github.com/meleganza/secret-core",
      private: true,
      timestamp: now.toISOString(),
      url: "https://github.com/meleganza/secret-core/commit/abc",
      title: CANARY.prTitle,
      author: CANARY.author,
      count: 3,
      message: CANARY.privateMessage,
      branch: CANARY.branch,
      files: [CANARY.file],
    } as FeedItem;

    const clean = toPublicItem(poisoned, defaultConfig);
    const blob = JSON.stringify(clean);
    expect(clean.title).toBeNull();
    expect(clean.author).toBeNull();
    expect(clean.url).toBeNull();
    expect(clean.repoUrl).toBeNull();
    expect(clean.kind).toBe("private_activity");
    expect(clean.repoDescription).toBe("Internal [redacted]");
    expect(blob).not.toContain("CANARY");
    expect(blob).not.toContain("ghp_");
    expect(blob).not.toContain("message");
    expect(blob).not.toContain("branch");
    expect(blob).not.toContain("files");
    expect(Object.keys(clean)).not.toContain("message");
  });
});
