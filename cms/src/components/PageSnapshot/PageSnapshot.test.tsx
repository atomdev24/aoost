import { describe, expect, it, vi } from "vitest";

vi.mock("./snapshots", async (orig) => {
  const real = await orig<typeof import("./snapshots")>();
  const SNAPSHOTS = [{ name: "dashboard", file: "/snapshots/dashboard", title: "Dashboard", width: 1440, height: 900, captured: "2026-12-15" }];
  return { ...real, SNAPSHOTS, snapshotByFile: (f: string) => SNAPSHOTS.find((s) => s.file === f) ?? null };
});

const { renderNode } = await import("../test-utils");
const { cleanSnapshotHtml, isSnapshotFile } = await import("./snapshots");

describe("Page snapshot", () => {
  it("shows a listed snapshot in a frame that can run nothing, scaled from its captured width", () => {
    const html = renderNode("PageSnapshot", { file: "/snapshots/dashboard", caption: "Size & Grade" });
    expect(html).toContain('src="/snapshots/dashboard"');
    expect(html).toContain('sandbox=""');
    expect(html).toContain("--snap-w:1440px");
    expect(html).toContain("aspect-ratio:1440 / 900");
    expect(html).toContain("<figcaption>Size &amp; Grade</figcaption>");
  });
  it("only our own files; nothing on the site for a missing one, a hint in the editor", () => {
    expect(isSnapshotFile("/snapshots/a-b1")).toBe(true);
    expect(isSnapshotFile("/snapshots/a-b1.html")).toBe(false);
    expect(isSnapshotFile("https://evil.example/x.html")).toBe(false);
    expect(isSnapshotFile("/snapshots/../admin")).toBe(false);
    expect(renderNode("PageSnapshot", { file: "/snapshots/gone" })).toBe("");
    expect(renderNode("PageSnapshot", { file: "" }, { editing: true })).toContain("Pick a snapshot");
  });
  it("cleans what the capture keeps: no scripts, handlers, javascript: links or base", () => {
    const out = cleanSnapshotHtml('<base href="https://x"><a href="javascript:alert(1)" onclick="x()">a</a><img src="data:," onerror=boom><script>bad()</script><noscript>n</noscript>');
    expect(out).toBe('<a href="#">a</a><img src="data:,">');
  });
});
