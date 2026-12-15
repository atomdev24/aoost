import { describe, expect, it } from "vitest";
import { snapshotResponse } from "./snapshots";

describe("snapshot files", () => {
  it("are served with a sandbox policy so they never run code", () => {
    const res = snapshotResponse(new Response("<p>x</p>", { headers: { "Content-Type": "text/html" } }));
    expect(res.headers.get("Content-Security-Policy")).toMatch(/^sandbox; default-src 'none'/);
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
