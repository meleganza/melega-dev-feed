import { sanitizeSnapshot, selectRepos } from "./sanitize";
import { DAY_MS, type FeedConfig, type RawActivity, type RawCommit, type RawPull, type RawRelease, type RepoMeta, type Snapshot } from "./types";

const API = "https://api.github.com";

/**
 * Requests used to build the feed:
 *   GET /user/repos
 *   GET /repos/{owner}/{repo}/commits            (metadata only, never the per-sha detail)
 *   GET /repos/{owner}/{repo}/pulls             (public repos: titles; every included repo: open count)
 *   GET /repos/{owner}/{repo}/releases          (public repos only; release notes are ignored)
 * File contents, blobs, diffs, and commit patches are never requested.
 */
export class GitHubError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "GitHubError";
    this.status = status;
  }
}

type GhResult = {
  status: number;
  headers: Headers;
  data: unknown;
};

async function gh(fetchImpl: typeof fetch, token: string, path: string): Promise<GhResult> {
  let response: Response;
  try {
    response = await fetchImpl(`${API}${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "User-Agent": "melega-dev-feed",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });
  } catch {
    throw new GitHubError("GitHub request failed", 0);
  }

  if (response.status === 401) {
    await response.body?.cancel();
    throw new GitHubError("GitHub token was rejected", 401);
  }

  const remaining = response.headers.get("X-RateLimit-Remaining");
  if ((response.status === 403 || response.status === 429) && (remaining === "0" || response.status === 429)) {
    await response.body?.cancel();
    throw new GitHubError("GitHub rate limit exceeded", response.status);
  }

  const text = await response.text();
  if (!text) return { status: response.status, headers: response.headers, data: null };
  try {
    return { status: response.status, headers: response.headers, data: JSON.parse(text) as unknown };
  } catch {
    return { status: response.status, headers: response.headers, data: null };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const workers = Math.min(limit, items.length);
  if (workers <= 0) return results;
  await Promise.all(
    Array.from({ length: workers }, async () => {
      while (cursor < items.length) {
        const index = cursor;
        cursor += 1;
        const item = items[index];
        if (item === undefined) continue;
        results[index] = await fn(item);
      }
    }),
  );
  return results;
}

function readRepos(data: unknown, login: string): RepoMeta[] {
  if (!Array.isArray(data)) return [];
  const repos: RepoMeta[] = [];
  for (const row of data) {
    if (!isRecord(row) || typeof row.name !== "string" || !row.name) continue;
    const topics = Array.isArray(row.topics) ? row.topics.filter((topic): topic is string => typeof topic === "string") : [];
    repos.push({
      name: row.name,
      description: typeof row.description === "string" ? row.description : null,
      private: row.private === true,
      fork: row.fork === true,
      archived: row.archived === true,
      topics,
      htmlUrl: typeof row.html_url === "string" ? row.html_url : `https://github.com/${login}/${row.name}`,
      homepage: typeof row.homepage === "string" && row.homepage.trim() ? row.homepage.trim() : null,
      pushedAt: typeof row.pushed_at === "string" ? row.pushed_at : null,
    });
  }
  return repos;
}

/** Copy commit metadata only. File lists, patches, and git author names are ignored. */
function readCommits(repo: string, data: unknown): RawCommit[] {
  if (!Array.isArray(data)) return [];
  const commits: RawCommit[] = [];
  for (const row of data) {
    if (!isRecord(row) || typeof row.sha !== "string") continue;
    const commit = isRecord(row.commit) ? row.commit : null;
    const author = commit && isRecord(commit.author) ? commit.author : null;
    const committer = commit && isRecord(commit.committer) ? commit.committer : null;
    const user = isRecord(row.author) ? row.author : null;
    const committedAt =
      (typeof committer?.date === "string" && committer.date) || (typeof author?.date === "string" && author.date) || "";
    if (!committedAt) continue;
    commits.push({
      repo,
      sha: row.sha,
      message: typeof commit?.message === "string" ? commit.message.slice(0, 500) : "",
      authorLogin: typeof user?.login === "string" ? user.login : null,
      committedAt,
      htmlUrl: typeof row.html_url === "string" ? row.html_url : "",
    });
  }
  return commits;
}

/** Copy PR title and URL only. Head/base branch names and the PR body are ignored. */
function readPulls(repo: string, data: unknown): RawPull[] {
  if (!Array.isArray(data)) return [];
  const pulls: RawPull[] = [];
  for (const row of data) {
    if (!isRecord(row) || typeof row.number !== "number" || typeof row.updated_at !== "string") continue;
    const user = isRecord(row.user) ? row.user : null;
    const state = typeof row.merged_at === "string" ? "merged" : row.state === "closed" ? "closed" : "open";
    pulls.push({
      repo,
      number: row.number,
      title: typeof row.title === "string" ? row.title.slice(0, 300) : "",
      authorLogin: typeof user?.login === "string" ? user.login : null,
      updatedAt: row.updated_at,
      htmlUrl: typeof row.html_url === "string" ? row.html_url : "",
      state,
    });
  }
  return pulls;
}

/** Copy the release name and tag. The release body is ignored. */
function readReleases(repo: string, data: unknown): RawRelease[] {
  if (!Array.isArray(data)) return [];
  const releases: RawRelease[] = [];
  for (const row of data) {
    if (!isRecord(row) || row.draft === true) continue;
    if (typeof row.published_at !== "string" || typeof row.tag_name !== "string") continue;
    releases.push({
      repo,
      name: typeof row.name === "string" ? row.name.slice(0, 200) : "",
      tag: row.tag_name.slice(0, 120),
      publishedAt: row.published_at,
      htmlUrl: typeof row.html_url === "string" ? row.html_url : "",
    });
  }
  return releases;
}

