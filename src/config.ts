import type { Env, FeedConfig } from "./types";

/**
 * Default inclusion rules.
 *
 * Own repos are included unless they are forks, archived, tagged `legacy`,
 * or named in `denylist`. Set `allowlist` (or the ALLOWLIST var) to publish
 * only an explicit set — useful when a private repo name should not appear.
 *
 * Side projects worth hiding can be listed here, for example:
 *   denylist: ["weekend-experiment", "personal-notes"]
 */
export const defaultConfig: FeedConfig = {
  githubLogin: "meleganza",
  displayName: "Melega Labs",
  denylist: [],
  allowlist: [],
  excludeForks: true,
  excludeArchived: true,
  excludeTopics: ["legacy"],
};

function parseList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function resolveConfig(env: Pick<Env, "GITHUB_LOGIN" | "DISPLAY_NAME" | "DENYLIST" | "ALLOWLIST">): FeedConfig {
  const allowFromEnv = parseList(env.ALLOWLIST);
  const denyFromEnv = parseList(env.DENYLIST);
  return {
    ...defaultConfig,
    githubLogin: env.GITHUB_LOGIN?.trim() || defaultConfig.githubLogin,
    displayName: env.DISPLAY_NAME?.trim() || defaultConfig.displayName,
    allowlist: allowFromEnv.length > 0 ? allowFromEnv : [...defaultConfig.allowlist],
    denylist: [...defaultConfig.denylist, ...denyFromEnv],
  };
}
