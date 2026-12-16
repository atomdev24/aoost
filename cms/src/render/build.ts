import type { Page, Site } from "../schema";
import { renderPage, type RenderOptions } from "./document";
import { renderNotFound } from "./not-found";
import { redirectsFile } from "./redirects";
import { isCampaign } from "../model/page-kinds";
import { pageSchedule } from "../model/events";
import { applyTranslation, pageVersions, translatable } from "../model/i18n";
import { hreflang } from "../model/seo";

const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
import { cmsPages } from "../model/cms";

export type SearchEntry = { title: string; url: string; kind: string; text: string };

/** "/" → index.html, "/work" → work.html, "/work/digital" → work/digital.html */
export function outputPath(slug: string): string {
  return slug === "/" ? "index.html" : `${slug.slice(1)}.html`;
}

/** Pages that get built: published and unlisted, and the live items of collections. Drafts (and collection page designs) never leave the editor. */
export const builtPages = (site: Site): Page[] => [...site.pages.filter((p) => p.status !== "draft" && p.variantOf === undefined && !p.collectionId), ...cmsPages(site, true)];

/** Search covers published pages, diary entries and artwork titles (SPEC §6). */
export function searchIndex(site: Site): SearchEntry[] {
  const out: SearchEntry[] = [];
  const diaryPage = site.pages.find((p) => p.status === "published" && p.sections.some((s) => s.children.some((n) => n.type === "DiaryList")));
  // Campaign pages are reached by link only: never in search.
  for (const p of [...site.pages, ...cmsPages(site, true)].filter((x) => x.status === "published" && !isCampaign(x) && !x.collectionId && !x.variantOf)) {
    const texts: string[] = [];
    for (const s of p.sections) {
      for (const n of s.children) {
        if (n.type === "Text" && typeof n.content.text === "string") texts.push(n.content.text);
        if (n.type === "GalleryGrid" && Array.isArray(n.content.items)) {
          for (const item of n.content.items as { title?: string; alt?: string }[]) {
            const title = item.title || item.alt;
            if (title) out.push({ title, url: p.slug, kind: `Artwork · ${p.title}`, text: "" });
          }
        }
        if (n.type === "Image" && typeof n.content.alt === "string" && n.content.alt) texts.push(n.content.alt);
      }
    }
    out.push({ title: p.title, url: p.slug, kind: "Page", text: [p.seo.description ?? "", ...texts].join(" ").slice(0, 600) });
  }
  if (diaryPage) {
    for (const e of site.collections.diary) out.push({ title: e.title, url: `${diaryPage.slug}#${e.id}`, kind: "Diary", text: e.text });
  }
  return out;
}

/** Render the whole site to a map of output path → file contents. Pure: no fs, no network. */
export function buildSite(site: Site, opts: RenderOptions = {}): Record<string, string> {
  // The site address set in Site → Theme, unless the build is given one (SITE_URL).
  if (!opts.siteUrl && site.settings.siteUrl) opts = { ...opts, siteUrl: site.settings.siteUrl };
  const files: Record<string, string> = {};
  for (const page of builtPages(site)) {
    files[outputPath(page.slug)] = renderPage(site, page, opts);
    // Live translations get their own address: /es/… (or the translation's own slug).
    if (!translatable(page)) continue;
    for (const [lang, t] of Object.entries(page.translations ?? {})) if (t.status === "published") {
      const tp = applyTranslation(page, lang);
      files[outputPath(tp.slug)] = renderPage(site, tp, opts);
    }
  }
  files["404.html"] = renderNotFound(site, opts);
  files["_redirects"] = redirectsFile(site);
  files["search.json"] = JSON.stringify(searchIndex(site));
  // Campaign pages on a schedule: the Worker holds them until their go-live day and, after the
  // end day, sends visitors on or answers "gone" (model/events.ts).
  files["_expires.json"] = JSON.stringify(pageSchedule(site));
  files["robots.txt"] = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api\nDisallow: /preview\nDisallow: /staging\n${opts.siteUrl ? `Sitemap: ${opts.siteUrl.replace(/\/$/, "")}/sitemap.xml\n` : ""}`;
  if (opts.siteUrl) {
    const base = opts.siteUrl.replace(/\/$/, "");
    const loc = (slug: string) => xmlEsc(`${base}${slug === "/" ? "/" : slug}`);
    const urls = builtPages(site)
      .filter((p) => p.status === "published" && !isCampaign(p))
      .flatMap((p) => {
        // A page live in several languages lists every version on each of them (hreflang), plus x-default.
        const versions = translatable(p) ? pageVersions(site, p.id, true) : [];
        const links = versions.length ? [...versions.map((v) => `<xhtml:link rel="alternate" hreflang="${hreflang(v.lang)}" href="${loc(v.slug)}"/>`), `<xhtml:link rel="alternate" hreflang="x-default" href="${loc(p.slug)}"/>`].join("") : "";
        const slugs = versions.length ? versions.map((v) => v.slug) : [p.slug];
        return slugs.map((slug) => `<url><loc>${loc(slug)}</loc>${links}</url>`);
      });
    files["sitemap.xml"] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>\n`;
  }
  return files;
}
