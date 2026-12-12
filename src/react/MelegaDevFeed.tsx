/**
 * Melega Labs development feed.
 *
 * Copy this file into the Lovable / TanStack Start app. The only dependency is
 * React. The feed is fetched in the browser from the Worker, so the page needs
 * no GitHub token.
 *
 *   import MelegaDevFeed from "./MelegaDevFeed";
 *   <MelegaDevFeed lang="en" limit={10} />
 *
 * Theme it with the same CSS variables as the embeddable widget:
 * --melega-bg, --melega-text, --melega-muted, --melega-accent,
 * --melega-accent-2, --melega-line, --melega-live, --melega-radius,
 * --melega-font, --melega-font-ar, --melega-mono.
 */
import { useEffect, useState } from "react";

/** Same language set as melega.app. Arabic and Urdu are right-to-left. */
export type Lang = "en" | "it" | "es" | "fr" | "de" | "zh-Hans" | "ar" | "ur";
export const MELEGA_FEED_LANGS: Lang[] = ["en", "it", "es", "fr", "de", "zh-Hans", "ar", "ur"];
const RTL_LANGS = new Set<Lang>(["ar", "ur"]);

/** Map a browser or app locale ("fr-CA", "zh_CN", "AR") to a supported language. */
export function resolveLang(value: string | null | undefined): Lang {
  const raw = String(value || "en").trim().toLowerCase().replace(/_/g, "-");
  const exact = MELEGA_FEED_LANGS.find((code) => code.toLowerCase() === raw);
  if (exact) return exact;
  if (raw.startsWith("zh")) return /hant|-tw|-hk|-mo/.test(raw) ? "en" : "zh-Hans";
  return MELEGA_FEED_LANGS.find((code) => code.toLowerCase() === raw.split("-")[0]) ?? "en";
}
type Kind = "commit" | "pull_request" | "release" | "private_activity";

type FeedItem = {
  id: string;
  kind: Kind;
  repo: string;
  repoDescription: string | null;
  repoUrl: string | null;
  private: boolean;
  timestamp: string;
  url: string | null;
  title: string | null;
  author: string | null;
  count: number | null;
  /** Product website (the repo's GitHub homepage). Public information. */
  siteUrl?: string | null;
};

type FeedPayload = {
  generatedAt: string;
  source: "github" | "mock" | "unconfigured";
  stale?: boolean;
  stats: {
    commitsToday: number;
    commits7d: number;
    commits30d: number;
    activeRepos30d: number;
    openPullRequests: number;
  };
  items: FeedItem[];
};

type Copy = {
  live: string;
  updated: string;
  stats: string;
  statsOne: string;
  chip24h: string;
  chip7d: string;
  chipPr: string;
  chipPrOne: string;
  justNow: string;
  minutesAgo: string;
  hoursAgo: string;
  daysAgo: string;
  monthsAgo: string;
  oneUpdateToday: string;
  twoUpdatesToday: string;
  updatesToday: string;
  oneUpdate: string;
  twoUpdates: string;
  updates: string;
  kindCommit: string;
  kindPr: string;
  kindRelease: string;
  kindPrivate: string;
  empty: string;
  error: string;
  loading: string;
  demo: string;
  stale: string;
  visitSite: string;
};

