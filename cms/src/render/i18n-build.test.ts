import { describe, expect, it } from "vitest";
import { fixtureSite } from "../seed/fixture";
import { buildSite } from "./build";

describe("building translations", () => {
  const site = structuredClone(fixtureSite);
  site.settings.languages = ["en", "es"];
  const page = site.pages.find((p) => !p.isHome && p.status === "published" && p.sections.some((s) => s.children.some((n) => n.type === "Text")))!;
  const text = page.sections.flatMap((s) => s.children).find((n) => n.type === "Text")!;
  page.translations = { es: { status: "published", title: `${page.title} ES`, content: { [text.id]: { text: "Hola desde el huerto" } } } };

  it("writes the Spanish page at /es/…, in Spanish, linked both ways", () => {
    const files = buildSite(site, { siteUrl: "https://example.com" });
    const es = files[`es${page.slug}.html`]!;
    expect(es).toContain('<html lang="es"');
    expect(es).toContain("Hola desde el huerto");
    expect(es).toContain(`hreflang="en" href="https://example.com${page.slug}"`);
    expect(files[`${page.slug.slice(1)}.html`]).toContain(`hreflang="es" href="https://example.com/es${page.slug}"`);
    expect(files["sitemap.xml"]).toContain(`/es${page.slug}`);
  });

  it("leaves a draft translation out", () => {
    const draft = structuredClone(site);
    draft.pages.find((p) => p.id === page.id)!.translations!.es!.status = "draft";
    expect(buildSite(draft)[`es${page.slug}.html`]).toBeUndefined();
  });
});

describe("the Aerobotics site's eight languages", () => {
  const LANGS = ["en", "es", "pt-br", "it", "fr", "tr", "ar", "pl"];
  const site = structuredClone(fixtureSite);
  site.settings.languages = LANGS;
  site.settings.siteUrl = "https://www.example.com";
  const page = site.pages.find((p) => !p.isHome && p.status === "published")!;
  page.translations = Object.fromEntries(LANGS.slice(1).map((l) => [l, { status: "published" as const, content: {} }]));
  const files = buildSite(site);

  it("accepts region codes like pt-br in the content schema", async () => {
    const { validateSite } = await import("../schema");
    expect(validateSite(site).ok).toBe(true);
  });

  it("writes every version, each pointing at all eight plus x-default, from the site address in settings", () => {
    const pt = files[`pt-br${page.slug}.html`]!;
    expect(pt).toContain('<html lang="pt-BR"');
    expect(pt).toContain(`<link rel="canonical" href="https://www.example.com/pt-br${page.slug}">`);
    for (const l of LANGS.slice(1)) expect(pt).toContain(`hreflang="${l === "pt-br" ? "pt-BR" : l}" href="https://www.example.com/${l}${page.slug}"`);
    expect(pt).toContain(`hreflang="x-default" href="https://www.example.com${page.slug}"`);
    expect(files[`ar${page.slug}.html`]).toContain('<html lang="ar" dir="rtl"');
  });

  it("lists each version in sitemap.xml with its alternates", () => {
    const xml = files["sitemap.xml"]!;
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    for (const l of LANGS.slice(1)) expect(xml).toContain(`<loc>https://www.example.com/${l}${page.slug}</loc>`);
    expect(xml).toContain(`<xhtml:link rel="alternate" hreflang="pt-BR" href="https://www.example.com/pt-br${page.slug}"/>`);
  });
});
