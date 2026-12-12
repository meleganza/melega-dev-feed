export const PREVIEW_HTML = `<!doctype html>
<html lang="en" dir="ltr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#000000" />
  <title>Melega Labs — Development feed</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Geist+Mono:wght@400;500&family=Inter:wght@400;500;600&family=Noto+Naskh+Arabic:wght@400;600&family=Noto+Sans+SC:wght@400;500&display=swap" rel="stylesheet" />
  <script>
    /* Resolve the language before first paint so there is no flash of the wrong language.
       Order: ?lang= , then the saved choice, then the browser languages, then English. */
    (function () {
      var LANGS = ["en", "it", "es", "fr", "de", "zh-Hans", "ar", "ur"];
      function norm(v) {
        if (!v) return null;
        var raw = String(v).trim().toLowerCase().replace(/_/g, "-");
        for (var i = 0; i < LANGS.length; i++) if (LANGS[i].toLowerCase() === raw) return LANGS[i];
        if (raw.indexOf("zh") === 0) return /hant|-tw|-hk|-mo/.test(raw) ? null : "zh-Hans";
        var base = raw.split("-")[0];
        for (var j = 0; j < LANGS.length; j++) if (LANGS[j].toLowerCase() === base) return LANGS[j];
        return null;
      }
      var lang = norm(new URLSearchParams(location.search).get("lang"));
      if (!lang) { try { lang = norm(localStorage.getItem("melega.feed.locale")); } catch (e) {} }
      if (!lang) {
        var prefs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
        for (var k = 0; k < prefs.length && !lang; k++) lang = norm(prefs[k]);
      }
      window.__MELEGA_LANG__ = lang || "en";
      document.documentElement.lang = window.__MELEGA_LANG__;
      document.documentElement.dir = (window.__MELEGA_LANG__ === "ar" || window.__MELEGA_LANG__ === "ur") ? "rtl" : "ltr";
    })();
  </script>
  <style>
    :root {
      color-scheme: dark;
      --bg: #000000;
      --panel: #060c1c;
      --gold: #d4af6a;
      --gold-warm: #e8c989;
      --text: rgba(232, 240, 255, 0.92);
      --muted: rgba(190, 202, 228, 0.62);
      --line: rgba(180, 200, 255, 0.1);
      --line-strong: rgba(212, 175, 106, 0.35);
      --serif: "Cormorant Garamond", ui-serif, Georgia, serif;
      --sans: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
      --mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; }
    body {
      min-height: 100vh;
      background:
        radial-gradient(1100px 520px at 50% -12%, rgba(212, 175, 106, 0.1), transparent 60%),
        radial-gradient(900px 500px at 100% 110%, rgba(111, 191, 255, 0.05), transparent 60%),
        var(--bg);
      color: var(--text);
      font-family: var(--sans);
      -webkit-font-smoothing: antialiased;
      display: flex;
      flex-direction: column;
    }
    :lang(ar), :lang(ur) { font-family: "Noto Naskh Arabic", "Noto Sans Arabic", var(--sans); }
    :lang(zh-Hans) { font-family: "Noto Sans SC", "PingFang SC", "Microsoft YaHei", var(--sans); }
    a { color: inherit; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

    /* header */
    .top {
      position: sticky; top: 0; z-index: 20;
      display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      padding: 0 clamp(1rem, 4vw, 3rem);
      height: 68px;
      border-bottom: 1px solid var(--line);
      background: rgba(0, 0, 0, 0.72);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
    }
    .brand { display: flex; align-items: center; gap: .7rem; text-decoration: none; }
    .brand-mark {
      width: 30px; height: 30px; border: 1px solid var(--line-strong); border-radius: 50%;
      display: grid; place-items: center; color: var(--gold-warm);
      font-family: var(--serif); font-size: 17px; line-height: 1;
    }
    .brand-name { font-family: var(--mono); font-size: 12px; letter-spacing: .26em; color: var(--text); }
    .top-links { display: flex; align-items: center; gap: 1.4rem; }
    .top-links a { font-family: var(--mono); font-size: 11.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); text-decoration: none; }
    .top-links a:hover { color: var(--gold-warm); }

    /* language selector */
    .lang { position: relative; }
    .lang-btn {
      display: inline-flex; align-items: center; gap: .5rem;
      min-height: 38px; padding: .4rem .8rem;
      border: 1px solid var(--line); border-radius: 999px;
      background: rgba(255, 255, 255, 0.02); color: var(--text);
      font: 500 13px/1 var(--sans); cursor: pointer;
      transition: border-color .2s, background .2s;
    }
    .lang-btn:hover, .lang-btn[aria-expanded="true"] { border-color: var(--line-strong); background: rgba(212, 175, 106, 0.06); }
    .lang-btn svg { width: 16px; height: 16px; flex: none; color: var(--gold); }
    .lang-btn .caret { width: 12px; height: 12px; color: var(--muted); transition: transform .2s; }
    .lang-btn[aria-expanded="true"] .caret { transform: rotate(180deg); }
    .lang-code { display: none; font-family: var(--mono); letter-spacing: .08em; }
    .lang-menu {
      position: absolute; top: calc(100% + 8px); inset-inline-end: 0;
      min-width: 190px; margin: 0; padding: .35rem; list-style: none;
      border: 1px solid var(--line); border-radius: 8px;
      background: #07090f; box-shadow: 0 18px 44px rgba(0, 0, 0, .6);
      animation: menu-in .16s ease-out both;
    }
    @keyframes menu-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
    .lang-menu[hidden] { display: none; }
    .lang-menu li {
      display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      padding: .55rem .7rem; border-radius: 5px; cursor: pointer; font-size: 14px; color: var(--muted);
      min-height: 40px;
    }
    .lang-menu li:hover, .lang-menu li.active { background: rgba(212, 175, 106, 0.08); color: var(--text); }
    .lang-menu li[aria-selected="true"] { color: var(--gold-warm); }
    .lang-menu .tick { visibility: hidden; color: var(--gold); font-size: 13px; }
    .lang-menu li[aria-selected="true"] .tick { visibility: visible; }

    /* content */
    main { width: 100%; max-width: 780px; margin: 0 auto; padding: clamp(2.5rem, 7vw, 4.5rem) clamp(1rem, 4vw, 1.5rem) 3rem; flex: 1; }
    .kicker { margin: 0; font-family: var(--mono); font-size: 11.5px; letter-spacing: .26em; color: var(--gold); }
    h1 { margin: .6rem 0 .8rem; font-family: var(--serif); font-weight: 500; font-size: clamp(2.6rem, 7vw, 4.2rem); line-height: 1; letter-spacing: -.01em; }
    .lead { margin: 0 0 2.2rem; color: var(--muted); max-width: 52ch; line-height: 1.65; font-size: 1rem; }
    .demo { display: inline-block; margin: 0 0 1rem; padding: .2rem .6rem; border-radius: 999px; font-size: 12px; color: #3ddc97; background: rgba(61, 220, 151, .12); }
    .demo[hidden] { display: none; }
    #feed-slot { min-height: 420px; }
    footer { border-top: 1px solid var(--line); padding: 1.4rem clamp(1rem, 4vw, 3rem) 1.8rem; color: var(--muted); font-size: 12.5px; display: flex; flex-wrap: wrap; gap: .6rem 1.6rem; justify-content: space-between; }
    footer a { color: var(--gold); text-decoration: none; }
    footer a:hover { text-decoration: underline; }

    [dir="rtl"] .kicker, [dir="rtl"] .brand-name, [dir="rtl"] .top-links a { letter-spacing: 0; text-transform: none; }
    [dir="rtl"] h1 { font-family: "Noto Naskh Arabic", serif; }
    :lang(zh-Hans) h1 { font-family: "Noto Sans SC", sans-serif; }
    :focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; border-radius: 4px; }
    @media (max-width: 640px) {
      .top { height: 60px; }
      .brand-name { font-size: 11px; letter-spacing: .2em; }
      .top-links > a { display: none; }
      .lang-btn .lang-name { display: none; }
      .lang-btn .lang-code { display: inline; }
      .lang-btn { padding: .4rem .7rem; }
      .lang-menu li { min-height: 44px; }
    }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
  </style>
</head>
<body>
  <header class="top">
    <a class="brand" href="https://melega.ai/" rel="noopener">
      <span class="brand-mark" aria-hidden="true">M</span>
      <span class="brand-name">MELEGA LABS</span>
    </a>
    <div class="top-links">
      <a href="https://github.com/meleganza" target="_blank" rel="noopener noreferrer" data-i18n="github">GitHub</a>
      <a href="https://melega.ai/" target="_blank" rel="noopener noreferrer" data-i18n="website">Website</a>
      <div class="lang" id="lang">
        <button class="lang-btn" id="lang-btn" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="lang-list">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 3.8 5.7 3.8 9s-1.2 6.3-3.8 9c-2.6-2.7-3.8-5.7-3.8-9S9.4 5.7 12 3z"/></svg>
          <span class="lang-name" id="lang-name">English</span>
          <span class="lang-code" id="lang-code">EN</span>
          <svg class="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
          <span class="sr" id="lang-sr">Language</span>
        </button>
        <ul class="lang-menu" id="lang-list" role="listbox" tabindex="-1" aria-labelledby="lang-sr" hidden>
          <li role="option" id="lang-opt-0" data-code="en" lang="en" dir="ltr" aria-selected="false"><span>English</span><span class="tick" aria-hidden="true">✓</span></li>
          <li role="option" id="lang-opt-1" data-code="it" lang="it" dir="ltr" aria-selected="false"><span>Italiano</span><span class="tick" aria-hidden="true">✓</span></li>
          <li role="option" id="lang-opt-2" data-code="es" lang="es" dir="ltr" aria-selected="false"><span>Español</span><span class="tick" aria-hidden="true">✓</span></li>
          <li role="option" id="lang-opt-3" data-code="fr" lang="fr" dir="ltr" aria-selected="false"><span>Français</span><span class="tick" aria-hidden="true">✓</span></li>
          <li role="option" id="lang-opt-4" data-code="de" lang="de" dir="ltr" aria-selected="false"><span>Deutsch</span><span class="tick" aria-hidden="true">✓</span></li>
          <li role="option" id="lang-opt-5" data-code="zh-Hans" lang="zh-Hans" dir="ltr" aria-selected="false"><span>简体中文</span><span class="tick" aria-hidden="true">✓</span></li>
          <li role="option" id="lang-opt-6" data-code="ar" lang="ar" dir="rtl" aria-selected="false"><span>العربية</span><span class="tick" aria-hidden="true">✓</span></li>
          <li role="option" id="lang-opt-7" data-code="ur" lang="ur" dir="rtl" aria-selected="false"><span>اردو</span><span class="tick" aria-hidden="true">✓</span></li>
        </ul>
      </div>
    </div>
  </header>

  <main>
    <p class="kicker">MELEGA LABS</p>
    <h1 id="page-title" data-i18n="title">Development</h1>
    <p class="lead" data-i18n="intro">A sanitized, always-fresh view of what Melega Labs is shipping across public and private work.</p>
    <p class="demo" id="demo-badge" data-i18n="demo" hidden>Demo data</p>
    <div id="feed-slot">
      <div id="melega-dev-feed" data-lang="en" data-limit="12"></div>
    </div>
  </main>

  <footer>
    <span data-i18n="footer">Only names, descriptions and counts are shown for private projects.</span>
    <span><a href="https://github.com/meleganza" target="_blank" rel="noopener noreferrer">github.com/meleganza</a> · <a href="https://melega.ai/" target="_blank" rel="noopener noreferrer">melega.ai</a></span>
  </footer>

  <script>
    (function () {
      var COPY = {"en":{"title":"Development","intro":"A sanitized, always-fresh view of what Melega Labs is shipping across public and private work.","language":"Language","github":"GitHub","website":"Website","demo":"Demo data","footer":"Only names, descriptions and counts are shown for private projects."},"it":{"title":"Sviluppo","intro":"Una vista sanitizzata e sempre aggiornata di ciò che Melega Labs sta realizzando, tra lavoro pubblico e privato.","language":"Lingua","github":"GitHub","website":"Sito web","demo":"Dati demo","footer":"Per i progetti privati sono mostrati solo nome, descrizione e numero di aggiornamenti."},"es":{"title":"Desarrollo","intro":"Una vista depurada y siempre actualizada de lo que Melega Labs está construyendo, en proyectos públicos y privados.","language":"Idioma","github":"GitHub","website":"Sitio web","demo":"Datos de demostración","footer":"De los proyectos privados solo se muestran el nombre, la descripción y el número de actualizaciones."},"fr":{"title":"Développement","intro":"Une vue filtrée et toujours à jour de ce que Melega Labs construit, entre projets publics et privés.","language":"Langue","github":"GitHub","website":"Site web","demo":"Données de démo","footer":"Pour les projets privés, seuls le nom, la description et le nombre de mises à jour sont affichés."},"de":{"title":"Entwicklung","intro":"Ein bereinigter, stets aktueller Blick darauf, was Melega Labs gerade umsetzt, in öffentlichen und privaten Projekten.","language":"Sprache","github":"GitHub","website":"Website","demo":"Demodaten","footer":"Bei privaten Projekten werden nur Name, Beschreibung und Anzahl der Updates angezeigt."},"zh-Hans":{"title":"开发动态","intro":"以脱敏且实时更新的方式，展示 Melega Labs 在公开与私有项目中的开发进展。","language":"语言","github":"GitHub","website":"官网","demo":"演示数据","footer":"私有项目仅显示名称、描述和更新次数。"},"ar":{"title":"التطوير","intro":"نظرة منقّحة ومحدّثة دائمًا على ما تعمل عليه Melega Labs في المشاريع العامة والخاصة.","language":"اللغة","github":"GitHub","website":"الموقع","demo":"بيانات تجريبية","footer":"لا تظهر للمشاريع الخاصة سوى الاسم والوصف وعدد التحديثات."},"ur":{"title":"ترقیاتی سرگرمی","intro":"Melega Labs کے عوامی اور نجی منصوبوں میں جاری کام کا صاف اور ہمیشہ تازہ جائزہ۔","language":"زبان","github":"GitHub","website":"ویب سائٹ","demo":"ڈیمو ڈیٹا","footer":"نجی منصوبوں کے لیے صرف نام، تفصیل اور اپ ڈیٹس کی تعداد دکھائی جاتی ہے۔"}};
      var NAMES = {"en":"English","it":"Italiano","es":"Español","fr":"Français","de":"Deutsch","zh-Hans":"简体中文","ar":"العربية","ur":"اردو"};
      var SHORT = {"en":"EN","it":"IT","es":"ES","fr":"FR","de":"DE","zh-Hans":"中文","ar":"AR","ur":"UR"};
      var RTL = { ar: true, ur: true };
      var feed = document.getElementById("melega-dev-feed");
      var btn = document.getElementById("lang-btn");
      var list = document.getElementById("lang-list");
      var options = Array.prototype.slice.call(list.querySelectorAll('[role="option"]'));
      var active = 0;

      var mock = new URLSearchParams(location.search).get("mock") === "1";
      if (mock) { feed.setAttribute("data-mock", "1"); document.getElementById("demo-badge").hidden = false; }

      function apply(lang) {
        var copy = COPY[lang] || COPY.en;
        var dir = RTL[lang] ? "rtl" : "ltr";
        document.documentElement.lang = lang;
        document.documentElement.dir = dir;
        document.title = "Melega Labs — " + copy.title;
        document.querySelectorAll("[data-i18n]").forEach(function (el) {
          var v = copy[el.getAttribute("data-i18n")];
          if (v) el.textContent = v;
        });
        document.getElementById("lang-sr").textContent = copy.language;
        document.getElementById("lang-name").textContent = NAMES[lang];
        document.getElementById("lang-code").textContent = SHORT[lang];
        options.forEach(function (o, i) {
          var sel = o.getAttribute("data-code") === lang;
          o.setAttribute("aria-selected", sel ? "true" : "false");
          if (sel) active = i;
        });
        feed.setAttribute("data-lang", lang);
      }

      function remember(lang) {
        try { localStorage.setItem("melega.feed.locale", lang); } catch (e) {}
        try {
          var url = new URL(location.href);
          if (lang === "en") url.searchParams.delete("lang"); else url.searchParams.set("lang", lang);
          history.replaceState(null, "", url.pathname + url.search + url.hash);
        } catch (e) {}
      }

      function setActive(i) {
        active = (i + options.length) % options.length;
        options.forEach(function (o, k) { o.classList.toggle("active", k === active); });
        list.setAttribute("aria-activedescendant", options[active].id);
      }
      function open() {
        list.hidden = false;
        btn.setAttribute("aria-expanded", "true");
        var cur = options.findIndex(function (o) { return o.getAttribute("aria-selected") === "true"; });
        setActive(cur < 0 ? 0 : cur);
        list.focus();
      }
      function close(refocus) {
        list.hidden = true;
        btn.setAttribute("aria-expanded", "false");
        if (refocus) btn.focus();
      }
      function choose(i) {
        var lang = options[i].getAttribute("data-code");
        apply(lang);
        remember(lang);
        close(true);
      }

      btn.addEventListener("click", function () { list.hidden ? open() : close(false); });
      btn.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(); }
      });
      list.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
        else if (e.key === "Home") { e.preventDefault(); setActive(0); }
        else if (e.key === "End") { e.preventDefault(); setActive(options.length - 1); }
        else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
        else if (e.key === "Escape") { e.preventDefault(); close(true); }
        else if (e.key === "Tab") { close(false); }
      });
      options.forEach(function (o, i) {
        o.addEventListener("click", function () { choose(i); });
        o.addEventListener("mousemove", function () { setActive(i); });
      });
      document.addEventListener("pointerdown", function (e) {
        if (!list.hidden && !document.getElementById("lang").contains(e.target)) close(false);
      });

      apply(window.__MELEGA_LANG__ || "en");
    })();
  </script>
  <script src="/widget.js" defer></script>
</body>
</html>
`;