const COPY: Record<Lang, Copy> = {
  en: {
    live: "Live",
    updated: "Updated {time}",
    stats: "{commits} commits in the last 30 days across {repos} projects",
    statsOne: "{commits} commits in the last 30 days across 1 project",
    chip24h: "{n} in 24h",
    chip7d: "{n} in 7 days",
    chipPr: "{n} open PRs",
    chipPrOne: "1 open PR",
    justNow: "just now",
    minutesAgo: "{n}m ago",
    hoursAgo: "{n}h ago",
    daysAgo: "{n}d ago",
    monthsAgo: "{n}mo ago",
    oneUpdateToday: "1 update today",
    twoUpdatesToday: "",
    updatesToday: "{n} updates today",
    oneUpdate: "1 update",
    twoUpdates: "",
    updates: "{n} updates",
    kindCommit: "Commit",
    kindPr: "Pull request",
    kindRelease: "Release",
    kindPrivate: "Private",
    empty: "No recent activity.",
    error: "Feed unavailable.",
    loading: "Loading activity…",
    demo: "Demo data",
    stale: "Refreshing…",
    visitSite: "Visit {site}",
  },
  it: {
    live: "Live",
    updated: "Aggiornato {time}",
    stats: "{commits} commit negli ultimi 30 giorni su {repos} progetti",
    statsOne: "{commits} commit negli ultimi 30 giorni su 1 progetto",
    chip24h: "{n} in 24 ore",
    chip7d: "{n} in 7 giorni",
    chipPr: "{n} PR aperti",
    chipPrOne: "1 PR aperto",
    justNow: "adesso",
    minutesAgo: "{n} min fa",
    hoursAgo: "{n} h fa",
    daysAgo: "{n} g fa",
    monthsAgo: "{n} mesi fa",
    oneUpdateToday: "1 aggiornamento oggi",
    twoUpdatesToday: "",
    updatesToday: "{n} aggiornamenti oggi",
    oneUpdate: "1 aggiornamento",
    twoUpdates: "",
    updates: "{n} aggiornamenti",
    kindCommit: "Commit",
    kindPr: "Pull request",
    kindRelease: "Release",
    kindPrivate: "Privato",
    empty: "Nessuna attività recente.",
    error: "Feed non disponibile.",
    loading: "Caricamento attività…",
    demo: "Dati demo",
    stale: "Aggiornamento…",
    visitSite: "Visita {site}",
  },
  es: {
    live: "En vivo",
    updated: "Actualizado {time}",
    stats: "{commits} commits en los últimos 30 días en {repos} proyectos",
    statsOne: "{commits} commits en los últimos 30 días en 1 proyecto",
    chip24h: "{n} en 24 h",
    chip7d: "{n} en 7 días",
    chipPr: "{n} PR abiertos",
    chipPrOne: "1 PR abierto",
    justNow: "ahora mismo",
    minutesAgo: "hace {n} min",
    hoursAgo: "hace {n} h",
    daysAgo: "hace {n} d",
    monthsAgo: "hace {n} meses",
    oneUpdateToday: "1 actualización hoy",
    twoUpdatesToday: "",
    updatesToday: "{n} actualizaciones hoy",
    oneUpdate: "1 actualización",
    twoUpdates: "",
    updates: "{n} actualizaciones",
    kindCommit: "Commit",
    kindPr: "Pull request",
    kindRelease: "Versión",
    kindPrivate: "Privado",
    empty: "Sin actividad reciente.",
    error: "Feed no disponible.",
    loading: "Cargando actividad…",
    demo: "Datos de demostración",
    stale: "Actualizando…",
    visitSite: "Visitar {site}",
  },
  fr: {
    live: "En direct",
    updated: "Mis à jour {time}",
    stats: "{commits} commits au cours des 30 derniers jours sur {repos} projets",
    statsOne: "{commits} commits au cours des 30 derniers jours sur 1 projet",
    chip24h: "{n} en 24 h",
    chip7d: "{n} en 7 jours",
    chipPr: "{n} PR ouvertes",
    chipPrOne: "1 PR ouverte",
    justNow: "à l’instant",
    minutesAgo: "il y a {n} min",
    hoursAgo: "il y a {n} h",
    daysAgo: "il y a {n} j",
    monthsAgo: "il y a {n} mois",
    oneUpdateToday: "1 mise à jour aujourd’hui",
    twoUpdatesToday: "",
    updatesToday: "{n} mises à jour aujourd’hui",
    oneUpdate: "1 mise à jour",
    twoUpdates: "",
    updates: "{n} mises à jour",
    kindCommit: "Commit",
    kindPr: "Pull request",
    kindRelease: "Version",
    kindPrivate: "Privé",
    empty: "Aucune activité récente.",
    error: "Flux indisponible.",
    loading: "Chargement de l’activité…",
    demo: "Données de démo",
    stale: "Actualisation…",
    visitSite: "Visiter {site}",
  },
  de: {
    live: "Live",
    updated: "Aktualisiert {time}",
    stats: "{commits} Commits in den letzten 30 Tagen in {repos} Projekten",
    statsOne: "{commits} Commits in den letzten 30 Tagen in 1 Projekt",
    chip24h: "{n} in 24 Std.",
    chip7d: "{n} in 7 Tagen",
    chipPr: "{n} offene PRs",
    chipPrOne: "1 offener PR",
    justNow: "gerade eben",
    minutesAgo: "vor {n} Min.",
    hoursAgo: "vor {n} Std.",
    daysAgo: "vor {n} T.",
    monthsAgo: "vor {n} Mon.",
    oneUpdateToday: "1 Update heute",
    twoUpdatesToday: "",
    updatesToday: "{n} Updates heute",
    oneUpdate: "1 Update",
    twoUpdates: "",
    updates: "{n} Updates",
    kindCommit: "Commit",
    kindPr: "Pull Request",
    kindRelease: "Release",
    kindPrivate: "Privat",
    empty: "Keine aktuelle Aktivität.",
    error: "Feed nicht verfügbar.",
    loading: "Aktivität wird geladen …",
    demo: "Demodaten",
    stale: "Wird aktualisiert …",
    visitSite: "{site} besuchen",
  },
  "zh-Hans": {
    live: "实时",
    updated: "更新于{time}",
    stats: "最近 30 天在 {repos} 个项目中共 {commits} 次提交",
    statsOne: "最近 30 天在 1 个项目中共 {commits} 次提交",
    chip24h: "24 小时内 {n} 次",
    chip7d: "7 天内 {n} 次",
    chipPr: "{n} 个待处理 PR",
    chipPrOne: "1 个待处理 PR",
    justNow: "刚刚",
    minutesAgo: "{n} 分钟前",
    hoursAgo: "{n} 小时前",
    daysAgo: "{n} 天前",
    monthsAgo: "{n} 个月前",
    oneUpdateToday: "今天 1 次更新",
    twoUpdatesToday: "",
    updatesToday: "今天 {n} 次更新",
    oneUpdate: "1 次更新",
    twoUpdates: "",
    updates: "{n} 次更新",
    kindCommit: "提交",
    kindPr: "拉取请求",
    kindRelease: "发布",
    kindPrivate: "私有",
    empty: "暂无最近动态。",
    error: "动态暂不可用。",
    loading: "正在加载动态…",
    demo: "演示数据",
    stale: "正在刷新…",
    visitSite: "访问 {site}",
  },
  ar: {
    live: "مباشر",
    updated: "آخر تحديث {time}",
    stats: "{commits} تعديلًا خلال آخر 30 يومًا عبر {repos} مشروعًا",
    statsOne: "{commits} تعديلًا خلال آخر 30 يومًا عبر مشروع واحد",
    chip24h: "{n} خلال 24 ساعة",
    chip7d: "{n} خلال 7 أيام",
    chipPr: "{n} طلبات سحب مفتوحة",
    chipPrOne: "طلب سحب مفتوح",
    justNow: "الآن",
    minutesAgo: "قبل {n} د",
    hoursAgo: "قبل {n} س",
    daysAgo: "قبل {n} ي",
    monthsAgo: "قبل {n} ش",
    oneUpdateToday: "تحديث واحد اليوم",
    twoUpdatesToday: "تحديثان اليوم",
    updatesToday: "{n} تحديثات اليوم",
    oneUpdate: "تحديث واحد",
    twoUpdates: "تحديثان",
    updates: "{n} تحديثات",
    kindCommit: "تعديل",
    kindPr: "طلب سحب",
    kindRelease: "إصدار",
    kindPrivate: "خاص",
    empty: "لا يوجد نشاط حديث.",
    error: "التعذّر على عرض النشاط.",
    loading: "جارٍ تحميل النشاط…",
    demo: "بيانات تجريبية",
    stale: "جارٍ التحديث…",
    visitSite: "زيارة {site}",
  },
  ur: {
    live: "براہِ راست",
    updated: "آخری اپ ڈیٹ {time}",
    stats: "پچھلے 30 دنوں میں {repos} منصوبوں میں {commits} کمٹس",
    statsOne: "پچھلے 30 دنوں میں 1 منصوبے میں {commits} کمٹس",
    chip24h: "24 گھنٹوں میں {n}",
    chip7d: "7 دنوں میں {n}",
    chipPr: "{n} کھلے PR",
    chipPrOne: "1 کھلا PR",
    justNow: "ابھی",
    minutesAgo: "{n} منٹ پہلے",
    hoursAgo: "{n} گھنٹے پہلے",
    daysAgo: "{n} دن پہلے",
    monthsAgo: "{n} ماہ پہلے",
    oneUpdateToday: "آج 1 اپ ڈیٹ",
    twoUpdatesToday: "",
    updatesToday: "آج {n} اپ ڈیٹس",
    oneUpdate: "1 اپ ڈیٹ",
    twoUpdates: "",
    updates: "{n} اپ ڈیٹس",
    kindCommit: "کمٹ",
    kindPr: "پل ریکویسٹ",
    kindRelease: "ریلیز",
    kindPrivate: "نجی",
    empty: "حالیہ سرگرمی موجود نہیں۔",
    error: "فیڈ دستیاب نہیں۔",
    loading: "سرگرمی لوڈ ہو رہی ہے…",
    demo: "ڈیمو ڈیٹا",
    stale: "تازہ کیا جا رہا ہے…",
    visitSite: "{site} ملاحظہ کریں",
  },
};

