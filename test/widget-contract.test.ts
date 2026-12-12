import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const widget = readFileSync(new URL("../src/client/feed.widget.js", import.meta.url), "utf8");
const react = readFileSync(new URL("../src/react/MelegaDevFeed.tsx", import.meta.url), "utf8");

const phrases = [
  "commits in the last 30 days across",
  "commit negli ultimi 30 giorni",
  "خلال آخر 30 يومًا",
  "1 update today",
  "1 aggiornamento oggi",
  "تحديث واحد اليوم",
  "تحديثان اليوم",
  "Demo data",
  "Dati demo",
  "بيانات تجريبية",
];

describe("client copies", () => {
  it("keeps English, Italian, and Arabic copy aligned", () => {
    for (const phrase of phrases) {
      expect(widget).toContain(phrase);
      expect(react).toContain(phrase);
    }
  });

  it("renders API text as text, not HTML", () => {
    expect(widget).not.toContain("innerHTML");
    expect(widget).not.toContain("insertAdjacentHTML");
    expect(react).not.toContain("dangerouslySetInnerHTML");
    expect(widget).toContain('data-lang');
    expect(widget).toContain("attachShadow");
    expect(react).toContain("apiBase");
  });
});

describe("language set", () => {
  // One distinctive string per melega.app language, checked in both clients.
  const samples = [
    "{commits} commits en los últimos 30 días",
    "{commits} commits au cours des 30 derniers jours",
    "{commits} Commits in den letzten 30 Tagen",
    "最近 30 天在 {repos} 个项目中共 {commits} 次提交",
    "پچھلے 30 دنوں میں {repos} منصوبوں میں {commits} کمٹس",
    "Visitar {site}",
    "Visiter {site}",
    "{site} besuchen",
    "访问 {site}",
    "{site} ملاحظہ کریں",
    "Visit {site}",
  ];

  it("ships every melega.app language in both clients", () => {
    for (const sample of samples) {
      expect(widget, sample).toContain(sample);
      expect(react, sample).toContain(sample);
    }
    expect(widget).toContain('"zh-Hans": {');
    expect(react).toContain('"zh-Hans": {');
  });

  it("treats Arabic and Urdu as right to left", () => {
    expect(widget).toContain("var RTL = { ar: true, ur: true }");
    expect(react).toContain('new Set<Lang>(["ar", "ur"])');
  });

  it("only links to https product sites and follows data-lang changes", () => {
    expect(widget).toContain("safeSite(item.siteUrl)");
    expect(widget).toContain("MutationObserver");
    expect(react).toContain("safeSite(item.siteUrl)");
  });
});
