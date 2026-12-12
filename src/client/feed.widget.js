/**
 * Melega Labs development feed widget.
 * No dependencies. Served by the Worker at /widget.js.
 *
 * <div id="melega-dev-feed" data-lang="en" data-limit="10"></div>
 * <script src="https://feed.melega.ai/widget.js" defer></script>
 *
 * Customize on the host element with --melega-bg, --melega-text, --melega-muted,
 * --melega-accent, --melega-accent-2, --melega-line, --melega-live,
 * --melega-radius, --melega-font, --melega-font-ar, --melega-mono.
 */
(function () {
  var I18N = {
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

  // Same language set as melega.app. Arabic and Urdu are right-to-left.
  var RTL = { ar: true, ur: true };
  var LOWER = {};
  Object.keys(I18N).forEach(function (code) {
    LOWER[code.toLowerCase()] = code;
  });

  function resolveLang(value) {
    var raw = String(value || "en").trim().toLowerCase().replace(/_/g, "-");
    if (LOWER[raw]) return LOWER[raw];
    if (raw.indexOf("zh") === 0) return /hant|-tw|-hk|-mo/.test(raw) ? "en" : "zh-Hans";
    return LOWER[raw.split("-")[0]] || "en";
  }

  var CSS = [
    ":host{display:block;color-scheme:dark}",
    ".wrap{--bg:var(--melega-bg,#0b0d12);--text:var(--melega-text,#f4f1ea);--muted:var(--melega-muted,#9aa0ae);--accent:var(--melega-accent,#e0b15a);--accent-2:var(--melega-accent-2,#f3e2bc);--line:var(--melega-line,rgba(224,177,90,.28));--line-soft:var(--melega-line-soft,rgba(255,255,255,.06));--live:var(--melega-live,#3ddc97);--radius:var(--melega-radius,18px);--font:var(--melega-font,Inter,'Segoe UI','Helvetica Neue',Arial,'Noto Sans','Liberation Sans',sans-serif);--font-ar:var(--melega-font-ar,'Noto Naskh Arabic','Noto Sans Arabic',Inter,'Segoe UI',sans-serif);--mono:var(--melega-mono,'JetBrains Mono','Cascadia Mono',ui-monospace,Menlo,Consolas,monospace);background:radial-gradient(900px 280px at 0% 0%,rgba(224,177,90,.09),transparent 55%),var(--bg);color:var(--text);border:1px solid var(--line);border-radius:var(--radius);padding:1.15rem 1.15rem .35rem;font-family:var(--font);box-shadow:inset 0 1px 0 rgba(243,226,188,.35),0 22px 50px rgba(0,0,0,.28)}",
    ".wrap,.wrap *{box-sizing:border-box}",
    ".wrap[dir=rtl]{font-family:var(--font-ar)}",
    ".topline{display:flex;align-items:center;justify-content:space-between;gap:.75rem}",
    ".brand{display:flex;align-items:center;gap:.5rem}",
    ".pulse{width:8px;height:8px;border-radius:999px;background:var(--live);flex:none;animation:melega-pulse 2.2s ease-in-out infinite}",
    "@keyframes melega-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.82)}}",
    "@media (prefers-reduced-motion:reduce){.pulse{animation:none}}",
    ".live{font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--live)}",
    ".wrap[dir=rtl] .live,.wrap[dir=rtl] .kind{letter-spacing:0;text-transform:none}",
    ".wrap[dir=rtl] .kind{font-size:12px}",
    ".updated{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}",
    ".stats{margin:.8rem 0 0;font-size:1.05rem;line-height:1.45;font-weight:560;letter-spacing:-.015em}",
    ".chips{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.75rem}",
    ".chip{border:1px solid var(--line);background:rgba(224,177,90,.06);color:var(--accent-2);border-radius:999px;padding:.22rem .62rem;font-size:12px;font-variant-numeric:tabular-nums}",
    ".chip.demo{border-color:transparent;background:rgba(61,220,151,.12);color:var(--live)}",
    ".list{list-style:none;margin:.35rem 0 0;padding:0}",
    ".item{display:grid;grid-template-columns:4.6rem minmax(0,1fr);gap:.35rem .9rem;padding:.85rem .35rem;border-top:1px solid var(--line-soft);border-radius:12px}",
    ".item:hover{background:rgba(255,255,255,.025)}",
    ".when{font-family:var(--mono);font-size:11.5px;color:var(--muted);font-variant-numeric:tabular-nums;padding-top:.15rem}",
    ".repo-row{display:flex;align-items:baseline;justify-content:space-between;gap:.75rem}",
    ".repo{font-family:var(--mono);font-size:12.5px;font-weight:600;color:var(--accent-2);text-decoration:none;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".kind{flex:none;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}",
    ".title{margin:.28rem 0 0;font-size:14.5px;line-height:1.45;color:var(--text);overflow-wrap:anywhere}",
    ".repo,.title,.desc,.who{unicode-bidi:plaintext}",
    ".wrap[dir=rtl] .repo,.wrap[dir=rtl] .title,.wrap[dir=rtl] .desc,.wrap[dir=rtl] .who{text-align:right}",
    ".title a{color:inherit;text-decoration:none}",
    ".title a:hover,.repo:hover{color:var(--accent)}",
    ".site{margin:.3rem 0 0;font-size:12px}",
    ".site a{color:var(--accent);text-decoration:none;unicode-bidi:plaintext}",
    ".site a:hover{text-decoration:underline}",
    ".who,.desc{margin:.22rem 0 0;font-size:12.5px;line-height:1.4;color:var(--muted)}",
    ".desc{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
    ".status{margin:.85rem .2rem 1rem;color:var(--muted);font-size:14px}",
    "a:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}",
  ].join("");

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function formatNum(value) {
    var number = Number(value);
    if (!isFinite(number)) return "0";
    return String(Math.round(number));
  }

  function fill(template, vars, lang) {
    return template.replace(/\{(\w+)\}/g, function (_match, key) {
      var value = vars[key];
      if (typeof value === "number") return formatNum(value);
      return value == null ? "" : String(value);
    });
  }

  function safeHref(href) {
    if (!href) return null;
    try {
      var url = new URL(href);
      if (url.protocol !== "https:") return null;
      if (url.username || url.password) return null;
      var host = url.hostname.toLowerCase();
      if (host !== "github.com" && host !== "www.github.com") return null;
      return url.toString();
    } catch (error) {
      return null;
    }
  }

  /** Product website of a repo (its GitHub homepage). Public information only. */
  function safeSite(href) {
    if (!href || typeof href !== "string") return null;
    try {
      var url = new URL(href);
      if (url.protocol !== "https:") return null;
      if (url.username || url.password) return null;
      var host = url.hostname.toLowerCase();
      if (host.indexOf(".") < 0) return null;
      url.search = "";
      url.hash = "";
      return { href: url.toString(), label: host.replace(/^www\./, "") };
    } catch (error) {
      return null;
    }
  }

  function scriptOrigin() {
    var scripts = document.getElementsByTagName("script");
    for (var i = scripts.length - 1; i >= 0; i -= 1) {
      var src = scripts[i].getAttribute("src") || "";
      if (src.indexOf("widget.js") !== -1) {
        try {
          return new URL(src, document.baseURI).origin;
        } catch (error) {
          return location.origin;
        }
      }
    }
    return location.origin;
  }

  function relative(iso, strings, lang, now) {
    var date = new Date(iso);
    var delta = now.getTime() - date.getTime();
    if (isNaN(delta)) return "";
    if (delta < 60000) return strings.justNow;
    var minutes = Math.floor(delta / 60000);
    if (minutes < 60) return fill(strings.minutesAgo, { n: minutes }, lang);
    var hours = Math.floor(minutes / 60);
    if (hours < 24) return fill(strings.hoursAgo, { n: hours }, lang);
    var days = Math.floor(hours / 24);
    if (days < 30) return fill(strings.daysAgo, { n: days }, lang);
    return fill(strings.monthsAgo, { n: Math.max(1, Math.floor(days / 30)) }, lang);
  }

  function isSameDay(iso, now) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return false;
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
  }

  function updatesText(strings, count, today, lang) {
    if (count === 1) return today ? strings.oneUpdateToday : strings.oneUpdate;
    if (count === 2) {
      var dual = today ? strings.twoUpdatesToday : strings.twoUpdates;
      if (dual) return dual;
    }
    return fill(today ? strings.updatesToday : strings.updates, { n: count }, lang);
  }

  function kindLabel(strings, kind) {
    if (kind === "pull_request") return strings.kindPr;
    if (kind === "release") return strings.kindRelease;
    if (kind === "private_activity") return strings.kindPrivate;
    return strings.kindCommit;
  }

  function mount(element) {
    if (!element || element.getAttribute("data-melega-ready") === "1") return;
    element.setAttribute("data-melega-ready", "1");

    var lang = resolveLang(element.getAttribute("data-lang"));
    var strings = I18N[lang];
    var limit = parseInt(element.getAttribute("data-limit") || "10", 10);
    if (!isFinite(limit)) limit = 10;
    limit = Math.max(1, Math.min(100, limit));
    var mock = element.getAttribute("data-mock") === "1";
    var apiAttr = (element.getAttribute("data-api") || "").trim();
    var base = apiAttr ? apiAttr.replace(/\/$/, "") : scriptOrigin();
    var dir = RTL[lang] ? "rtl" : "ltr";
    element.lang = lang;
    element.dir = dir;

    var shadow = element.shadowRoot;
    if (!shadow) {
      try {
        shadow = element.attachShadow({ mode: "open" });
      } catch (error) {
        element.textContent = strings.error;
        return;
      }
    }

    var style = el("style");
    style.textContent = CSS;
    var wrap = el("div", "wrap");
    wrap.dir = dir;
    wrap.lang = lang;
    wrap.setAttribute("part", "card");

    var topline = el("div", "topline");
    var brand = el("div", "brand");
    var pulse = el("span", "pulse");
    pulse.setAttribute("aria-hidden", "true");
    var live = el("span", "live", strings.live);
    brand.appendChild(pulse);
    brand.appendChild(live);
    var updated = el("span", "updated");
    topline.appendChild(brand);
    topline.appendChild(updated);

    var stats = el("p", "stats");
    var chips = el("div", "chips");
    var chip24 = el("span", "chip");
    var chip7 = el("span", "chip");
    var chipPr = el("span", "chip");
    var chipDemo = el("span", "chip demo");
    chipDemo.hidden = true;
    chips.appendChild(chip24);
    chips.appendChild(chip7);
    chips.appendChild(chipPr);
    chips.appendChild(chipDemo);

    var list = el("ol", "list");
    var status = el("p", "status", strings.loading);

    wrap.appendChild(topline);
    wrap.appendChild(stats);
    wrap.appendChild(chips);
    wrap.appendChild(list);
    wrap.appendChild(status);
    shadow.appendChild(style);
    shadow.appendChild(wrap);

    var state = { payload: null, error: false, loading: true };

    function render() {
      strings = I18N[lang];
      var now = new Date();
      live.textContent = strings.live;
      var payload = state.payload;
      if (!payload) {
        stats.hidden = true;
        chips.hidden = true;
        list.hidden = true;
        status.hidden = false;
        status.textContent = state.error ? strings.error : strings.loading;
        return;
      }

      var countRepos = payload.stats.activeRepos30d || 0;
      var statsTemplate = countRepos === 1 ? strings.statsOne : strings.stats;
      stats.hidden = false;
      stats.textContent = fill(statsTemplate, { commits: payload.stats.commits30d || 0, repos: countRepos }, lang);
      chips.hidden = false;
      chip24.textContent = fill(strings.chip24h, { n: payload.stats.commitsToday || 0 }, lang);
      chip7.textContent = fill(strings.chip7d, { n: payload.stats.commits7d || 0 }, lang);
      chipPr.textContent =
        payload.stats.openPullRequests === 1
          ? strings.chipPrOne
          : fill(strings.chipPr, { n: payload.stats.openPullRequests || 0 }, lang);
      chipDemo.hidden = payload.source !== "mock";
      chipDemo.textContent = strings.demo;
      updated.textContent = payload.stale
        ? strings.stale
        : fill(strings.updated, { time: relative(payload.generatedAt, strings, lang, now) }, lang);

      var items = Array.isArray(payload.items) ? payload.items : [];
      while (list.firstChild) list.removeChild(list.firstChild);
      if (!items.length) {
        list.hidden = true;
        status.hidden = false;
        status.textContent = strings.empty;
        return;
      }

      list.hidden = false;
      status.hidden = true;
      var previousRepo = "";
      items.forEach(function (item) {
        if (!item || typeof item !== "object") return;
        var row = el("li", "item");
        var when = el("time", "when", relative(item.timestamp, strings, lang, now));
        if (item.timestamp) when.dateTime = item.timestamp;
        var body = el("div", "body");
        var repoRow = el("div", "repo-row");
        var repoHref = item.private ? null : safeHref(item.repoUrl);
        var repoName = typeof item.repo === "string" ? item.repo : "";
        var repoNode = repoHref ? el("a", "repo", repoName) : el("span", "repo", repoName);
        repoNode.dir = "auto";
        if (repoHref) {
          repoNode.href = repoHref;
          repoNode.target = "_blank";
          repoNode.rel = "noopener noreferrer";
        }
        var kind = el("span", "kind", kindLabel(strings, item.kind));
        repoRow.appendChild(repoNode);
        repoRow.appendChild(kind);

        var privateToday = item.private && isSameDay(item.timestamp, now);
        var titleText = item.private
          ? updatesText(strings, item.count || 0, privateToday, lang)
          : typeof item.title === "string"
            ? item.title
            : "";
        var title = el("p", "title");
        title.dir = "auto";
        var itemHref = item.private ? null : safeHref(item.url);
        if (itemHref && titleText) {
          var link = el("a", null, titleText);
          link.href = itemHref;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          title.appendChild(link);
        } else {
          title.textContent = titleText;
        }

        body.appendChild(repoRow);
        body.appendChild(title);
        if (item.repoDescription && item.repo !== previousRepo) {
          var desc = el("p", "desc", item.repoDescription);
          desc.dir = "auto";
          body.appendChild(desc);
        }
        var site = safeSite(item.siteUrl);
        if (site && item.repo !== previousRepo) {
          var siteRow = el("p", "site");
          var siteLink = el("a", null, site.label + " \u2197");
          siteLink.href = site.href;
          siteLink.target = "_blank";
          siteLink.rel = "noopener noreferrer";
          siteLink.dir = "ltr";
          siteLink.setAttribute("aria-label", fill(strings.visitSite, { site: site.label }, lang));
          siteRow.appendChild(siteLink);
          body.appendChild(siteRow);
        }
        if (!item.private && item.author) {
          var who = el("p", "who", item.author);
          who.dir = "auto";
          body.appendChild(who);
        }
        previousRepo = item.repo || "";
        row.appendChild(when);
        row.appendChild(body);
        list.appendChild(row);
      });
    }

    function load() {
      var endpoint;
      try {
        endpoint = new URL("/v1/feed", base);
      } catch (error) {
        state.error = !state.payload;
        state.loading = false;
        render();
        return;
      }
      endpoint.searchParams.set("limit", String(limit));
      if (mock) endpoint.searchParams.set("mock", "1");
      fetch(endpoint.toString(), { headers: { Accept: "application/json" }, credentials: "omit" })
        .then(function (response) {
          if (!response.ok) throw new Error("status");
          return response.json();
        })
        .then(function (payload) {
          if (!payload || typeof payload !== "object" || !payload.stats || !Array.isArray(payload.items)) {
            throw new Error("shape");
          }
          state.payload = payload;
          state.error = false;
          state.loading = false;
          render();
        })
        .catch(function () {
          state.error = !state.payload;
          state.loading = false;
          render();
        });
    }

    render();
    load();

    // Follow later changes of data-lang (for example a language selector on the host page).
    if (typeof MutationObserver === "function") {
      new MutationObserver(function () {
        var next = resolveLang(element.getAttribute("data-lang"));
        if (next === lang) return;
        lang = next;
        dir = RTL[lang] ? "rtl" : "ltr";
        element.lang = lang;
        element.dir = dir;
        wrap.lang = lang;
        wrap.dir = dir;
        render();
      }).observe(element, { attributes: true, attributeFilter: ["data-lang"] });
    }

    var clock = setInterval(function () {
      if (!element.isConnected) {
        clearInterval(clock);
        clearInterval(poll);
        return;
      }
      if (state.payload) render();
    }, 30000);
    var poll = setInterval(function () {
      if (!element.isConnected) {
        clearInterval(clock);
        clearInterval(poll);
        return;
      }
      load();
    }, 5 * 60 * 1000);
  }

  function boot() {
    var nodes = document.querySelectorAll("#melega-dev-feed, .melega-dev-feed");
    for (var i = 0; i < nodes.length; i += 1) mount(nodes[i]);
  }

  window.MelegaDevFeed = { mount: mount, boot: boot };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
