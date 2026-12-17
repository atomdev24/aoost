/** The complete static HTML document for a page. The page parts live in page.tsx (see there). */
import { renderToStaticMarkup } from "react-dom/server";
import { mainLanguage } from "../model/i18n";
import { hreflang, isRtl } from "../model/seo";
import type { Page, Site } from "../schema";
import { clarityTag, esc, fontLinks, fontPreload, hreflangLinks, iconLinks, PageBody, pageCss, pageKits, pageTitle, shareTags, type RenderOptions } from "./page";

export * from "./page";

/** A complete static HTML document for one page. */
export function renderPage(site: Site, page: Page, opts: RenderOptions = {}): string {
  const title = pageTitle(site, page);
  const abs = (path: string) => (opts.siteUrl && path.startsWith("/") ? opts.siteUrl.replace(/\/$/, "") + path : path);
  // Campaign pages are for people with the link: kept out of search engines too.
  const noindex = !!opts.preview || page.status !== "published" || page.kind === "campaign";
  const v = opts.assetVersion ? `?v=${esc(opts.assetVersion)}` : "";
  const kits = pageKits(site, page);

  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<title>${esc(title)}</title>`,
    noindex ? `<meta name="robots" content="noindex">` : "",
    opts.siteUrl && !noindex ? `<link rel="canonical" href="${esc(abs(page.slug))}">` : "",
    // What search results and link previews show under the title: a page's own description, on
    // sites that switch descriptions on (aoost stays barely there, SHARE-VIEWER.md).
    site.settings.describePages && page.seo.description?.trim() ? `<meta name="description" content="${esc(page.seo.description.trim())}">\n<meta property="og:description" content="${esc(page.seo.description.trim())}">` : "",
    // The same page in its other languages, and the main one for everyone else (x-default).
    ...(noindex ? [] : hreflangLinks(site, page, abs)),
    shareTags(site, page, title, opts),
    `<meta name="theme-color" content="${esc(site.theme.colors.bone ?? "#F3EFE6")}">`,
    iconLinks(site),
    fontPreload(site),
    fontLinks(site, kits.flatMap((k) => k.googleFonts ?? []), kits.some((k) => k.blockingFonts)),
    `<style>${pageCss(site, page)}</style>`,
    `<script>document.documentElement.classList.add("js")</script>`,
    clarityTag(site, opts),
    `<script defer src="/assets/site.js${v}"></script>`,
    ...kits.filter((k) => k.script).map((k) => `<script defer src="${esc(k.script!)}${v}"></script>`),
  ]
    .filter(Boolean)
    .join("\n");

  // Pagefind (site search, built with the site) indexes only <main> of pages search engines may see:
  // not campaign pages, previews or unlisted pages, and never the nav or footer.
  const body = renderToStaticMarkup(<PageBody site={site} page={page} opts={opts} />).replace('<main id="main"', noindex ? '<main id="main"' : '<main id="main" data-pagefind-body=""');
  const lang = page.lang ?? mainLanguage(site);
  const search = opts.preview ? ` data-search="${esc(opts.preview.prefix)}/search.json"` : "";
  const previewFlag = opts.preview ? ' data-preview=""' : "";
  const dir = isRtl(lang) ? ' dir="rtl"' : "";
  return `<!doctype html>\n<html lang="${esc(hreflang(lang))}"${dir}${search}${previewFlag}>\n<head>\n${head}\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
}
