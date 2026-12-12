import type { RawActivity, RepoMeta } from "./types";

/** Fake secrets used by fixtures. They must never appear in a feed response. */
export const CANARY = {
  privateMessage: "CANARY_PRIVATE_MESSAGE_do_not_leak",
  branch: "feature/CANARY_BRANCH",
  file: "src/CANARY_FILE.ts",
  author: "CANARY_AUTHOR_NAME",
  token: "ghp_canarytokenvalue1234",
  prTitle: "CANARY_PR_TITLE",
  release: "CANARY_RELEASE_NAME",
  forkMessage: "CANARY_FORK_MESSAGE",
  forkRepo: "zz-promo-fork",
  archivedRepo: "zz-archived-desk",
  archivedMessage: "CANARY_ARCHIVED_MESSAGE",
  legacyRepo: "zz-legacy-v0",
  legacyMessage: "CANARY_LEGACY_MESSAGE",
  email: "canary.private@example.com",
  userinfo: "https://deploy:CANARY_PASSWORD@ci.internal/hook",
  publicBody: "CANARY_PUBLIC_BODY",
} as const;

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

function at(now: Date, hoursAgo: number, extraMinutes = 0): string {
  return new Date(now.getTime() - hoursAgo * HOUR - extraMinutes * MINUTE).toISOString();
}

function repo(partial: RepoMeta): RepoMeta {
  return partial;
}

/**
 * Fixture activity for `?mock=1` and tests.
 * Private events deliberately contain secrets; `sanitizeSnapshot` must drop them.
 * Counts (with the same `now` passed to the sanitizer): 8 commits in 24h,
 * 44 in 7 days, 142 in 30 days, 18 active repos, 4 open PRs.
 */
