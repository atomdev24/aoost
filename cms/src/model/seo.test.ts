import { describe, expect, it } from "vitest";
import { fixtureSite } from "../seed/fixture";
import type { Site } from "../schema";
import { hreflang, isRtl, searchTitle, seoChecks } from "./seo";
import { pageTitle } from "../render/document";
import { publishChecks } from "./checks";

const site = (over: Partial<Site["settings"]> = {}): Site => {
  const s = structuredClone(fixtureSite);
  s.settings = { ...s.settings, ...over };
  return s;
};
const live = (s: Site) => s.pages.find((p) => !p.isHome && p.status === "published" && p.kind !== "campaign")!;
const byId = (s: Site, id: string) => Object.fromEntries(seoChecks(s, live(s)).map((c) => [c.id, c]))[id];

describe("search and sharing checks", () => {
  it("uses the same title as the page renders", () => {
    const s = site();
    for (const p of s.pages) expect(searchTitle(s, p)).toBe(pageTitle(s, p));
  });

  it("flags a title too long for search results", () => {
    const s = site();
    live(s).seo.title = "x".repeat(61);
    expect(byId(s, "title")).toMatchObject({ ok: false, title: "Title is 61 characters" });
  });

  it("checks the description only on sites that show descriptions", () => {
    expect(byId(site(), "description")).toBeUndefined();
    const s = site({ describePages: true });
    live(s).seo.description = "";
    expect(byId(s, "description")?.ok).toBe(false);
    live(s).seo.description = "Tree counts, fruit sizing and yield estimates for every block on the farm.";
    expect(byId(s, "description")?.ok).toBe(true);
    live(s).seo.description = "y".repeat(161);
    expect(byId(s, "description")?.ok).toBe(false);
  });

  it("wants a share picture and a site address", () => {
    const s = site();
    s.settings.defaultSeo.image = undefined;
    live(s).seo.image = undefined;
    expect(byId(s, "image")?.ok).toBe(false);
    expect(byId(s, "address")?.ok).toBe(false);
    s.settings.siteUrl = "https://www.example.com";
    s.settings.defaultSeo.image = "/media/share.jpg";
    expect(byId(s, "image")?.ok).toBe(true);
    expect(byId(s, "address")).toMatchObject({ ok: true, detail: `https://www.example.com${live(s).slug}` });
  });

  it("names the languages a page isn't live in yet", () => {
    const s = site({ languages: ["en", "es", "pt-br", "it", "fr", "tr", "ar", "pl"] });
    live(s).translations = { es: { status: "published", content: {} }, fr: { status: "draft", content: {} } };
    const c = byId(s, "languages")!;
    expect(c.ok).toBe(false);
    expect(c.title).toBe("Not live in 6 languages yet");
    expect(c.detail).toContain("Portuguese (Brazil) (pt-br)");
    expect(c.detail).not.toContain("Spanish");
  });

  it("skips the search checks for pages kept out of search", () => {
    const s = site({ describePages: true });
    const p = live(s);
    p.kind = "campaign";
    const ids = seoChecks(s, p).map((c) => c.id);
    expect(ids).toContain("noindex");
    expect(ids).not.toContain("description");
    expect(ids).not.toContain("address");
  });

  it("writes hreflang codes and right-to-left languages correctly", () => {
    expect(hreflang("pt-br")).toBe("pt-BR");
    expect(hreflang("en")).toBe("en");
    expect(isRtl("ar")).toBe(true);
    expect(isRtl("tr")).toBe(false);
  });

  it("puts a missing site address in pre-flight once, for the whole site", () => {
    const s = site();
    const address = publishChecks(s).filter((c) => c.kind === "address");
    expect(address).toHaveLength(1);
    s.settings.siteUrl = "https://www.example.com";
    expect(publishChecks(s).some((c) => c.kind === "address")).toBe(false);
  });
});
