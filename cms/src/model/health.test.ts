import { describe, expect, it } from "vitest";
import { demoSite } from "../demo/site";
import type { Site } from "../schema";
import { brokenNow, EMPTY_HEALTH, endedCampaignLinks, healthTargets, judge, newProblems, record } from "./health";
import { starterLinks } from "./links";
import { createNode, createSection } from "./page-ops";

const withPage = (site: Site, children: ReturnType<typeof createNode>[], extra: Record<string, unknown> = {}): Site => ({
  ...site,
  pages: [
    ...site.pages,
    { ...site.pages[0]!, id: "chk", slug: "/chk", title: "Check", status: "published", isHome: false, seo: { description: "Fine" }, sections: [createSection("flow", { children })], overlays: [], translations: undefined, ...extra } as Site["pages"][number],
  ],
});

describe("health checks", () => {
  it("lists live pages and outside links once each", () => {
    const site = withPage(demoSite(), [createNode("Text", { id: "t", content: { text: "See [a](https://a.example/x) and [a again](https://a.example/x)" } })]);
    const links = { ...starterLinks("x", []), items: [{ id: "i", kind: "link" as const, title: "Shop", url: "https://shop.example" }, { id: "h", kind: "link" as const, title: "Off", url: "https://off.example", hidden: true }] };
    const t = healthTargets(site, links, "2026-12-15");
    expect(t.filter((x) => x.url === "https://a.example/x")).toHaveLength(1);
    expect(t.some((x) => x.url === "/chk" && x.internal)).toBe(true);
    expect(t.some((x) => x.url === "https://shop.example")).toBe(true);
    expect(t.some((x) => x.url === "https://off.example")).toBe(false);
  });

  it("skips campaign pages that ended on purpose", () => {
    const site = withPage(demoSite(), [], { kind: "campaign", unpublishAt: "2026-12-01" });
    expect(healthTargets(site, null, "2026-12-15").some((x) => x.url === "/chk")).toBe(false);
  });

  it("reads answers: refusals are unsure, not broken", () => {
    expect(judge(200).state).toBe("ok");
    expect(judge(404).state).toBe("broken");
    expect(judge(503).state).toBe("broken");
    expect(judge(403).state).toBe("unsure");
    expect(judge(999).state).toBe("unsure");
    expect(judge("timeout").state).toBe("unsure");
  });

  it("outside links count as broken after two tries; our own pages after one", () => {
    const ext = { url: "https://x.example", from: "Home", internal: false };
    const own = { url: "/gone", from: "Gone", internal: true };
    let s = record(record(EMPTY_HEALTH, ext, 404, 1), own, 404, 1);
    expect(brokenNow(s, [ext, own]).map((b) => b.url)).toEqual(["/gone"]);
    s = record(s, ext, 404, 2);
    expect(brokenNow(s, [ext, own]).map((b) => b.url).sort()).toEqual(["/gone", "https://x.example"]);
    s = record(s, ext, 200, 3);
    expect(brokenNow(s, [ext, own]).map((b) => b.url)).toEqual(["/gone"]);
  });

  it("finds links to campaign pages that have ended", () => {
    const site = withPage(demoSite(), [], { kind: "campaign", unpublishAt: "2026-12-01" });
    const links = { ...starterLinks("x", []), items: [{ id: "i", kind: "link" as const, title: "Expo", url: "https://alexoostendurp.com/chk/" }, { id: "j", kind: "link" as const, title: "Expo old", url: "/chk", until: "2026-12-01" }] };
    expect(endedCampaignLinks(site, links, "2026-12-15", "https://alexoostendurp.com")).toEqual([{ from: "Link in bio: “Expo”", to: "/chk" }]);
    expect(endedCampaignLinks(site, links, "2026-11-30", "https://alexoostendurp.com")).toEqual([]);
  });

  it("tells each problem once, and again only after it was fixed", () => {
    let r = newProblems([], ["a", "b"]);
    expect(r.fresh).toEqual(["a", "b"]);
    r = newProblems(r.told, ["a"]);
    expect(r.fresh).toEqual([]);
    expect(r.told).toEqual(["a"]);
    expect(newProblems(r.told, ["a", "b"]).fresh).toEqual(["b"]);
  });
});
