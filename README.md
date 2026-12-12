# Melega Labs development feed

Public, sanitized activity from the GitHub account [`meleganza`](https://github.com/meleganza), served by a Cloudflare Worker and embedded on [melega.ai](https://melega.ai) and [marcomelega.com](https://marcomelega.com).

Visitors see a live thread of commits, pull requests, and releases. Private repositories still register as activity, but only as a count. Forks used for directory submissions, archived repositories, and anything tagged `legacy` are left out.

![English development feed](docs/widget-en.png)

![Arabic development feed](docs/widget-ar.png)

The screenshots above are the embeddable widget rendering fixture data (`/?mock=1`), in English and Arabic. Arabic is laid out right to left.

## Privacy model

The Worker holds a fine-grained read-only token. The token can see private commit messages. Those messages are dropped before anything is cached or returned. Two layers enforce that:

1. **Builder.** `sanitizeSnapshot` turns private events into one card per repository per UTC day: repo name, the GitHub description, an update count, and the latest timestamp. It does not copy the message, pull request title, release name, author, branch, file list, or URL.
2. **Egress filter.** Every KV write and every HTTP response is rebuilt with `toPublicSnapshot`. A private item only has `id`, `kind`, `repo`, `repoDescription`, `repoUrl` (always `null`), `private`, `timestamp`, `url` (always `null`), `title` (always `null`), `author` (always `null`), and `count`. Extra fields on a poisoned cache entry are discarded. Public text is passed through the secret redactor again.

| | Public own repo | Private own repo | Fork, archived, or topic `legacy` |
| --- | --- | --- | --- |
| Included | Yes | Yes, unless denylisted | No |
| Repo name | Yes | Yes | No |
| Description | Yes | Yes, secret-redacted | No |
| Link | Commit, PR, or release on github.com | No | No |
| Commit message | First line only, secret-redacted | No | No |
| PR title / release name | Yes, secret-redacted | No | No |
| Author | "Melega Labs" for `meleganza`, otherwise the GitHub login | No | No |
| Activity | One card per event | "3 updates today" plus the last activity time | No |

What is published for a private repo is the **name** and the **description**. Denylist any repository whose name or description should not appear on a public website (client work, side projects, anything sensitive). Descriptions are also run through the secret redactor, but that only catches tokens, not prose.

Public commit messages keep the first line only. The redactor replaces GitHub tokens (`ghp_`, `github_pat_`, and the other `gh*` prefixes), GitLab and Slack tokens, AWS access-key IDs, JWTs, bearer tokens, npm tokens, PEM private keys, URLs with embedded passwords, and `token` / `api_key` / `secret` query values.

The Worker never requests file contents, blobs, trees, or the per-commit detail endpoint (that response includes the file list). Private pull request titles are never requested. Open pull requests are counted with `per_page=1` and the `Link` header; the body of that response is discarded.

Example cards:

```json
{
  "kind": "commit",
  "repo": "melega-protocol",
  "repoDescription": "On-chain settlement and vault coordination.",
  "repoUrl": "https://github.com/meleganza/melega-protocol",
  "private": false,
  "timestamp": "2026-12-12T13:00:00.000Z",
  "url": "https://github.com/meleganza/melega-protocol/commit/abc",
  "title": "Add batched settlement for vault exits",
  "author": "Melega Labs",
  "count": null
}
```

```json
{
  "kind": "private_activity",
  "repo": "melega-core",
  "repoDescription": "Internal orchestration services.",
  "repoUrl": null,
  "private": true,
  "timestamp": "2026-12-12T12:00:00.000Z",
  "url": null,
  "title": null,
  "author": null,
  "count": 3
}
```

`GET /v1/stats` counts commits in rolling windows: the last 24 hours (`commitsToday`), 7 days, and 30 days. The counts include private commits. They do not include the message. `openPullRequests` is a number across included repositories, public and private.

## Which repositories appear

Own repositories are included by default. A repository is skipped when any of these is true:

- it is a fork (`excludeForks`, default on — this drops the directory-submission forks)
- it is archived
- it has the topic `legacy` (any case)
- its name is on the denylist

Set an allowlist to publish only named repos. The fork, archive, topic, and denylist rules still apply.

Edit the defaults in [`src/config.ts`](src/config.ts):

```ts
denylist: ["weekend-experiment", "personal-notes"],
allowlist: [], // non-empty = only these repos
```

Or set Worker variables (no redeploy of code, but a `wrangler deploy` is still required for var changes):

```jsonc
"vars": {
  "DENYLIST": "weekend-experiment,personal-notes",
  "ALLOWLIST": ""
}
```

Names are case-insensitive. `owner/repo` and `repo` both match.

## API

| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/v1/feed?limit=50` | Newest cards, max 100. Includes `stats`. |
| `GET` | `/v1/stats` | `commitsToday`, `commits7d`, `commits30d`, `activeRepos30d`, `openPullRequests` |
| `GET` | `/widget.js` | The embeddable widget |
| `GET` | `/?mock=1` | Standalone page: one feed with a language selector for all eight languages (\`?lang=xx\`, \`?mock=1\` for demo data) |
| `GET` | `/health` | `{ "ok": true }` |

Responses send `Access-Control-Allow-Origin: *`. Live JSON is cached for 60 seconds at the edge (`Cache API`) and the sanitized snapshot is refreshed every 10 minutes.

`source` is `github`, `mock`, or `unconfigured`. A deploy without `GITHUB_TOKEN` returns an empty `unconfigured` feed. It does not invent commits. `?mock=1` (or `MOCK_FEED=true`) returns fixtures and the widget shows a "Demo data" badge. Fixture events contain canary secrets; the tests assert those strings never reach the JSON.

## Create the token

Use a **fine-grained** personal access token on the user account `meleganza`. Do not use a classic token, and do not grant write access.

1. GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Resource owner: **meleganza** (the user, not an organization).
3. Repository access: **All repositories**.
4. Permissions → Repository:
   - **Metadata**: Read-only (GitHub requires this).
   - **Contents**: Read-only. This is what allows commit lists and release names. It also allows the token to read file contents; this Worker does not call that API.
   - **Pull requests**: Read-only. Public PR titles, and open-PR counts for every included repo.
5. Leave account permissions unset. No Actions, Administration, or Secrets access.
6. Set an expiration you will actually rotate (90 days is reasonable).

The token starts with `github_pat_`. Put it only in the Worker secret. Never commit it, never put it in `.dev.vars` that you commit, and never expose it to the browser (`VITE_`, `NEXT_PUBLIC_`, or the widget).

Contents read means GitHub will send private commit messages to the Worker. The sanitizer drops them before the snapshot is stored. Do not add logging of GitHub response bodies.

## Local development

```bash
npm install
npm test
cp .dev.vars.example .dev.vars   # then paste a token, or leave it unset
npx wrangler dev
```

Without a token, open [http://127.0.0.1:8787/?mock=1](http://127.0.0.1:8787/?mock=1). `/v1/feed` alone stays empty until `GITHUB_TOKEN` is set. `.dev.vars` is gitignored.

## Deploy

Do this from a machine logged into the Cloudflare account that hosts `melega.ai`. This repository does not deploy itself.

```bash
npx wrangler login
npx wrangler kv namespace create FEED_CACHE
```

Replace the placeholder `id` under `kv_namespaces` in [`wrangler.jsonc`](wrangler.jsonc) with the id that command prints. The placeholder is 32 zeros so a deploy cannot accidentally write to a real namespace.

```bash
npx wrangler secret put GITHUB_TOKEN
npx wrangler deploy
```

The cron trigger (`*/10 * * * *`) refreshes the KV snapshot. Requests serve that snapshot, and the Cache API holds each response URL for about a minute so a busy page does not multiply GitHub calls. One refresh lists repositories once, then asks for commits only from included repos pushed in the last 30 days (up to two pages of 100), pull requests and releases only for public repos, and an open-PR count per included repo. If fewer than 80 requests remain on the rate limit, the refresh aborts and the previous snapshot stays in place.

### Custom domain

`melega.ai` DNS is already on Cloudflare. In the Worker → **Settings** → **Domains & Routes** → **Add** → **Custom domain** → `feed.melega.ai`. Cloudflare will create the DNS record. No Hostinger DNS change is required for the feed itself. Do not change unrelated DNS, proxy, or firewall settings.

After the route is live, `https://feed.melega.ai/v1/feed` and `https://feed.melega.ai/widget.js` are the production URLs.

## Embed

The widget is one file, with no runtime dependencies. It renders inside a shadow root, so site CSS does not leak in. Load it from `feed.melega.ai` (do not copy `widget.js` onto the other host, or it will call the wrong API).

### marcomelega.com

Static HTML on Hostinger. Paste this where the thread should appear.

English (`/`):

```html
<div id="melega-dev-feed" data-lang="en" data-limit="10" data-api="https://feed.melega.ai"></div>
<script src="https://feed.melega.ai/widget.js" defer></script>
```

Italian (`/it/`):

```html
<div id="melega-dev-feed" data-lang="it" data-limit="10" data-api="https://feed.melega.ai"></div>
<script src="https://feed.melega.ai/widget.js" defer></script>
```

Arabic (`/ar/`). The widget sets `dir="rtl"` itself:

```html
<div id="melega-dev-feed" data-lang="ar" data-limit="10" data-api="https://feed.melega.ai"></div>
<script src="https://feed.melega.ai/widget.js" defer></script>
```

`data-limit` defaults to 10 and caps at 100. Several blocks on one page should use `class="melega-dev-feed"` instead of repeating the same id. If the site sends a Content-Security-Policy, allow `https://feed.melega.ai` in `script-src` and `connect-src`.

Override the palette on the element:

```html
<div
  id="melega-dev-feed"
  data-lang="en"
  style="--melega-accent: #e0b15a; --melega-bg: #0b0d12; --melega-live: #3ddc97;"
></div>
```

Variables: `--melega-bg`, `--melega-text`, `--melega-muted`, `--melega-accent`, `--melega-accent-2`, `--melega-line`, `--melega-line-soft`, `--melega-live`, `--melega-radius`, `--melega-font`, `--melega-font-ar`, `--melega-mono`.

The card shows a green pulse, relative times (refreshed every 30 seconds), and a header such as "142 commits in the last 30 days across 18 projects", plus chips for 24 hours, 7 days, and open pull requests. The feed is refetched every 5 minutes. Strings exist for the same eight languages as melega.app: `en`, `it`, `es`, `fr`, `de`, `zh-Hans`, `ar` and `ur` (Arabic and Urdu render right to left). `data-lang` accepts locale forms such as `fr-CA` or `zh_CN`, and the widget re-renders when `data-lang` changes, so a language selector on the host page only needs to set the attribute.

Every item also carries `siteUrl`: the repository's GitHub homepage field (a public product website), reduced to plain https with no query string. It is allowed for private repositories too and is shown as a small link under the repository description. Set the homepage on the repo to control it.

### melega.ai

The site is a Lovable / TanStack Start React app. Copy [`src/react/MelegaDevFeed.tsx`](src/react/MelegaDevFeed.tsx) into the app. It depends only on React, fetches in the browser, and injects its own stylesheet.

```tsx
import MelegaDevFeed from "./MelegaDevFeed";

export function DevelopmentSection() {
  return <MelegaDevFeed lang="en" limit={10} apiBase="https://feed.melega.ai" />;
}
```

Use `lang="it"` or `lang="ar"` the same way. `mock` requests fixture data and shows the demo badge. The same CSS variables inherit from any parent.

## Tests

```bash
npm test
npm run typecheck
```

The sanitizer tests build a fixture full of canary commit messages, branch names, file names, author names, tokens, pull request titles, and release names, then assert the JSON for private items contains none of them. A second test drives the GitHub client with a fake API, including file lists and branch fields on the raw payload, and checks both the response and the KV snapshot. A poisoned KV record with a private title is stripped again on read. Invalid cache JSON does not throw.

## License

MIT. Copyright Melega Labs.
