import { capeTownDay, FONT_INFO, frameStyle, LINKS_PATH, textOn, type LinkFont, type PictureFrame, showsOn, SOCIAL_LABEL, type LinkItem, type LinksDoc, type LinksItem } from "../model/links";
import { imageSources } from "./media";

/**
 * The public link-in-bio page (/links): one static HTML file with its own small stylesheet, on the
 * homepage's cutting mat. No site script, no framework: it has to open instantly from Instagram's
 * in-app browser on a phone. Pure: the build and the editor's live preview both call it.
 */
export type LinksRenderOptions = {
  /** The editor's preview: links open in a new tab, nothing is counted or indexed. */
  preview?: boolean;
  /** The day to judge schedules by (YYYY-MM-DD), default today in Cape Town. */
  day?: string;
  /** Microsoft Clarity project id (the site's), for visit numbers. */
  clarity?: string;
  /** Absolute origin for share tags, e.g. https://alexoostendurp.com. */
  origin?: string;
  /** The site's name, for the small link home at the bottom. */
  siteName?: string;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const icon = (paths: string, size = 20, view = "0 0 18 18") =>
  `<svg width="${size}" height="${size}" viewBox="${view}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

/** The site's line icons (render/icons.tsx), as strings. */
const SOCIAL_ICON: Record<string, string> = {
  instagram: icon(`<rect x="2" y="2" width="14" height="14" rx="4"/><circle cx="9" cy="9" r="3.2"/><path d="M13 5h.01"/>`),
  spotify: icon(`<circle cx="9" cy="9" r="7"/><path d="M5.5 7.2c2.6-.8 5.2-.6 7.4.6M6 9.6c2-.6 4-.4 5.8.5M6.6 11.9c1.5-.4 2.9-.3 4.2.4"/>`),
  youtube: icon(`<rect x="1.5" y="4" width="15" height="10" rx="3"/><path d="M7.5 7l3.5 2-3.5 2z"/>`),
  soundcloud: icon(`<path d="M2 12v-2M4.5 12.5V8.5M7 12.5V7M9.5 12.5V5.5c3-.6 4.6 1.4 4.8 3 1.6-.2 2.2 1 2.2 2s-.8 2-2 2H9.5"/>`),
  tiktok: icon(`<path d="M10 2.5v8.2a2.6 2.6 0 1 1-2.6-2.6M10 2.5c.3 2 1.6 3.3 3.8 3.5"/>`),
  mail: icon(`<rect x="2" y="4" width="14" height="10" rx="2"/><path d="M2.5 5l6.5 5 6.5-5"/>`),
  link: icon(`<path d="M7.5 10.5a3 3 0 0 0 4.2 0l2.3-2.3a3 3 0 0 0-4.2-4.2l-.8.8M10.5 7.5a3 3 0 0 0-4.2 0L4 9.8A3 3 0 0 0 8.2 14l.8-.8"/>`),
};
const ARROW = icon(`<path d="M3 9l6-6M4 3h5v5"/>`, 12, "0 0 12 12");
/** Classic: Linktree's quiet three dots on the right of each button. */
const DOTS = `<svg width="4" height="14" viewBox="0 0 4 14" fill="currentColor" aria-hidden="true"><circle cx="2" cy="2" r="1.4"/><circle cx="2" cy="7" r="1.4"/><circle cx="2" cy="12" r="1.4"/></svg>`;
const go = (doc: LinksDoc) => (doc.look.theme === "classic" ? DOTS : ARROW);

const ACCENT: Record<LinksDoc["look"]["accent"], { light: [string, string]; dark: [string, string] }> = {
  // [fill, text on the fill]
  blue: { light: ["#2236F2", "#FBFBF8"], dark: ["#4A5BFF", "#FBFBF8"] },
  neon: { light: ["#FF2D95", "#141516"], dark: ["#FF2D95", "#141516"] },
  ink: { light: ["#141516", "#FBFBF8"], dark: ["#EDEDE8", "#141516"] },
};

const external = (url: string) => /^https?:\/\//i.test(url);

function linkAttrs(item: LinkItem, opts: LinksRenderOptions): string {
  const target = opts.preview || external(item.url) ? ` target="_blank" rel="noopener"` : "";
  // data-hit: the click is counted for the weekly report (worker /hit), never in the editor's preview.
  return `href="${esc(item.url)}"${target}${opts.preview ? "" : ` data-hit="l:${esc(item.id)}"`}`;
}

/** The attributes that let the small script show or hide a scheduled link on the visitor's own day. */
const scheduleAttrs = (item: LinksItem) => (item.kind === "link" ? `${item.from ? ` data-from="${item.from}"` : ""}${item.until ? ` data-until="${item.until}"` : ""}` : "");

/** A picture in a clipping frame, placed as the editor set it (zoom, the point kept in view, fill or whole). */
function picture(src: string, alt: string, cls: string, sizes: string, frame?: PictureFrame, lazy = true): string {
  const s = imageSources(src);
  const style = frameStyle(frame);
  return `<span class="${cls}"><img src="${esc(s.src)}"${s.srcSet ? ` srcset="${esc(s.srcSet)}" sizes="${sizes}"` : ""} alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ""} decoding="async"${style ? ` style="${style}"` : ""}></span>`;
}

function renderItem(item: LinksItem, index: number, doc: LinksDoc, opts: LinksRenderOptions, hiddenNow: boolean): string {
  const hidden = hiddenNow ? " hidden" : "";
  if (item.kind === "heading") return `<li class="lb-h"${hidden}><h2>${esc(item.title)}</h2></li>`;
  const strong = doc.highlightFirst && index === 0 ? " is-strong" : "";
  const note = item.note ? `<span class="lb-note">${esc(item.note)}</span>` : "";
  if (item.style === "card" && item.image) {
    return (
      `<li class="lb-i"${scheduleAttrs(item)}${hidden}><a class="lb-card${strong}" ${linkAttrs(item, opts)}>` +
      picture(item.image, item.imageAlt ?? "", "lb-card-img", "(min-width: 520px) 480px, 100vw", item.imageFrame) +
      `<span class="lb-card-text"><span class="lb-t">${esc(item.title)}</span>${note}</span><span class="lb-go">${go(doc)}</span></a></li>`
    );
  }
  const thumb = item.image ? picture(item.image, item.imageAlt ?? "", "lb-thumb", "44px", item.imageFrame) : "";
  return (
    `<li class="lb-i"${scheduleAttrs(item)}${hidden}><a class="lb-row${strong}${thumb ? " has-thumb" : ""}" ${linkAttrs(item, opts)}>` +
    thumb +
    `<span class="lb-text"><span class="lb-t">${esc(item.title)}</span>${note}</span><span class="lb-go">${go(doc)}</span></a></li>`
  );
}

const GRID = (bg: string, fine: string, strong: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="${bg}"/><path d="M20 0V100M0 20H100M40 0V100M0 40H100M60 0V100M0 60H100M80 0V100M0 80H100" stroke="${fine}" stroke-width="1"/><path d="M0 .5H100M.5 0V100" stroke="${strong}" stroke-width="1.4"/></svg>`,
  )}") 0 0/100px 100px`;