const CSS = `
.mfeed{--bg:var(--melega-bg,#0b0d12);--text:var(--melega-text,#f4f1ea);--muted:var(--melega-muted,#9aa0ae);--accent:var(--melega-accent,#e0b15a);--accent-2:var(--melega-accent-2,#f3e2bc);--line:var(--melega-line,rgba(224,177,90,.28));--line-soft:var(--melega-line-soft,rgba(255,255,255,.06));--live:var(--melega-live,#3ddc97);--radius:var(--melega-radius,18px);--font:var(--melega-font,Inter,"Segoe UI","Helvetica Neue",Arial,"Noto Sans","Liberation Sans",sans-serif);--font-ar:var(--melega-font-ar,"Noto Naskh Arabic","Noto Sans Arabic",Inter,"Segoe UI",sans-serif);--mono:var(--melega-mono,"JetBrains Mono","Cascadia Mono",ui-monospace,Menlo,Consolas,monospace);background:radial-gradient(900px 280px at 0% 0%,rgba(224,177,90,.09),transparent 55%),var(--bg);color:var(--text);border:1px solid var(--line);border-radius:var(--radius);padding:1.15rem 1.15rem .35rem;font-family:var(--font);box-shadow:inset 0 1px 0 rgba(243,226,188,.35),0 22px 50px rgba(0,0,0,.28);color-scheme:dark}
.mfeed,.mfeed *{box-sizing:border-box}
.mfeed[dir="rtl"]{font-family:var(--font-ar)}
.mfeed-top{display:flex;align-items:center;justify-content:space-between;gap:.75rem}
.mfeed-brand{display:flex;align-items:center;gap:.5rem}
.mfeed-pulse{width:8px;height:8px;border-radius:999px;background:var(--live);flex:none;animation:mfeed-pulse 2.2s ease-in-out infinite}
@keyframes mfeed-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.82)}}
@media (prefers-reduced-motion:reduce){.mfeed-pulse{animation:none}}
.mfeed-live{font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--live)}
.mfeed[dir="rtl"] .mfeed-live,.mfeed[dir="rtl"] .mfeed-kind{letter-spacing:0;text-transform:none}
.mfeed[dir="rtl"] .mfeed-kind{font-size:12px}
.mfeed-updated{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
.mfeed-stats{margin:.8rem 0 0;font-size:1.05rem;line-height:1.45;font-weight:560;letter-spacing:-.015em}
.mfeed-chips{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.75rem}
.mfeed-chip{border:1px solid var(--line);background:rgba(224,177,90,.06);color:var(--accent-2);border-radius:999px;padding:.22rem .62rem;font-size:12px;font-variant-numeric:tabular-nums}
.mfeed-chip.demo{border-color:transparent;background:rgba(61,220,151,.12);color:var(--live)}
.mfeed-list{list-style:none;margin:.35rem 0 0;padding:0}
.mfeed-item{display:grid;grid-template-columns:4.6rem minmax(0,1fr);gap:.35rem .9rem;padding:.85rem .35rem;border-top:1px solid var(--line-soft);border-radius:12px}
.mfeed-when{font-family:var(--mono);font-size:11.5px;color:var(--muted);font-variant-numeric:tabular-nums;padding-top:.15rem}
.mfeed-repo-row{display:flex;align-items:baseline;justify-content:space-between;gap:.75rem}
.mfeed-repo{font-family:var(--mono);font-size:12.5px;font-weight:600;color:var(--accent-2);text-decoration:none;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mfeed-kind{flex:none;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.mfeed-title{margin:.28rem 0 0;font-size:14.5px;line-height:1.45;color:var(--text);overflow-wrap:anywhere}
.mfeed-repo,.mfeed-title,.mfeed-desc,.mfeed-who{unicode-bidi:plaintext}
.mfeed[dir="rtl"] .mfeed-repo,.mfeed[dir="rtl"] .mfeed-title,.mfeed[dir="rtl"] .mfeed-desc,.mfeed[dir="rtl"] .mfeed-who{text-align:right}
.mfeed-title a{color:inherit;text-decoration:none}
.mfeed-title a:hover,.mfeed-repo:hover{color:var(--accent)}
.mfeed-site{margin:.3rem 0 0;font-size:12px}
.mfeed-site a{color:var(--accent);text-decoration:none;unicode-bidi:plaintext}
.mfeed-site a:hover{text-decoration:underline}
.mfeed-who,.mfeed-desc{margin:.22rem 0 0;font-size:12.5px;line-height:1.4;color:var(--muted)}
.mfeed-status{margin:.85rem .2rem 1rem;color:var(--muted);font-size:14px}
.mfeed a:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}
`;