async function listOwnRepos(fetchImpl: typeof fetch, token: string, login: string): Promise<RepoMeta[]> {
  const repos: RepoMeta[] = [];
  for (let page = 1; page <= 10; page += 1) {
    const { status, headers, data } = await gh(
      fetchImpl,
      token,
      `/user/repos?type=owner&per_page=100&page=${page}&sort=pushed`,
    );
    if (page === 1) {
      const remainingHeader = headers.get("X-RateLimit-Remaining");
      const remaining = remainingHeader === null ? Number.NaN : Number(remainingHeader);
      if (Number.isFinite(remaining) && remaining < 80) {
        throw new GitHubError("GitHub rate limit is too low to refresh", 403);
      }
    }
    if (status !== 200) {
      if (page === 1) throw new GitHubError("Could not list repositories", status);
      break;
    }
    const batch = readRepos(data, login);
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos;
}

async function listCommits(
  fetchImpl: typeof fetch,
  token: string,
  login: string,
  repo: string,
  since: string,
): Promise<RawCommit[]> {
  const owner = encodeURIComponent(login);
  const name = encodeURIComponent(repo);
  const collected: RawCommit[] = [];
  for (let page = 1; page <= 2; page += 1) {
    const { status, data } = await gh(
      fetchImpl,
      token,
      `/repos/${owner}/${name}/commits?since=${encodeURIComponent(since)}&per_page=100&page=${page}`,
    );
    if (status !== 200) return collected;
    const batch = readCommits(repo, data);
    collected.push(...batch);
    if (batch.length < 100) break;
  }
  return collected;
}

async function listPulls(fetchImpl: typeof fetch, token: string, login: string, repo: string): Promise<RawPull[]> {
  const { status, data } = await gh(
    fetchImpl,
    token,
    `/repos/${encodeURIComponent(login)}/${encodeURIComponent(repo)}/pulls?state=all&sort=updated&direction=desc&per_page=10`,
  );
  if (status !== 200) return [];
  return readPulls(repo, data);
}

async function listReleases(fetchImpl: typeof fetch, token: string, login: string, repo: string): Promise<RawRelease[]> {
  const { status, data } = await gh(
    fetchImpl,
    token,
    `/repos/${encodeURIComponent(login)}/${encodeURIComponent(repo)}/releases?per_page=5`,
  );
  if (status !== 200) return [];
  return readReleases(repo, data);
}

/**
 * Count open pull requests without keeping titles.
 * With per_page=1, the Link rel="last" page number is the count. The body is
 * discarded, and it is only inspected when GitHub omits Link (0 or 1 PR).
 */
async function countOpenPulls(fetchImpl: typeof fetch, token: string, login: string, repo: string): Promise<number> {
  let response: Response;
  try {
    response = await fetchImpl(
      `${API}/repos/${encodeURIComponent(login)}/${encodeURIComponent(repo)}/pulls?state=open&per_page=1`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "User-Agent": "melega-dev-feed",
          "X-GitHub-Api-Version": "2022-11-28",
        },
      },
    );
  } catch {
    return 0;
  }

  if (response.status === 401) {
    await response.body?.cancel();
    throw new GitHubError("GitHub token was rejected", 401);
  }

  const remaining = response.headers.get("X-RateLimit-Remaining");
  if ((response.status === 403 || response.status === 429) && (remaining === "0" || response.status === 429)) {
    await response.body?.cancel();
    throw new GitHubError("GitHub rate limit exceeded", response.status);
  }

  if (!response.ok) {
    await response.body?.cancel();
    return 0;
  }

  const last = response.headers.get("Link")?.match(/[&?]page=(\d+)>;\s*rel="last"/i);
  if (last?.[1]) {
    await response.body?.cancel();
    const count = Number(last[1]);
    return Number.isFinite(count) ? count : 0;
  }

  const text = await response.text();
  const trimmed = text.trim();
  if (trimmed === "[]") return 0;
  if (trimmed.startsWith("[")) return 1;
  return 0;
}

export async function collectRaw(
  token: string,
  cfg: FeedConfig,
  fetchImpl: typeof fetch,
  now = new Date(),
): Promise<RawActivity> {
  const login = cfg.githubLogin;
  const repos = await listOwnRepos(fetchImpl, token, login);
  const included = selectRepos(repos, cfg);
  const sinceMs = now.getTime() - 30 * DAY_MS;
  const since = new Date(sinceMs).toISOString();
  const active = included.filter((item) => {
    if (!item.pushedAt) return false;
    const pushed = Date.parse(item.pushedAt);
    return Number.isFinite(pushed) && pushed >= sinceMs;
  });
  const publicActive = active.filter((item) => !item.private);

  const commitGroups = await mapPool(active, 4, (item) => listCommits(fetchImpl, token, login, item.name, since));
  const pullGroups = await mapPool(publicActive, 4, (item) => listPulls(fetchImpl, token, login, item.name));
  const releaseGroups = await mapPool(publicActive, 4, (item) => listReleases(fetchImpl, token, login, item.name));
  const openCounts = await mapPool(included, 4, async (item) => {
    const count = await countOpenPulls(fetchImpl, token, login, item.name);
    return [item.name, count] as const;
  });

  return {
    repos,
    commits: commitGroups.flat(),
    pulls: pullGroups.flat(),
    releases: releaseGroups.flat(),
    openPullsByRepo: Object.fromEntries(openCounts),
  };
}

export async function loadGitHubSnapshot(
  token: string,
  cfg: FeedConfig,
  fetchImpl: typeof fetch,
  now = new Date(),
): Promise<Snapshot> {
  const raw = await collectRaw(token, cfg, fetchImpl, now);
  return sanitizeSnapshot(raw, cfg, now, "github");
}