/** The page's typeface: chosen, or the theme's own (Lexend on the mat, Nunito Sans on classic). */
export const fontOf = (doc: LinksDoc): LinkFont => doc.look.font ?? (doc.look.theme === "classic" ? "nunito-sans" : "lexend");

export function linksCss(doc: LinksDoc): string {
  const font = FONT_INFO[fontOf(doc)].css;
  const css = doc.look.theme === "classic" ? classicCss(doc) : matCss(doc);
  return css.replaceAll('"Lexend"', font);
}

/**
 * Classic: a plain page of solid, centred buttons, the picture inset on the left, bold centred
 * section names (Aerobotics' Linktree, Dec 2026). Shares the markup with the mat.
 */
function classicCss(doc: LinksDoc): string {
  const bg = doc.look.background ?? "#FFFFFF";
  const ink = textOn(bg);
  const btn = doc.look.button ?? "#2658CB";
  const onBtn = textOn(btn);
  const sub = ink === "#FFFFFF" ? "rgba(255,255,255,.7)" : "rgba(20,21,22,.62)";
  const r = { square: "4px", rounded: "8px", pill: "999px" }[doc.look.corners ?? "rounded"];
  const inner = { square: "3px", rounded: "5px", pill: "999px" }[doc.look.corners ?? "rounded"];
  return `
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;min-height:100vh;min-height:100dvh;background:${bg};color:${ink};font:400 16px/1.35 "Lexend",ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
.lb{width:100%;max-width:580px;margin:0 auto;padding:72px 24px 40px;display:flex;flex-direction:column;gap:26px}
.lb-ruler{display:none}
.lb-head{display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px}
.lb-avatar{display:block;overflow:hidden;width:96px;height:96px;border-radius:50%;background:${bg}}
.lb-avatar.is-plain{border-radius:0;width:72px;height:72px;background:transparent}
.lb-avatar img{display:block;width:100%;height:100%;object-fit:cover}
.lb-avatar.is-plain img{object-fit:contain}
.lb-name{margin:4px 0 0;font:700 20px/1.2 "Lexend",ui-sans-serif,system-ui,sans-serif}
.lb-bio{margin:0;max-width:40ch;color:${sub};font-size:15px}
.lb-socials{display:flex;gap:6px;margin:0;padding:0;list-style:none}
.lb-socials a{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;color:${ink}}
.lb-socials a:hover{background:${ink === "#FFFFFF" ? "rgba(255,255,255,.1)" : "rgba(0,0,0,.05)"}}
.lb-list{display:flex;flex-direction:column;gap:14px;margin:0;padding:0;list-style:none}
.lb-list [hidden]{display:none}
.lb-h{padding:14px 0 0}
.lb-h h2{margin:0;text-align:center;font:700 16px/1.3 "Lexend",ui-sans-serif,system-ui,sans-serif;color:${ink}}
.lb-row,.lb-card{position:relative;display:flex;align-items:center;background:${btn};color:${onBtn};border-radius:${r};box-shadow:0 4px 10px rgba(0,0,0,.08),0 1px 2px rgba(0,0,0,.1);transition:transform .2s cubic-bezier(.23,1,.32,1),box-shadow .2s}
.lb-row{min-height:58px;padding:8px 52px;justify-content:center;text-align:center}
.lb-row:hover,.lb-card:hover{transform:scale(1.015);box-shadow:0 8px 20px rgba(0,0,0,.12),0 1px 2px rgba(0,0,0,.1)}
.lb-row:active,.lb-card:active{transform:scale(.99)}
.lb-row:focus-visible,.lb-card:focus-visible,.lb-socials a:focus-visible,.lb-foot a:focus-visible{outline:2px solid ${btn};outline-offset:3px}
.lb-thumb{position:absolute;left:8px;top:50%;transform:translateY(-50%);display:block;overflow:hidden;width:42px;height:42px;border-radius:${inner};background:rgba(0,0,0,.12)}
.lb-thumb img,.lb-card-img img{display:block;width:100%;height:100%;object-fit:cover}
.lb-text,.lb-card-text{display:flex;flex-direction:column;gap:2px;align-items:center}
.lb-t{font-weight:600;font-size:16px;overflow-wrap:anywhere}
.lb-note{font-size:13px;opacity:.82;overflow-wrap:anywhere}
.lb-go{position:absolute;right:18px;top:50%;transform:translateY(-50%);display:grid;place-items:center;width:20px;height:28px;opacity:.6}
.lb-card{flex-direction:column;align-items:stretch;padding:12px 12px 0}
.lb-card-img{display:block;overflow:hidden;width:100%;aspect-ratio:16/9;border-radius:${inner};background:rgba(0,0,0,.12)}
.lb-card-text{padding:14px 40px 16px;text-align:center}
.lb-card .lb-go{top:auto;bottom:14px;transform:none}
.lb-foot{display:flex;justify-content:center;padding-top:16px}
.lb-foot a{font-size:13px;color:${sub};padding:10px}
.lb-foot a:hover{color:${ink}}
.lb-empty{margin:0;text-align:center;color:${sub}}
@media (prefers-reduced-motion:reduce){.lb-row,.lb-card{transition:none}.lb-row:hover,.lb-card:hover,.lb-row:active,.lb-card:active{transform:none}}
`;
}

