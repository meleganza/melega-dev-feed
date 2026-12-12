const FULL_SECRET: RegExp[] = [
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{16,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{22,}\b/g,
  /\bglpat-[A-Za-z0-9\-_]{16,}\b/g,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}/g,
  /\bsk_(?:live|test)_[A-Za-z0-9]{8,}\b/g,
  /\bsk-[A-Za-z0-9]{20,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  /https?:\/\/[^\s/@]+:[^\s/@]+@[^\s]+/gi,
  /https?:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/_-]+/gi,
  /\bBearer\s+[A-Za-z0-9\-._~+/]{12,}=*/gi,
  /\bnpm_[A-Za-z0-9]{36,}\b/g,
];

const QUERY_SECRET =
  /([?#&](?:access_token|refresh_token|id_token|token|api_key|apikey|client_secret|secret|password|auth|signature)=)[^&#\s]+/gi;

/** Keep a single line and cap length before secret redaction. */
export function firstLine(text: string, max = 200): string {
  const line = (text.split(/\r?\n/, 1)[0] ?? "").replace(/[ \t]+/g, " ").trim();
  if (line.length <= max) return line;
  return line.slice(0, max).trim();
}

/**
 * Replace tokens, credential-bearing URLs, and JWTs.
 * Ordinary https links, git SHAs, and prose are left intact.
 */
export function redactSecrets(input: string): string {
  let text = input;
  for (const pattern of FULL_SECRET) {
    pattern.lastIndex = 0;
    text = text.replace(pattern, "[redacted]");
  }
  QUERY_SECRET.lastIndex = 0;
  text = text.replace(QUERY_SECRET, "$1[redacted]");
  return text.replace(/[ \t]{2,}/g, " ").trim();
}

export function cleanText(text: string | null | undefined, max = 200): string {
  if (!text) return "";
  return redactSecrets(firstLine(text, max));
}

const LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

/** Public author label: the brand name for the account owner, otherwise a GitHub login. */
export function displayAuthor(login: string | null | undefined, githubLogin: string, displayName: string): string {
  if (!login) return displayName;
  if (login.toLowerCase() === githubLogin.toLowerCase()) return displayName;
  if (!LOGIN.test(login)) return displayName;
  return login;
}

/** Public links may only point at github.com over HTTPS, with no embedded credentials. */
export function safePublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  if (parsed.username || parsed.password) return null;
  const host = parsed.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") return null;
  for (const key of parsed.searchParams.keys()) {
    if (/token|secret|password|auth|key|signature/i.test(key)) return null;
  }
  return parsed.toString();
}

/**
 * Product website of a repository. Only the https origin and path survive:
 * no credentials, query string, fragment, IP address, or single-label host.
 */
export function safeSiteUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string" || url.length > 300) return null;
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  if (parsed.username || parsed.password || parsed.port) return null;
  const host = parsed.hostname.toLowerCase();
  if (!host.includes(".") || /^[0-9.]+$/.test(host) || host.includes(":")) return null;
  if (/(^|\.)(local|localhost|internal|lan|test)$/.test(host)) return null;
  parsed.search = "";
  parsed.hash = "";
  return parsed.toString();
}
