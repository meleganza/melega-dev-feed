export const PREVIEW_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Melega Labs — Development feed</title>
  <style>
    :root { color-scheme: dark; }
    body {
      margin: 0;
      min-height: 100vh;
      background:
        radial-gradient(900px 420px at 10% -10%, rgba(224, 177, 90, 0.12), transparent 55%),
        #07080c;
      color: #f4f1ea;
      font-family: Inter, "Segoe UI", "Noto Sans", sans-serif;
    }
    main { max-width: 760px; margin: 0 auto; padding: 56px 20px 88px; }
    .kicker {
      color: #e0b15a;
      letter-spacing: 0.22em;
      font-size: 12px;
      font-weight: 700;
      margin: 0;
    }
    h1 {
      font-weight: 560;
      font-size: 44px;
      letter-spacing: -0.035em;
      margin: 10px 0 8px;
    }
    .lead { color: #9aa0ae; max-width: 46ch; line-height: 1.55; margin: 0; }
    section { margin-top: 32px; }
    h2 {
      font-size: 12px;
      font-weight: 650;
      color: #9aa0ae;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      margin: 0 0 12px;
    }
    section[lang="ar"] h2 {
      letter-spacing: 0;
      text-transform: none;
      font-family: "Noto Naskh Arabic", "Noto Sans Arabic", serif;
      font-size: 20px;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <main>
    <p class="kicker">MELEGA LABS</p>
    <h1>Development</h1>
    <p class="lead">A sanitized, always-fresh view of what the lab is shipping across public and private work.</p>
    <section aria-label="English">
      <h2>English</h2>
      <div class="melega-dev-feed" data-lang="en" data-limit="10"></div>
    </section>
    <section lang="ar" dir="rtl" aria-label="Arabic">
      <h2>العربية</h2>
      <div class="melega-dev-feed" data-lang="ar" data-limit="10"></div>
    </section>
    <section lang="it" aria-label="Italian">
      <h2>Italiano</h2>
      <div class="melega-dev-feed" data-lang="it" data-limit="6"></div>
    </section>
  </main>
  <script>
    (function () {
      if (new URLSearchParams(location.search).get("mock") !== "1") return;
      document.querySelectorAll(".melega-dev-feed").forEach(function (el) {
        el.setAttribute("data-mock", "1");
      });
    })();
  </script>
  <script src="/widget.js"></script>
</body>
</html>
`;
