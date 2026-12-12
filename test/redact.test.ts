import { describe, expect, it } from "vitest";
import { cleanText, displayAuthor, firstLine, redactSecrets, safePublicUrl } from "../src/redact";

describe("redactSecrets", () => {
  it("leaves ordinary commit prose and public URLs intact", () => {
    const input = "Add batched settlement for vault exits. See https://melega.ai/docs and https://github.com/meleganza/melega-protocol";
    expect(redactSecrets(input)).toBe(input);
  });

  it("redacts GitHub tokens, PATs, cloud keys, JWTs, and bearer secrets", () => {
    const input = [
      "ghp_canarytokenvalue1234",
      "github_pat_canarytokenvalue123456",
      "glpat-canarytokenvalue123",
      "xoxb-1234567890-canary",
      "sk_live_canarytoken",
      "sk-canarytokenvalue1234567890",
      "AKIAIOSFODNN7EXAMPLE",
      "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjYW5hcnkifQ.signaturevalue",
      "Bearer canarytokenvalue",
      "npm_canarytokenvalue123456789012345678901234",
    ].join(" ");
    const redacted = redactSecrets(input);
    expect(redacted).not.toContain("ghp_");
    expect(redacted).not.toContain("github_pat_");
    expect(redacted).not.toContain("glpat-");
    expect(redacted).not.toContain("xoxb-");
    expect(redacted).not.toContain("sk_live_");
    expect(redacted).not.toContain("sk-canary");
    expect(redacted).not.toContain("AKIA");
    expect(redacted).not.toContain("eyJ");
    expect(redacted).not.toContain("Bearer");
    expect(redacted).not.toContain("npm_");
    expect(redacted).toContain("[redacted]");
  });

  it("redacts credential URLs and query tokens but keeps the parameter name", () => {
    const input = "hook https://deploy:CANARY_PASSWORD@ci.internal/hook and https://example.com/cb?token=supersecret&ok=1";
    const redacted = redactSecrets(input);
    expect(redacted).not.toContain("CANARY_PASSWORD");
    expect(redacted).not.toContain("supersecret");
    expect(redacted).toContain("?token=[redacted]");
    expect(redacted).toContain("ok=1");
  });

  it("redacts slack webhooks and private key blocks", () => {
    const input = "https://hooks.slack.com/services/T00/B00/CANARYSLACK\n-----BEGIN PRIVATE KEY-----\nsecret\n-----END PRIVATE KEY-----";
    const redacted = redactSecrets(input);
    expect(redacted).not.toContain("hooks.slack.com");
    expect(redacted).not.toContain("BEGIN PRIVATE KEY");
    expect(redacted).not.toContain("secret");
  });
});

describe("firstLine", () => {
  it("drops the commit body", () => {
    expect(firstLine("Ship the dashboard\n\nCANARY_PUBLIC_BODY and a long explanation")).toBe("Ship the dashboard");
  });
});

describe("cleanText", () => {
  it("keeps the first line and redacts a token on it", () => {
    expect(cleanText(`Rotate a leaked credential ghp_canarytokenvalue1234 before publish\n\nbody`)).toBe(
      "Rotate a leaked credential [redacted] before publish",
    );
  });
});

describe("displayAuthor", () => {
  it("uses the brand name for the account owner and a login for everyone else", () => {
    expect(displayAuthor("meleganza", "meleganza", "Melega Labs")).toBe("Melega Labs");
    expect(displayAuthor("Meleganza", "meleganza", "Melega Labs")).toBe("Melega Labs");
    expect(displayAuthor(null, "meleganza", "Melega Labs")).toBe("Melega Labs");
    expect(displayAuthor("lab-ops", "meleganza", "Melega Labs")).toBe("lab-ops");
    expect(displayAuthor("CANARY_AUTHOR_NAME", "meleganza", "Melega Labs")).toBe("Melega Labs");
    expect(displayAuthor("marco melega", "meleganza", "Melega Labs")).toBe("Melega Labs");
  });
});

describe("safePublicUrl", () => {
  it("allows github.com https links and rejects everything else", () => {
    expect(safePublicUrl("https://github.com/meleganza/melega-protocol/commit/abc")).toBe(
      "https://github.com/meleganza/melega-protocol/commit/abc",
    );
    expect(safePublicUrl("https://www.github.com/meleganza/melega-protocol")).toBe(
      "https://www.github.com/meleganza/melega-protocol",
    );
    expect(safePublicUrl("http://github.com/meleganza/melega-protocol")).toBeNull();
    expect(safePublicUrl("https://github.com.evil/meleganza/melega-protocol")).toBeNull();
    expect(safePublicUrl("https://user:ghp_canarytokenvalue1234@github.com/meleganza/secret")).toBeNull();
    expect(safePublicUrl("https://github.com/meleganza/secret?token=abc")).toBeNull();
    expect(safePublicUrl("javascript:alert(1)")).toBeNull();
    expect(safePublicUrl("https://gitlab.com/meleganza/repo")).toBeNull();
  });
});

describe("safeSiteUrl", () => {
  it("keeps plain https product sites and drops everything else", async () => {
    const { safeSiteUrl } = await import("../src/redact");
    expect(safeSiteUrl("https://idi.social")).toBe("https://idi.social/");
    expect(safeSiteUrl("https://mmusd.app/path?token=abc#x")).toBe("https://mmusd.app/path");
    expect(safeSiteUrl("http://melega.fun")).toBeNull();
    expect(safeSiteUrl("https://user:pw@melega.fun")).toBeNull();
    expect(safeSiteUrl("https://localhost")).toBeNull();
    expect(safeSiteUrl("https://127.0.0.1/")).toBeNull();
    expect(safeSiteUrl("https://app.internal")).toBeNull();
    expect(safeSiteUrl("javascript:alert(1)")).toBeNull();
    expect(safeSiteUrl(null)).toBeNull();
  });
});
