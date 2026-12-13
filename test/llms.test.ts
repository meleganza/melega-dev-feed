import { describe, expect, it } from "vitest";
import { handleRequest } from "../src/index";

describe("/llms.txt", () => {
  it("serves the llms.txt document as text/plain", async () => {
    const ctx = { waitUntil: () => undefined } as any;
    const res = await handleRequest(new Request("https://feed.melega.ai/llms.txt"), {} as any, ctx);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");
    const body = await res.text();
    expect(body.startsWith("# Melega Labs development feed")).toBe(true);
    expect(body).toContain("https://feed.melega.ai/v1/feed");
  });
});
