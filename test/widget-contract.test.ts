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
