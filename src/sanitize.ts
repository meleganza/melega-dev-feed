import { cleanText, displayAuthor, safePublicUrl, safeSiteUrl } from "./redact";
import { DAY_MS, MAX_ITEMS, type FeedConfig, type FeedItem, type FeedSource, type FeedStats, type RawActivity, type RawCommit, type RepoMeta, type Snapshot } from "./types";

const EMPTY_STATS: FeedStats = {
  commitsToday: 0,
  commits7d: 0,
  commits30d: 0,
  activeRepos30d: 0,
  openPullRequests: 0,
};

export function normalizeRepoKey(value: string): string {
  const trimmed = value.trim().toLowerCase();
  const slash = trimmed.lastIndexOf("/");
  return slash >= 0 ? trimmed.slice(slash + 1) : trimmed;
}

/** Forks, archived repos, `legacy` topics, and denylisted names never enter the feed. */
export function selectRepos(repos: RepoMeta[], cfg: FeedConfig): RepoMeta[] {
  const allow = new Set(cfg.allowlist.map(normalizeRepoKey));
  const deny = new Set(cfg.denylist.map(normalizeRepoKey));
  const bannedTopics = new Set(cfg.excludeTopics.map((topic) => topic.toLowerCase()));
  const useAllow = allow.size > 0;
  const selected: RepoMeta[] = [];
  const seen = new Set<string>();

  for (const repo of repos) {
    const key = repo.name.toLowerCase();
    if (!key || seen.has(key)) continue;
    if (cfg.excludeForks && repo.fork) continue;
    if (cfg.excludeArchived && repo.archived) continue;
    if (repo.topics.some((topic) => bannedTopics.has(topic.toLowerCase()))) continue;
    if (deny.has(key)) continue;
    if (useAllow && !allow.has(key)) continue;
    seen.add(key);
    selected.push(repo);
  }

  return selected;
}

function utcDay(iso: string): string | null {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return null;
  return new Date(time).toISOString().slice(0, 10);
}

function inRange(iso: string, start: number, end: number): number | null {
  const time = Date.parse(iso);
  if (!Number.isFinite(time) || time < start || time > end) return null;
  return time;
}

type PrivateBucket = {
  repo: RepoMeta;
  day: string;
  count: number;
  latest: string;
};

/**
 * Rebuild a feed item with only the fields that are allowed to leave the Worker.
 * Private items cannot carry a title, author, URL, or any extra property.
 */
export function toPublicItem(item: FeedItem, cfg: FeedConfig): FeedItem {
  const description = cleanText(item.repoDescription, 240);
  if (item.private || item.kind === "private_activity") {
    return {
      id: item.id,
      kind: "private_activity",
      repo: cleanText(item.repo, 120) || item.repo,
      repoDescription: description || null,
      repoUrl: null,
      siteUrl: safeSiteUrl(item.siteUrl),
      private: true,
      timestamp: item.timestamp,
      url: null,
      title: null,
      author: null,
      count: typeof item.count === "number" && item.count > 0 ? Math.round(item.count) : 0,
    };
  }

  const author = item.author ? cleanText(item.author, 80) : null;
  return {
    id: item.id,
    kind: item.kind,
    repo: item.repo,
    repoDescription: description || null,
    repoUrl: safePublicUrl(item.repoUrl),
    siteUrl: safeSiteUrl(item.siteUrl),
    private: false,
    timestamp: item.timestamp,
    url: safePublicUrl(item.url),
    title: cleanText(item.title, 200) || null,
    author: author || cfg.displayName,
    count: null,
  };
}

export function toPublicSnapshot(snapshot: Snapshot, cfg: FeedConfig): Snapshot {
  return {
    generatedAt: snapshot.generatedAt,
    source: snapshot.source,
    stale: Boolean(snapshot.stale),
    stats: {
      commitsToday: nonNegative(snapshot.stats?.commitsToday),
      commits7d: nonNegative(snapshot.stats?.commits7d),
      commits30d: nonNegative(snapshot.stats?.commits30d),
      activeRepos30d: nonNegative(snapshot.stats?.activeRepos30d),
      openPullRequests: nonNegative(snapshot.stats?.openPullRequests),
    },
    items: (snapshot.items ?? []).map((item) => toPublicItem(item, cfg)),
  };
}

function nonNegative(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.round(number);
}

export function emptySnapshot(now: Date): Snapshot {
  return {
    generatedAt: now.toISOString(),
    source: "unconfigured",
    stale: false,
    stats: { ...EMPTY_STATS },
    items: [],
  };
}

function publicTitle(text: string, fallback: string): string {
  return cleanText(text, 200) || fallback;
}

/**
 * Turn raw GitHub activity into the public snapshot.
 *
 * Private repositories contribute a per-day count only. Commit messages, PR
 * titles, release names, branch names, file names, and authors on those
 * events are dropped here and never copied onto the resulting items.
 */