/** The mat: aoost's paper rows on the cutting mat. */
function matCss(doc: LinksDoc): string {
  const dark = doc.look.mat === "dark";
  const [fill, onFill] = ACCENT[doc.look.accent][dark ? "dark" : "light"];
  const t = dark
    ? { bg: "#18191A", fine: "#26282A", strong: "#383B3E", ink: "#EDEDE8", sub: "#9A9C98", card: "#232527", rule: "#3A3D40", hover: "#55595C", tick: "#55595C" }
    : { bg: "#ECEDE7", fine: "#D9DAD3", strong: "#C5C7BF", ink: "#141516", sub: "#5E615C", card: "#FBFBF8", rule: "#C9CCC5", hover: "#141516", tick: "#A9AAA3" };
  return `
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;min-height:100vh;min-height:100dvh;background:${GRID(t.bg, t.fine, t.strong)};background-color:${t.bg};color:${t.ink};font:400 15px/1.45 "Lexend",ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
.lb{width:100%;max-width:480px;margin:0 auto;padding:56px 18px 40px;display:flex;flex-direction:column;gap:28px}
.lb-ruler{position:fixed;left:0;right:0;top:0;height:14px;pointer-events:none;color:${t.tick};background:repeating-linear-gradient(90deg,currentColor 0 1px,transparent 1px 10px) 0 0/100% 5px no-repeat,repeating-linear-gradient(90deg,currentColor 0 1px,transparent 1px 50px) 0 0/100% 10px no-repeat;opacity:.9}
.lb-head{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px}
.lb-avatar,.lb-thumb,.lb-card-img{display:block;overflow:hidden;background:${t.card}}
.lb-avatar img,.lb-thumb img,.lb-card-img img{display:block;width:100%;height:100%;object-fit:cover}
.lb-avatar{width:88px;height:88px;border-radius:50%;box-shadow:0 0 0 1px ${t.rule},0 0 0 5px ${t.bg},0 0 0 6px ${t.rule}}
.lb-avatar.is-plain{border-radius:0;box-shadow:none;background:transparent}
.lb-avatar.is-plain img{object-fit:contain}
.lb-name{margin:6px 0 0;font:500 22px/1.15 "Lexend",ui-sans-serif,system-ui,sans-serif;letter-spacing:-.02em}
.lb-bio{margin:0;max-width:34ch;color:${t.sub};font-weight:300;font-size:14px}
.lb-socials{display:flex;gap:4px;margin:2px 0 0;padding:0;list-style:none}
.lb-socials a{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;color:${t.ink};transition:background-color .15s}
.lb-socials a:hover{background:${t.card}}
.lb-list{display:flex;flex-direction:column;gap:10px;margin:0;padding:0;list-style:none}
.lb-list [hidden]{display:none}
.lb-h{padding:14px 2px 0}
.lb-h h2{margin:0;display:flex;align-items:center;gap:10px;font:500 11px/1 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:${t.sub}}
.lb-h h2::after{content:"";flex:1;height:1px;background:${t.rule}}
.lb-row,.lb-card{position:relative;display:flex;align-items:center;gap:12px;background:${t.card};border:1px solid ${t.rule};border-radius:14px;transition:border-color .15s,transform .15s cubic-bezier(.23,1,.32,1)}
.lb-row{min-height:58px;padding:9px 16px}
.lb-row.has-thumb{padding-left:9px}
.lb-row:hover,.lb-card:hover{border-color:${t.hover}}
.lb-row:active,.lb-card:active{transform:scale(.985)}
.lb-row:focus-visible,.lb-card:focus-visible,.lb-socials a:focus-visible,.lb-foot a:focus-visible{outline:2px solid ${fill};outline-offset:3px}
.lb-thumb{flex:none;width:40px;height:40px;border-radius:9px}
.lb-text,.lb-card-text{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.lb-t{font-weight:500;font-size:15px;letter-spacing:-.01em;overflow-wrap:anywhere}
.lb-note{font:400 11.5px/1.35 "JetBrains Mono",ui-monospace,monospace;color:${t.sub};overflow-wrap:anywhere}
.lb-go{flex:none;display:grid;place-items:center;width:24px;height:24px;color:${t.sub}}
.lb-card{flex-direction:column;align-items:stretch;gap:0;overflow:hidden}
.lb-card-img{width:100%;aspect-ratio:4/3;border-bottom:1px solid ${t.rule}}
.lb-card-text{padding:12px 44px 14px 16px}
.lb-card .lb-go{position:absolute;right:12px;bottom:14px}
.is-strong{background:${fill};border-color:${fill};color:${onFill}}
.is-strong .lb-note,.is-strong .lb-go{color:${onFill};opacity:.8}
.is-strong:hover{border-color:${fill};filter:brightness(1.06)}
.lb-foot{display:flex;justify-content:center;padding-top:8px}
.lb-foot a{font:400 11px/1 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.04em;color:${t.sub};padding:10px}
.lb-foot a:hover{color:${t.ink}}
.lb-empty{margin:0;text-align:center;font:400 12px/1.5 "JetBrains Mono",ui-monospace,monospace;color:${t.sub}}
@media (prefers-reduced-motion:reduce){.lb-row,.lb-card{transition:none}.lb-row:active,.lb-card:active{transform:none}}
`;
}