export type MelegaDevFeedProps = {
  /** Worker origin. Defaults to the production feed host. */
  apiBase?: string;
  lang?: Lang;
  limit?: number;
  /** Request fixture data. The card shows a demo badge. */
  mock?: boolean;
  className?: string;
};

function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    const value = vars[key];
    if (typeof value === "number") return String(Math.round(value));
    return value == null ? "" : String(value);
  });
}

function safeHref(href: string | null): string | null {
  if (!href) return null;
  try {
    const url = new URL(href);
    if (url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    if (host !== "github.com" && host !== "www.github.com") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function safeSite(href: string | null | undefined): { href: string; label: string } | null {
  if (!href) return null;
  try {
    const url = new URL(href);
    if (url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    if (!host.includes(".")) return null;
    url.search = "";
    url.hash = "";
    return { href: url.toString(), label: host.replace(/^www\./, "") };
  } catch {
    return null;
  }
}

function relative(iso: string, copy: Copy, now: number): string {
  const delta = now - Date.parse(iso);
  if (!Number.isFinite(delta)) return "";
  if (delta < 60000) return copy.justNow;
  const minutes = Math.floor(delta / 60000);
  if (minutes < 60) return fill(copy.minutesAgo, { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return fill(copy.hoursAgo, { n: hours });
  const days = Math.floor(hours / 24);
  if (days < 30) return fill(copy.daysAgo, { n: days });
  return fill(copy.monthsAgo, { n: Math.max(1, Math.floor(days / 30)) });
}

function isSameDay(iso: string, now: number): boolean {
  const date = new Date(iso);
  const current = new Date(now);
  if (Number.isNaN(date.getTime())) return false;
  return date.getFullYear() === current.getFullYear() && date.getMonth() === current.getMonth() && date.getDate() === current.getDate();
}

function updatesText(copy: Copy, count: number, today: boolean): string {
  if (count === 1) return today ? copy.oneUpdateToday : copy.oneUpdate;
  if (count === 2) {
    const dual = today ? copy.twoUpdatesToday : copy.twoUpdates;
    if (dual) return dual;
  }
  return fill(today ? copy.updatesToday : copy.updates, { n: count });
}

function kindLabel(copy: Copy, kind: Kind): string {
  if (kind === "pull_request") return copy.kindPr;
  if (kind === "release") return copy.kindRelease;
  if (kind === "private_activity") return copy.kindPrivate;
  return copy.kindCommit;
}

export function MelegaDevFeed({
  apiBase = "https://feed.melega.ai",
  lang = "en",
  limit = 10,
  mock = false,
  className,
}: MelegaDevFeedProps) {
  const copy = COPY[lang] ?? COPY.en;
  const dir = RTL_LANGS.has(lang) ? "rtl" : "ltr";
  const [payload, setPayload] = useState<FeedPayload | null>(null);
  const [error, setError] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = "melega-dev-feed-styles";
    if (!document.getElementById(id)) {
      const style = document.createElement("style");
      style.id = id;
      style.textContent = CSS;
      document.head.appendChild(style);
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const bounded = Math.max(1, Math.min(100, Math.floor(limit)));

    const load = () => {
      const endpoint = new URL("/v1/feed", apiBase);
      endpoint.searchParams.set("limit", String(bounded));
      if (mock) endpoint.searchParams.set("mock", "1");
      fetch(endpoint.toString(), {
        headers: { Accept: "application/json" },
        credentials: "omit",
        signal: controller.signal,
      })
        .then((response) => {
          if (!response.ok) throw new Error("status");
          return response.json() as Promise<FeedPayload>;
        })
        .then((next) => {
          if (!next || !next.stats || !Array.isArray(next.items)) throw new Error("shape");
          setPayload(next);
          setError(false);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") return;
          setPayload((current) => {
            if (!current) setError(true);
            return current;
          });
        });
    };

    load();
    const poll = window.setInterval(load, 5 * 60 * 1000);
    return () => {
      controller.abort();
      window.clearInterval(poll);
    };
  }, [apiBase, limit, mock]);

  const rootClass = className ? `mfeed ${className}` : "mfeed";

  if (!payload) {
    return (
      <section className={rootClass} dir={dir} lang={lang}>
        <div className="mfeed-top">
          <div className="mfeed-brand">
            <span className="mfeed-pulse" aria-hidden="true" />
            <span className="mfeed-live">{copy.live}</span>
          </div>
        </div>
        <p className="mfeed-status">{error ? copy.error : copy.loading}</p>
      </section>
    );
  }

  const repos = payload.stats.activeRepos30d || 0;
  let lastRepo = "";

  return (
    <section className={rootClass} dir={dir} lang={lang}>
      <div className="mfeed-top">
        <div className="mfeed-brand">
          <span className="mfeed-pulse" aria-hidden="true" />
          <span className="mfeed-live">{copy.live}</span>
        </div>
        <span className="mfeed-updated">
          {payload.stale ? copy.stale : fill(copy.updated, { time: relative(payload.generatedAt, copy, now) })}
        </span>
      </div>
      <p className="mfeed-stats">
        {fill(repos === 1 ? copy.statsOne : copy.stats, {
          commits: payload.stats.commits30d || 0,
          repos,
        })}
      </p>
      <div className="mfeed-chips">
        <span className="mfeed-chip">{fill(copy.chip24h, { n: payload.stats.commitsToday || 0 })}</span>
        <span className="mfeed-chip">{fill(copy.chip7d, { n: payload.stats.commits7d || 0 })}</span>
        <span className="mfeed-chip">
          {payload.stats.openPullRequests === 1
            ? copy.chipPrOne
            : fill(copy.chipPr, { n: payload.stats.openPullRequests || 0 })}
        </span>
        {payload.source === "mock" ? <span className="mfeed-chip demo">{copy.demo}</span> : null}
      </div>
      {payload.items.length === 0 ? (
        <p className="mfeed-status">{copy.empty}</p>
      ) : (
        <ol className="mfeed-list">
          {payload.items.map((item) => {
            const showDesc = Boolean(item.repoDescription) && item.repo !== lastRepo;
            lastRepo = item.repo;
            const repoHref = item.private ? null : safeHref(item.repoUrl);
            const itemHref = item.private ? null : safeHref(item.url);
            const site = showDesc ? safeSite(item.siteUrl) : null;
            const title = item.private
              ? updatesText(copy, item.count || 0, isSameDay(item.timestamp, now))
              : item.title || "";
            return (
              <li className="mfeed-item" key={item.id}>
                <time className="mfeed-when" dateTime={item.timestamp}>
                  {relative(item.timestamp, copy, now)}
                </time>
                <div>
                  <div className="mfeed-repo-row">
                    {repoHref ? (
                      <a className="mfeed-repo" dir="auto" href={repoHref} target="_blank" rel="noopener noreferrer">
                        {item.repo}
                      </a>
                    ) : (
                      <span className="mfeed-repo" dir="auto">
                        {item.repo}
                      </span>
                    )}
                    <span className="mfeed-kind">{kindLabel(copy, item.kind)}</span>
                  </div>
                  <p className="mfeed-title" dir="auto">
                    {itemHref ? (
                      <a href={itemHref} target="_blank" rel="noopener noreferrer">
                        {title}
                      </a>
                    ) : (
                      title
                    )}
                  </p>
                  {showDesc ? (
                    <p className="mfeed-desc" dir="auto">
                      {item.repoDescription}
                    </p>
                  ) : null}
                  {site ? (
                    <p className="mfeed-site">
                      <a
                        href={site.href}
                        dir="ltr"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={fill(copy.visitSite, { site: site.label })}
                      >
                        {site.label} ↗
                      </a>
                    </p>
                  ) : null}
                  {!item.private && item.author ? (
                    <p className="mfeed-who" dir="auto">
                      {item.author}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export default MelegaDevFeed;