export function buildMockRaw(now = new Date()): RawActivity {
  const login = "meleganza";
  const url = (name: string, suffix = ""): string => `https://github.com/${login}/${name}${suffix}`;

  const publicRepos: Array<[string, string]> = [
    ["melega-protocol", "On-chain settlement and vault coordination."],
    ["melega-web", "Public site and product shell for melega.ai."],
    ["melega-contracts", "Solidity vaults, pause guards, and deployment tooling."],
    ["melega-indexer", "Market and funding-rate indexer."],
    ["melega-mobile", "Companion app for protocol status."],
    ["melega-docs", "Integration guides and operator notes."],
    ["melega-oracle", "Published price-oracle adapters."],
    ["melega-sdk", "TypeScript SDK for the public API."],
    ["melega-cli", "Operator command line tool."],
    ["melega-status", "Public status and incident page."],
    ["melega-bridge", "Cross-chain message verification."],
    ["melega-analytics", "Public market analytics."],
    ["melega-watch", "On-chain watchlists."],
    ["melega-examples", "Example integrations."],
    ["melega-design", "Brand and interface assets."],
    ["melega-infra", "Public infrastructure templates."],
  ];

  const repos: RepoMeta[] = [
    ...publicRepos.map(([name, description]) =>
      repo({
        name,
        description,
        private: false,
        fork: false,
        archived: false,
        topics: name === "melega-protocol" ? ["protocol", "defi"] : [],
        htmlUrl: url(name),
        pushedAt: at(now, 1),
      }),
    ),
    repo({
      name: "melega-core",
      description: "Internal orchestration services.",
      private: true,
      fork: false,
      archived: false,
      topics: [],
      htmlUrl: url("melega-core"),
      homepage: "https://core.melega.example/?token=CANARY_SITE_TOKEN#CANARY_FRAGMENT",
      pushedAt: at(now, 3),
    }),
    repo({
      name: "treasury-ops",
      description: null,
      private: true,
      fork: false,
      archived: false,
      topics: [],
      htmlUrl: url("treasury-ops"),
      homepage: "http://insecure.melega.example/",
      pushedAt: at(now, 30),
    }),
    repo({
      name: CANARY.forkRepo,
      description: "Directory submission fork that must stay hidden.",
      private: false,
      fork: true,
      archived: false,
      topics: [],
      htmlUrl: url(CANARY.forkRepo),
      pushedAt: at(now, 0),
    }),
    repo({
      name: CANARY.archivedRepo,
      description: CANARY.archivedMessage,
      private: false,
      fork: false,
      archived: true,
      topics: [],
      htmlUrl: url(CANARY.archivedRepo),
      pushedAt: at(now, 0),
    }),
    repo({
      name: CANARY.legacyRepo,
      description: CANARY.legacyMessage,
      private: false,
      fork: false,
      archived: false,
      topics: ["Legacy", "protocol"],
      htmlUrl: url(CANARY.legacyRepo),
      pushedAt: at(now, 0),
    }),
  ];

  const featured: Array<[string, number, string]> = [
    ["melega-web", 1, "Ship the public activity surface"],
    ["melega-protocol", 2, `Add batched settlement for vault exits\n\n${CANARY.publicBody} stays in the commit body`],
    ["melega-cli", 5, "Print a compact protocol status line"],
    ["melega-oracle", 7, "Cache signed prices for the public endpoint"],
    ["melega-indexer", 9, "Skip duplicate block headers"],
    ["melega-mobile", 28, "Show live protocol status on the home tab"],
    ["melega-docs", 50, "Publish the integration guide"],
    ["melega-contracts", 70, "Tighten pause guards on the vault"],
    ["melega-sdk", 90, "Export vault client helpers"],
    ["melega-bridge", 110, "Document the message verification flow"],
    ["melega-protocol", 240, `Rotate a leaked credential ${CANARY.token} before the next publish`],
  ];

  const commits: RawActivity["commits"] = featured.map(([name, hours, message], index) => ({
    repo: name,
    sha: `pub${index.toString(16).padStart(6, "0")}`,
    message,
    authorLogin: "meleganza",
    committedAt: at(now, hours),
    htmlUrl: url(name, `/commit/pub${index}`),
  }));

  const background = [
    "Refresh fixture data for the public API",
    "Adjust fee rounding in the simulator",
    "Clarify the operator checklist",
    "Update the status copy",
    "Reduce noisy retry logs",
    "Pin the SDK example dependencies",
    "Add a missing changelog entry",
    "Tweak the empty state layout",
    "Fix a flaky watcher test",
    "Document the rate-limit headers",
  ];

  for (let i = 0; i < 123; i += 1) {
    const name = publicRepos[i % publicRepos.length]?.[0] ?? "melega-protocol";
    const minutesAgo = 36 * 60 + i * 312;
    commits.push({
      repo: name,
      sha: `bg${i.toString(16).padStart(6, "0")}`,
      message: background[i % background.length] ?? "Update",
      authorLogin: "meleganza",
      committedAt: new Date(now.getTime() - minutesAgo * MINUTE).toISOString(),
      htmlUrl: url(name, `/commit/bg${i}`),
    });
  }

  const privateNote = [
    CANARY.privateMessage,
    `on ${CANARY.branch}`,
    `touching ${CANARY.file}`,
    CANARY.email,
    CANARY.token,
    CANARY.userinfo,
  ].join(" ");

  for (let i = 0; i < 3; i += 1) {
    commits.push({
      repo: "melega-core",
      sha: `privcore${i}`,
      message: `${privateNote}\n\nfull diff must not be published`,
      authorLogin: CANARY.author,
      committedAt: at(now, 3, 10 + i * 15),
      htmlUrl: url("melega-core", `/commit/privcore${i}`),
    });
  }

  for (let i = 0; i < 5; i += 1) {
    commits.push({
      repo: "treasury-ops",
      sha: `privtre${i}`,
      message: `${CANARY.privateMessage} treasury entry ${i} ${CANARY.branch}`,
      authorLogin: "meleganza",
      committedAt: at(now, 30, i * 8),
      htmlUrl: url("treasury-ops", `/commit/privtre${i}`),
    });
  }

  commits.push(
    {
      repo: CANARY.forkRepo,
      sha: "forksha",
      message: CANARY.forkMessage,
      authorLogin: CANARY.author,
      committedAt: at(now, 0, 5),
      htmlUrl: url(CANARY.forkRepo, "/commit/forksha"),
    },
    {
      repo: CANARY.archivedRepo,
      sha: "archsha",
      message: CANARY.archivedMessage,
      authorLogin: CANARY.author,
      committedAt: at(now, 0, 6),
      htmlUrl: url(CANARY.archivedRepo, "/commit/archsha"),
    },
    {
      repo: CANARY.legacyRepo,
      sha: "legsha",
      message: CANARY.legacyMessage,
      authorLogin: CANARY.author,
      committedAt: at(now, 0, 7),
      htmlUrl: url(CANARY.legacyRepo, "/commit/legsha"),
    },
  );

  const pulls: RawActivity["pulls"] = [
    {
      repo: "melega-web",
      number: 48,
      title: "Refresh the market page typography",
      authorLogin: "meleganza",
      updatedAt: at(now, 8),
      htmlUrl: url("melega-web", "/pull/48"),
      state: "open",
    },
    {
      repo: "melega-protocol",
      number: 19,
      title: "Document operator runbooks",
      authorLogin: "lab-ops",
      updatedAt: at(now, 36),
      htmlUrl: url("melega-protocol", "/pull/19"),
      state: "open",
    },
    {
      repo: "melega-contracts",
      number: 77,
      title: "Propose the v0.9 pause layout",
      authorLogin: "meleganza",
      updatedAt: at(now, 60),
      htmlUrl: url("melega-contracts", "/pull/77"),
      state: "closed",
    },
    {
      repo: "melega-core",
      number: 9,
      title: CANARY.prTitle,
      authorLogin: CANARY.author,
      updatedAt: at(now, 3, 5),
      htmlUrl: url("melega-core", "/pull/9"),
      state: "open",
    },
  ];

  const releases: RawActivity["releases"] = [
    {
      repo: "melega-contracts",
      name: "v0.9.4",
      tag: "v0.9.4",
      publishedAt: at(now, 26),
      htmlUrl: url("melega-contracts", "/releases/tag/v0.9.4"),
    },
    {
      repo: "melega-core",
      name: CANARY.release,
      tag: "v9.9.9-private",
      publishedAt: at(now, 3, 8),
      htmlUrl: url("melega-core", "/releases/tag/v9.9.9-private"),
    },
  ];

  return {
    repos,
    commits,
    pulls,
    releases,
    openPullsByRepo: {
      "melega-web": 2,
      "melega-protocol": 1,
      "melega-contracts": 1,
      [CANARY.forkRepo]: 40,
      "not-a-real-repo": 15,
    },
  };
}