/** Shows scheduled links on the visitor's own day (the page is built once, the days move on). */
/** Count a click (the id only) without slowing the visitor down. */
export const HIT_SCRIPT = `<script>document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-hit]");if(a&&navigator.sendBeacon)navigator.sendBeacon("/hit",a.getAttribute("data-hit"))},true)</script>`;
const SCHEDULE_SCRIPT = `<script>(function(){var d=new Date(Date.now()+72e5).toISOString().slice(0,10);document.querySelectorAll("[data-from],[data-until]").forEach(function(e){var f=e.getAttribute("data-from"),u=e.getAttribute("data-until");e.hidden=!!(f&&d<f)||!!(u&&d>u)})})()</script>`;

function clarityTag(id: string | undefined): string {
  if (!id || !/^[a-z0-9]{6,20}$/.test(id)) return "";
  return `<script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script","${id}")</script>`;
}

/** The browser bar's colour: the page's background. */
export const themeColor = (doc: LinksDoc) => (doc.look.theme === "classic" ? (doc.look.background ?? "#FFFFFF") : doc.look.mat === "dark" ? "#18191A" : "#ECEDE7");

/** The whole page. */
export function renderLinksPage(doc: LinksDoc, opts: LinksRenderOptions = {}): string {
  const day = opts.day ?? capeTownDay();
  // Hidden items never reach the page. Links that have ended are left out; ones still to come are
  // in the page but hidden, so they appear on their day without a rebuild.
  const items = doc.items.filter((i) => !i.hidden && !(i.kind === "link" && i.until && day > i.until));
  const links = items.filter((i): i is LinkItem => i.kind === "link");
  const firstLink = links.find((l) => showsOn(l, day));
  const name = doc.profile.name || opts.siteName || "Links";
  const title = name;
  const origin = (opts.origin ?? "").replace(/\/$/, "");
  const share = doc.profile.avatar && origin && doc.profile.avatar.startsWith("/") ? origin + doc.profile.avatar : doc.profile.avatar;
  const fonts = `family=${FONT_INFO[fontOf(doc)].family.replace(/ /g, "+")}&family=JetBrains+Mono:wght@400;500`;
  const name0 = doc.profile.handle ? "@" + (doc.profile.name || "").replace(/\s+/g, "") : null;

  const list = items
    .map((item) => {
      const index = item === firstLink ? 0 : 1;
      return renderItem(item, index, doc, opts, !showsOn(item, day));
    })
    .join("");

  const socials = doc.socials.length
    ? `<ul class="lb-socials">${doc.socials
        .map((s) => `<li><a href="${esc(s.url)}"${external(s.url) || opts.preview ? ` target="_blank" rel="noopener"` : ""} aria-label="${esc(SOCIAL_LABEL[s.network])}">${SOCIAL_ICON[s.network]}</a></li>`)
        .join("")}</ul>`
    : "";

  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`,
    `<title>${esc(title)}</title>`,
    opts.preview ? `<meta name="robots" content="noindex">` : origin ? `<link rel="canonical" href="${esc(origin + LINKS_PATH)}">` : "",
    doc.profile.bio ? `<meta name="description" content="${esc(doc.profile.bio)}">` : "",
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:type" content="profile">`,
    origin ? `<meta property="og:url" content="${esc(origin + LINKS_PATH)}">` : "",
    share ? `<meta property="og:image" content="${esc(share)}">` : "",
    `<meta name="theme-color" content="${themeColor(doc)}">`,
    `<link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">`,
    `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`,
    `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fonts}&display=swap">`,
    opts.preview ? `<base target="_blank">` : "",
    `<style>${linksCss(doc)}</style>`,
    opts.preview ? "" : clarityTag(opts.clarity),
  ]
    .filter(Boolean)
    .join("\n");

  const avatar = doc.profile.avatar ? picture(doc.profile.avatar, "", doc.profile.avatarShape === "plain" ? "lb-avatar is-plain" : "lb-avatar", "96px", doc.profile.avatarFrame, false) : "";
  const body =
    `<div class="lb-ruler" aria-hidden="true"></div>` +
    `<main class="lb">` +
    `<header class="lb-head">${avatar}<h1 class="lb-name">${esc(name0 ?? name)}</h1>${doc.profile.bio ? `<p class="lb-bio">${esc(doc.profile.bio)}</p>` : ""}${socials}</header>` +
    (list ? `<ul class="lb-list">${list}</ul>` : `<p class="lb-empty">No links yet.</p>`) +
    `<footer class="lb-foot"><a href="/">${esc(opts.siteName ?? "Home")}</a></footer>` +
    `</main>` +
    (opts.preview ? "" : SCHEDULE_SCRIPT + HIT_SCRIPT);

  return `<!doctype html>\n<html lang="en">\n<head>\n${head}\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
}
