import type { Page, Site } from "../schema";
import { languageName, siteLanguages, translatable } from "./i18n";

/**
 * Search and sharing checks for a page about to go live (Dec 2026): the title, the search
 * description, the share picture, the site address (canonical addresses and sitemap.xml need it)
 * and the language versions (hreflang). Shown in the Publish sheet for each changed page. They
 * only warn: publishing stays possible. Pure, so the connector can read them too.
 */
export type SeoCheck = { id: "title" | "description" | "image" | "address" | "languages" | "noindex"; ok: boolean; title: string; detail: string };

/** Google shows about this much of a title and a description before cutting it off. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MIN = 50;
export const DESCRIPTION_MAX = 160;

/** The page's title as the browser tab and search results show it (same rule as render/document.tsx pageTitle). */
export function searchTitle(site: Site, page: Page): string {
  if (page.seo.title) return page.seo.title;
  return page.isHome ? (site.settings.defaultSeo.title ?? site.settings.title) : `${page.title} · ${site.settings.title}`;
}

/** Kept out of search engines: campaign pages, unlisted pages and anything not published. */
export const noindex = (page: Page) => page.status !== "published" || page.kind === "campaign";

/** A language code as hreflang writes it: "pt-br" → "pt-BR". */
export const hreflang = (code: string) => code.replace(/-([a-z]{2})$/, (_, r: string) => `-${r.toUpperCase()}`);

/** Languages written right to left. */
export const isRtl = (code: string) => ["ar", "he", "fa", "ur"].includes(code.split("-")[0]!);

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function seoChecks(site: Site, page: Page): SeoCheck[] {
  const out: SeoCheck[] = [];
  const title = searchTitle(site, page).trim();
  out.push(
    !title
      ? { id: "title", ok: false, title: "No title", detail: "Give the page a title, or a search title in Page settings." }
      : title.length > TITLE_MAX
        ? { id: "title", ok: false, title: `Title is ${title.length} characters`, detail: `Search results cut it after about ${TITLE_MAX}. Set a shorter search title in Page settings.` }
        : { id: "title", ok: true, title: "Title fits search results", detail: title },
  );

  const image = page.seo.image || site.settings.defaultSeo.image;
  out.push(
    image
      ? { id: "image", ok: true, title: "Share picture set", detail: page.seo.image ? "This page's own picture." : "The site's share picture." }
      : { id: "image", ok: false, title: "No share picture", detail: "Link previews show the default clover. Set one for the site in Site → Theme, or for this page in Page settings." },
  );

  if (noindex(page)) {
    out.push({ id: "noindex", ok: true, title: "Kept out of search engines", detail: page.kind === "campaign" ? "Campaign pages are for people with the link." : "Only published pages are listed." });
    return out;
  }

  const description = (page.seo.description ?? "").trim();
  if (site.settings.describePages)
    out.push(
      !description
        ? { id: "description", ok: false, title: "No search description", detail: "Search results and link previews show it under the title. Add one or two sentences in Page settings." }
        : description.length > DESCRIPTION_MAX
          ? { id: "description", ok: false, title: `Description is ${description.length} characters`, detail: `Search results cut it after about ${DESCRIPTION_MAX}.` }
          : description.length < DESCRIPTION_MIN
            ? { id: "description", ok: false, title: "Search description is very short", detail: `Aim for ${DESCRIPTION_MIN}–${DESCRIPTION_MAX} characters, so it says what the page is.` }
            : { id: "description", ok: true, title: "Search description set", detail: description },
    );

  out.push(
    site.settings.siteUrl
      ? { id: "address", ok: true, title: "Listed in sitemap.xml, with its canonical address", detail: `${site.settings.siteUrl.replace(/\/$/, "")}${page.slug}` }
      : { id: "address", ok: false, title: "No site address", detail: "Without it there is no sitemap.xml and no canonical address. Set it in Site → Theme." },
  );

  const langs = siteLanguages(site);
  if (langs.length > 1 && translatable(page)) {
    const live = new Set(Object.entries(page.translations ?? {}).filter(([, t]) => t.status === "published").map(([l]) => l));
    const missing = langs.slice(1).filter((l) => !live.has(l));
    out.push(
      missing.length
        ? { id: "languages", ok: false, title: `Not live in ${count(missing.length, "language")} yet`, detail: `${missing.map((l) => `${languageName(l)} (${l})`).join(", ")}: search engines are pointed only at the versions that are live.` }
        : { id: "languages", ok: true, title: `Linked in all ${langs.length} languages`, detail: "Each version points at the others (hreflang)." },
    );
  }
  return out;
}