export function sanitizeSnapshot(raw: RawActivity, cfg: FeedConfig, now: Date, source: FeedSource): Snapshot {
  const repos = selectRepos(raw.repos, cfg);
  const byName = new Map(repos.map((repo) => [repo.name.toLowerCase(), repo]));
  const end = now.getTime() + 5 * 60 * 1000;
  const start30 = now.getTime() - 30 * DAY_MS;
  const start7 = now.getTime() - 7 * DAY_MS;
  const start1 = now.getTime() - DAY_MS;

  let commitsToday = 0;
  let commits7d = 0;
  let commits30d = 0;
  const active = new Set<string>();
  const publicItems: FeedItem[] = [];
  const privateBuckets = new Map<string, PrivateBucket>();

  const addPrivate = (repo: RepoMeta, iso: string) => {
    const day = utcDay(iso);
    if (!day) return;
    const key = `${repo.name.toLowerCase()}|${day}`;
    const existing = privateBuckets.get(key);
    if (!existing) {
      privateBuckets.set(key, { repo, day, count: 1, latest: iso });
      return;
    }
    existing.count += 1;
    if (Date.parse(iso) > Date.parse(existing.latest)) existing.latest = iso;
  };

  const considerCommit = (commit: RawCommit) => {
    const repo = byName.get(commit.repo.toLowerCase());
    if (!repo) return;
    const time = inRange(commit.committedAt, start30, end);
    if (time === null) return;
    commits30d += 1;
    active.add(repo.name.toLowerCase());
    if (time >= start7) commits7d += 1;
    if (time >= start1) commitsToday += 1;

    if (repo.private) {
      addPrivate(repo, commit.committedAt);
      return;
    }

    publicItems.push({
      id: `commit:${repo.name}:${commit.sha}`,
      kind: "commit",
      repo: repo.name,
      repoDescription: cleanText(repo.description, 240) || null,
      repoUrl: safePublicUrl(repo.htmlUrl),
      siteUrl: safeSiteUrl(repo.homepage),
      private: false,
      timestamp: new Date(time).toISOString(),
      url: safePublicUrl(commit.htmlUrl),
      title: publicTitle(commit.message, "Update"),
      author: displayAuthor(commit.authorLogin, cfg.githubLogin, cfg.displayName),
      count: null,
    });
  };

  for (const commit of raw.commits) considerCommit(commit);

  for (const pull of raw.pulls) {
    const repo = byName.get(pull.repo.toLowerCase());
    if (!repo) continue;
    const time = inRange(pull.updatedAt, start30, end);
    if (time === null) continue;
    if (repo.private) {
      addPrivate(repo, pull.updatedAt);
      continue;
    }
    publicItems.push({
      id: `pr:${repo.name}:${pull.number}`,
      kind: "pull_request",
      repo: repo.name,
      repoDescription: cleanText(repo.description, 240) || null,
      repoUrl: safePublicUrl(repo.htmlUrl),
      siteUrl: safeSiteUrl(repo.homepage),
      private: false,
      timestamp: new Date(time).toISOString(),
      url: safePublicUrl(pull.htmlUrl),
      title: publicTitle(pull.title, "Pull request"),
      author: displayAuthor(pull.authorLogin, cfg.githubLogin, cfg.displayName),
      count: null,
    });
  }

  for (const release of raw.releases) {
    const repo = byName.get(release.repo.toLowerCase());
    if (!repo) continue;
    const time = inRange(release.publishedAt, start30, end);
    if (time === null) continue;
    if (repo.private) {
      addPrivate(repo, release.publishedAt);
      continue;
    }
    const label = release.name || release.tag;
    publicItems.push({
      id: `release:${repo.name}:${release.tag}`,
      kind: "release",
      repo: repo.name,
      repoDescription: cleanText(repo.description, 240) || null,
      repoUrl: safePublicUrl(repo.htmlUrl),
      siteUrl: safeSiteUrl(repo.homepage),
      private: false,
      timestamp: new Date(time).toISOString(),
      url: safePublicUrl(release.htmlUrl),
      title: publicTitle(label, "Release"),
      author: cfg.displayName,
      count: null,
    });
  }

  const privateItems: FeedItem[] = [...privateBuckets.values()].map((bucket) => ({
    id: `private:${bucket.repo.name}:${bucket.day}`,
    kind: "private_activity" as const,
    repo: bucket.repo.name,
    repoDescription: cleanText(bucket.repo.description, 240) || null,
    repoUrl: null,
    siteUrl: safeSiteUrl(bucket.repo.homepage),
    private: true,
    timestamp: new Date(bucket.latest).toISOString(),
    url: null,
    title: null,
    author: null,
    count: bucket.count,
  }));

  let openPullRequests = 0;
  for (const [name, count] of Object.entries(raw.openPullsByRepo)) {
    if (!byName.has(name.toLowerCase())) continue;
    if (typeof count === "number" && Number.isFinite(count) && count > 0) {
      openPullRequests += Math.round(count);
    }
  }

  const items = [...publicItems, ...privateItems]
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, MAX_ITEMS);

  return toPublicSnapshot(
    {
      generatedAt: now.toISOString(),
      source,
      stale: false,
      stats: {
        commitsToday,
        commits7d,
        commits30d,
        activeRepos30d: active.size,
        openPullRequests,
      },
      items,
    },
    cfg,
  );
}
