import { describe, expect, it, vi } from "vitest";
import { expiredResponse, pageSlug } from "./expiry";

const env = (map: Record<string, unknown>) =>
  ({
    ASSETS: {
      fetch: async (r: Request) => (new URL(r.url).pathname === "/_expires.json" ? new Response(JSON.stringify(map)) : new Response("<h1>gone</h1>")),
    },
  }) as never;

describe("campaign expiry", () => {
  it("normalises addresses", () => {
    expect(pageSlug("/expo/")).toBe("/expo");
    expect(pageSlug("/expo.html")).toBe("/expo");
    expect(pageSlug("/")).toBe("/");
  });
  it("answers 410 after the unpublish day and leaves other pages alone", async () => {
    const e = env({ "/expo": "2026-12-01" });
    expect(await expiredResponse(new Request("https://x.com/expo"), e, "2026-12-01")).toBeNull();
    // The cache is per isolate; a fresh map is read the first time.
    expect((await expiredResponse(new Request("https://x.com/expo"), e, "2026-12-02"))?.status).toBe(410);
    expect(await expiredResponse(new Request("https://x.com/about"), e, "2026-12-02")).toBeNull();
    expect(await expiredResponse(new Request("https://x.com/expo/pic.jpg"), e, "2026-12-02")).toBeNull();
  });
  it("holds a page until its go-live day and sends visitors on after the end", async () => {
    const e = env({ "/fair": { from: "2027-01-29", until: "2027-02-06", then: "/thanks" } });
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 120_000); // past the per-isolate cache
    expect((await expiredResponse(new Request("https://x.com/fair"), e, "2027-01-28"))?.status).toBe(404);
    expect(await expiredResponse(new Request("https://x.com/fair"), e, "2027-01-29")).toBeNull();
    const after = await expiredResponse(new Request("https://x.com/fair/"), e, "2027-02-07");
    expect(after?.status).toBe(302);
    expect(after?.headers.get("Location")).toBe("https://x.com/thanks");
    vi.restoreAllMocks();
  });
});
