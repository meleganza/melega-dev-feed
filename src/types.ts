export type FeedKind = "commit" | "pull_request" | "release" | "private_activity";

export type FeedSource = "github" | "mock" | "unconfigured";

/** Repository metadata from GitHub. Descriptions may be shown; nothing else private is. */
export type RepoMeta = {
  name: string;
  description: string | null;
  private: boolean;
  fork: boolean;
  archived: boolean;
  topics: string[];
  htmlUrl: string;
  /** The repo's GitHub homepage field (product website). Public information. */
  homepage?: string | null;
  pushedAt: string | null;
};

export type RawCommit = {
  repo: string;
  sha: string;
  message: string;
  authorLogin: string | null;
  committedAt: string;
  htmlUrl: string;
};

export type RawPull = {
  repo: string;
  number: number;
  title: string;
  authorLogin: string | null;
  updatedAt: string;
  htmlUrl: string;
  state: "open" | "closed" | "merged";
};

export type RawRelease = {
  repo: string;
  name: string;
  tag: string;
  publishedAt: string;
  htmlUrl: string;
};

/** Untrusted activity assembled before the sanitizer. Never cache or return this. */
export type RawActivity = {
  repos: RepoMeta[];
  commits: RawCommit[];
  pulls: RawPull[];
  releases: RawRelease[];
  /** Open PR totals keyed by repo name. Titles are not included. */
  openPullsByRepo: Record<string, number>;
};

export type FeedItem = {
  id: string;
  kind: FeedKind;
  repo: string;
  repoDescription: string | null;
  repoUrl: string | null;
  private: boolean;
  timestamp: string;
  url: string | null;
  title: string | null;
  author: string | null;
  count: number | null;
  /** Product website from the repo homepage. Allowed for private repos too: it is public. */
  siteUrl?: string | null;
};

export type FeedStats = {
  commitsToday: number;
  commits7d: number;
  commits30d: number;
  activeRepos30d: number;
  openPullRequests: number;
};

export type Snapshot = {
  generatedAt: string;
  source: FeedSource;
  stale: boolean;
  stats: FeedStats;
  items: FeedItem[];
};

export type FeedConfig = {
  githubLogin: string;
  displayName: string;
  /** Hide these repos completely. Matched on the repo name, case-insensitive. */
  denylist: string[];
  /**
   * When non-empty, only these own repos are included (still subject to fork,
   * archived, topic, and denylist rules).
   */
  allowlist: string[];
  excludeForks: boolean;
  excludeArchived: boolean;
  excludeTopics: string[];
};

export interface FeedCache {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface Env {
  GITHUB_TOKEN?: string;
  GITHUB_LOGIN?: string;
  DISPLAY_NAME?: string;
  /** Comma-separated repo names merged into the code denylist. */
  DENYLIST?: string;
  /** Comma-separated repo names. When non-empty, replaces the code allowlist. */
  ALLOWLIST?: string;
  /** Set to "true" to force fixture data even when a token is configured. */
  MOCK_FEED?: string;
  FEED_CACHE?: FeedCache;
}

export type WorkerContext = {
  waitUntil(promise: Promise<unknown>): void;
};

export const DAY_MS = 24 * 60 * 60 * 1000;
export const FRESH_MS = 10 * 60 * 1000;
export const MAX_ITEMS = 100;
