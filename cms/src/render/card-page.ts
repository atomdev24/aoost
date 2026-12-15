import qrcode from "qrcode-generator";
import { cardPath, companyOf, telOf, digits, toVCard, vcardName, vcardPath, whatsappOf, type CardsDoc, type Person } from "../model/cards";
import { frameStyle, type LinksDoc } from "../model/links";
import { fontOf, linksCss, themeColor } from "./links-page";
import { FONT_INFO } from "../model/links";
import { imageSources } from "./media";

/**
 * A staff card (/card/<slug>): one static HTML file, drawn with link in bio's looks (the same
 * stylesheet, so a card and the link-in-bio page match). Save contact, call, WhatsApp, email and
 * links, then "Share this card": a QR code, the phone's share sheet, and writing the card's
 * address to an NFC tag (Chrome on Android). Pure: the build and the editor's preview call it.
 */
export type CardRenderOptions = {
  /** The editor's preview: links open in a new tab, the share tools stay inert. */
  preview?: boolean;
  /** Absolute origin, e.g. https://alexoostendurp.com: in the QR code, the contact and share tags. */
  origin?: string;
  clarity?: string;
  /** A path in front of the card's own links, e.g. /demo for the demo editor's sample cards. */
  base?: string;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const icon = (paths: string) =>
  `<svg width="20" height="20" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const ICON = {
  save: icon(`<circle cx="7" cy="6" r="3"/><path d="M1.5 15.5c.6-3 2.8-4.5 5.5-4.5 1.2 0 2.3.3 3.2.9M14 10v6M11 13h6"/>`),
  phone: icon(`<path d="M3.5 2.5h3l1.5 3.5-2 1.3a8.5 8.5 0 0 0 4.7 4.7l1.3-2 3.5 1.5v3a1.5 1.5 0 0 1-1.6 1.5A13.5 13.5 0 0 1 2 4.1a1.5 1.5 0 0 1 1.5-1.6z"/>`),
  whatsapp: icon(`<path d="M3 15.5l1-3.2A6.8 6.8 0 1 1 6.6 15z"/><path d="M6.6 6.2c.2 2.3 2.6 4.8 5 5.1l.9-1.3-1.6-.8-.7.7c-.9-.4-1.7-1.2-2.1-2.1l.7-.7-.8-1.6z"/>`),
  mail: icon(`<rect x="2" y="4" width="14" height="10" rx="2"/><path d="M2.5 5l6.5 5 6.5-5"/>`),
  linkedin: icon(`<rect x="2" y="2" width="14" height="14" rx="3"/><path d="M5.5 8v4.5M5.5 5.6v.01M8.5 12.5V8M8.5 10c0-1.2.8-2 2-2s1.8.8 1.8 2v2.5"/>`),
  web: icon(`<circle cx="9" cy="9" r="7"/><path d="M2 9h14M9 2c2 2.2 2.8 4.5 2.8 7S11 13.8 9 16c-2-2.2-2.8-4.5-2.8-7S7 4.2 9 2z"/>`),
  share: icon(`<path d="M9 11V2.5M5.5 5.5L9 2l3.5 3.5M4 9v5.5h10V9"/>`),
  nfc: icon(`<path d="M6 5.5c1 1 1.5 2.2 1.5 3.5S7 11.5 6 12.5M9 3.5c1.6 1.5 2.5 3.4 2.5 5.5S10.6 13 9 14.5M12 1.5c2.2 2 3.5 4.6 3.5 7.5s-1.3 5.5-3.5 7.5M3 7.8a1.6 1.6 0 0 1 0 2.4"/>`),
  copy: icon(`<rect x="6" y="6" width="9.5" height="9.5" rx="2"/><path d="M3.5 12V4a1.5 1.5 0 0 1 1.5-1.5h7"/>`),
};
const ARROW = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l6-6M4 3h5v5"/></svg>`;

/** The card's own address, absolute when the origin is known. */
export const cardUrl = (p: Pick<Person, "slug">, origin?: string) => (origin ? origin.replace(/\/$/, "") : "") + cardPath(p);

/** A QR code as a crisp SVG (one path, square modules, a quiet zone of 4). */
export function qrSvg(text: string, opts: { size?: number; fg?: string; bg?: string; title?: string } = {}): string {
  const qr = qrcode(0, "M");
  qr.addData(text, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  const q = 4;
  const total = n + q * 2;
  let d = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!qr.isDark(r, c)) continue;
      // Join runs of dark modules on a row into one rectangle.
      let w = 1;
      while (c + w < n && qr.isDark(r, c + w)) w++;
      d += `M${c + q} ${r + q}h${w}v1h-${w}z`;
      c += w - 1;
    }
  }
  const size = opts.size ?? 240;
  const title = opts.title ? `<title>${esc(opts.title)}</title>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img"${opts.title ? ` aria-label="${esc(opts.title)}"` : ""}>${title}<rect width="${total}" height="${total}" fill="${opts.bg ?? "#FFFFFF"}"/><path d="${d}" fill="${opts.fg ?? "#141516"}"/></svg>`;
}

/** The look as a link-in-bio document, so the card can use the same stylesheet. */
const asLinks = (doc: CardsDoc): LinksDoc => ({ profile: { name: "" }, look: doc.look, socials: [], items: [], highlightFirst: true });

/** What the card adds to link in bio's stylesheet: icons in the rows, the share panel, the logo. */
function cardCss(doc: CardsDoc): string {
  const classic = doc.look.theme === "classic";
  const dark = !classic && doc.look.mat === "dark";
  const sub = dark ? "#9A9C98" : "#5E615C";
  return `
.cd-ic{flex:none;display:grid;place-items:center;width:40px;height:40px}
${classic ? ".cd-ic{position:absolute;left:10px;top:50%;transform:translateY(-50%)}" : ".lb-row.has-ic{padding-left:9px}"}
.cd-role{margin:-4px 0 0;font-size:14px;font-weight:500}
.cd-share{margin-top:6px;border-top:1px solid ${dark ? "#3A3D40" : classic ? "rgba(0,0,0,.12)" : "#C9CCC5"};padding-top:18px}
.cd-share summary{list-style:none;cursor:pointer;display:flex;justify-content:center;align-items:center;gap:8px;min-height:44px;font-size:14px;color:${classic ? "inherit" : sub};border-radius:10px}
.cd-share summary::-webkit-details-marker{display:none}
.cd-share summary:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.cd-share[open] summary{margin-bottom:14px}
.cd-qr{display:grid;justify-items:center;gap:10px;margin:0 0 16px}
.cd-qr svg{display:block;width:min(240px,70vw);height:auto;border-radius:12px;box-shadow:0 0 0 1px rgba(0,0,0,.08)}
.cd-qr figcaption{font:400 12px/1.4 "JetBrains Mono",ui-monospace,monospace;color:${sub};word-break:break-all;text-align:center}
.cd-tools{display:flex;flex-direction:column;gap:10px}
.cd-tools button{font:inherit;cursor:pointer;width:100%;text-align:inherit${classic ? ";border:0" : ";color:inherit"}}
.cd-tools [hidden]{display:none}
.cd-status{min-height:1.4em;margin:10px 0 0;text-align:center;font-size:13px;color:${classic ? "inherit" : sub}}
.cd-logo{display:flex;justify-content:center;padding-top:8px}
.cd-logo img{display:block;max-width:140px;max-height:36px;width:auto;height:auto}
`;
}

/** Make the contact on the phone, with the picture when it can be drawn (Save contact). */
const SCRIPT = `<script>(function(){
var s=document.getElementById("cd-status");function say(t){if(s)s.textContent=t}
var save=document.getElementById("cd-save"),data=document.getElementById("cd-vcard");
if(save&&data){save.addEventListener("click",function(e){var img=document.querySelector(".lb-avatar img");if(!img||!window.Blob)return;e.preventDefault();
var v=JSON.parse(data.textContent),done=false;function go(photo){if(done)return;done=true;var t=photo?v.text.replace("END:VCARD","PHOTO;ENCODING=b;TYPE=JPEG:"+photo+"\\r\\nEND:VCARD"):v.text;var b=new Blob([t],{type:"text/vcard"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=v.name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},4000)}
try{var i=new Image();i.onload=function(){try{var n=320,c=document.createElement("canvas");c.width=c.height=n;var x=c.getContext("2d"),w=i.naturalWidth,h=i.naturalHeight,m=Math.min(w,h);x.fillStyle="#fff";x.fillRect(0,0,n,n);if(img.parentNode.classList.contains("is-plain")){var k=Math.max(w,h),dw=w/k*n*.8,dh=h/k*n*.8;x.drawImage(i,(n-dw)/2,(n-dh)/2,dw,dh)}else x.drawImage(i,(w-m)/2,(h-m)/2,m,m,0,0,n,n);go(c.toDataURL("image/jpeg",.85).split(",")[1])}catch(_){go(null)}};i.onerror=function(){go(null)};i.src=img.currentSrc||img.src;setTimeout(function(){go(null)},2500)}catch(_){go(null)}})}
var url=new URL(document.body.getAttribute("data-url"),location.href).href;
var share=document.getElementById("cd-sharebtn");if(share){if(!navigator.share){share.querySelector(".lb-t").textContent="Copy the link"}function copy(){if(navigator.clipboard){navigator.clipboard.writeText(url).then(function(){say("Link copied.")},function(){say(url)})}else say(url)}share.addEventListener("click",function(){if(navigator.share){navigator.share({title:document.title,text:document.title,url:url}).catch(function(e){if(!e||e.name!=="AbortError")copy()})}else copy()})}
var nfc=document.getElementById("cd-nfc");if(nfc&&"NDEFReader" in window){nfc.parentNode.hidden=false;var MSG={NotAllowedError:"NFC isn\u2019t allowed. Turn on NFC in the phone\u2019s Settings, allow it for this site, and try again.",NotReadableError:"NFC is off. Turn it on in the phone\u2019s Settings (Connected devices), then try again.",NotSupportedError:"That tag can\u2019t be written. Use a blank NTAG213 or NTAG215 sticker or card. Another phone won\u2019t work.",NetworkError:"The tag moved away or is locked. Hold a blank sticker flat on the back of the phone, near the camera, until it says Done."};nfc.addEventListener("click",function(){say("Now hold a blank NFC sticker flat on the back of the phone, near the camera\u2026");nfc.disabled=true;var r=new NDEFReader();r.write({records:[{recordType:"url",data:url}]},{overwrite:true}).then(function(){say("Done. Tapping that sticker now opens this card.")},function(e){var n=e&&e.name;say(MSG[n]||"That didn\u2019t work"+(n?" ("+n+(e.message?": "+e.message:"")+")":"")+". Try again with a blank sticker.")}).then(function(){nfc.disabled=false})})}
})()</script>`;

function clarityTag(id: string | undefined): string {
  if (!id || !/^[a-z0-9]{6,20}$/.test(id)) return "";
  return `<script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script","${id}")</script>`;
}

type Row = { id?: string; href?: string; icon: string; title: string; note?: string; strong?: boolean; download?: string; button?: boolean; hidden?: boolean; external?: boolean };

function row(r: Row, preview: boolean): string {
  const inner = `<span class="cd-ic">${r.icon}</span><span class="lb-text"><span class="lb-t">${esc(r.title)}</span>${r.note ? `<span class="lb-note">${esc(r.note)}</span>` : ""}</span><span class="lb-go">${ARROW}</span>`;
  const cls = `lb-row has-ic${r.strong ? " is-strong" : ""}`;
  const id = r.id ? ` id="${r.id}"` : "";
  if (r.button) return `<li${r.hidden ? " hidden" : ""}><button type="button"${id} class="${cls}">${inner}</button></li>`;
  const target = preview || r.external ? ` target="_blank" rel="noopener"` : "";
  return `<li><a${id} class="${cls}" href="${esc(r.href!)}"${r.download ? ` download="${esc(r.download)}"` : ""}${target}>${inner}</a></li>`;
}

const prettyUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

/** One person's card. */
export function renderCardPage(doc: CardsDoc, p: Person, opts: CardRenderOptions = {}): string {
  const origin = (opts.origin ?? "").replace(/\/$/, "");
  const base = (opts.base ?? "").replace(/\/$/, "");
  const url = (origin ? origin + base : base) + cardPath(p);
  const company = companyOf(doc, p);
  const wa = whatsappOf(p);
  const preview = !!opts.preview;
  const look = asLinks(doc);

  const rows = ([
    { id: "cd-save", href: base + vcardPath(p), icon: ICON.save, title: "Save contact", note: "To your phone's contacts", strong: true, download: vcardName(p) },
    p.phone ? { href: `tel:${telOf(p.phone)}`, icon: ICON.phone, title: "Call", note: p.phone } : null,
    wa ? { href: `https://wa.me/${digits(wa)}`, icon: ICON.whatsapp, title: "WhatsApp", note: wa, external: true } : null,
    p.email ? { href: `mailto:${p.email}`, icon: ICON.mail, title: "Email", note: p.email } : null,
    p.linkedin ? { href: p.linkedin, icon: ICON.linkedin, title: "LinkedIn", external: true } : null,
    p.website ? { href: p.website, icon: ICON.web, title: "Website", note: prettyUrl(p.website), external: true } : null,
  ] as (Row | null)[]).filter((r): r is Row => !!r);

  // The QR code needs the full address; without the site's origin (a test build) it's left out.
  const qr = origin ? `<figure class="cd-qr">${qrSvg(url, { title: `QR code for ${p.name}'s card` })}<figcaption>${esc(prettyUrl(url))}</figcaption></figure>` : "";
  const share =
    `<details class="cd-share"${preview ? " open" : ""}><summary>${ICON.share}<span>Share this card</span></summary>` +
    qr +
    `<ul class="lb-list cd-tools">` +
    row({ id: "cd-sharebtn", icon: ICON.share, title: "Share", note: "Send the link", button: true }, preview) +
    row({ id: "cd-nfc", icon: ICON.nfc, title: "Write to NFC tag", note: "Put this card on a blank sticker", button: true, hidden: true }, preview) +
    `</ul><p class="cd-status" id="cd-status" role="status" aria-live="polite"></p></details>`;

  const role = [p.role, company].filter(Boolean).join(" · ");
  const avatar = p.avatar ? picture(p.avatar, p.name, p.avatarFrame, p.avatarShape === "plain") : "";
  const logo = doc.logo ? `<div class="cd-logo"><img src="${esc(imageSources(doc.logo).src)}" alt="${esc(company || "Logo")}"></div>` : "";
  const fonts = `family=${FONT_INFO[fontOf(look)].family.replace(/ /g, "+")}&family=JetBrains+Mono:wght@400;500`;
  const shareImg = p.avatar && origin && p.avatar.startsWith("/") ? origin + p.avatar : p.avatar;
  const title = company ? `${p.name} · ${company}` : p.name;

  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`,
    `<title>${esc(title)}</title>`,
    // Cards carry phone numbers: kept out of search engines; people get them by QR, NFC or link.
    `<meta name="robots" content="noindex">`,
    `<meta property="og:title" content="${esc(title)}">`,
    role ? `<meta property="og:description" content="${esc(role)}">` : "",
    `<meta property="og:type" content="profile">`,
    origin ? `<meta property="og:url" content="${esc(url)}">` : "",
    shareImg ? `<meta property="og:image" content="${esc(shareImg)}">` : "",
    `<meta name="theme-color" content="${themeColor(look)}">`,
    `<link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">`,
    `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`,
    `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fonts}&display=swap">`,
    preview ? `<base target="_blank">` : "",
    `<style>${linksCss(look)}${cardCss(doc)}</style>`,
    preview ? "" : clarityTag(opts.clarity),
  ]
    .filter(Boolean)
    .join("\n");

  const vcard = JSON.stringify({ name: vcardName(p), text: toVCard(doc, p, { origin: origin ? origin + base : undefined }) }).replace(/</g, "\\u003c");
  const body =
    `<div class="lb-ruler" aria-hidden="true"></div>` +
    `<main class="lb">` +
    `<header class="lb-head">${avatar}<h1 class="lb-name">${esc(p.name)}</h1>${role ? `<p class="lb-bio cd-role">${esc(role)}</p>` : ""}${p.note ? `<p class="lb-bio">${esc(p.note)}</p>` : ""}</header>` +
    `<ul class="lb-list">${rows.map((r) => row(r, preview)).join("")}</ul>` +
    share +
    logo +
    `</main>` +
    (preview ? "" : `<script type="application/json" id="cd-vcard">${vcard}</script>${SCRIPT}`);

  return `<!doctype html>\n<html lang="en">\n<head>\n${head}\n</head>\n<body data-url="${esc(url)}">\n${body}\n</body>\n</html>\n`;
}

function picture(src: string, alt: string, frame: Person["avatarFrame"], plain = false): string {
  const s = imageSources(src);
  const style = frameStyle(frame);
  return `<span class="lb-avatar${plain ? " is-plain" : ""}"><img src="${esc(s.src)}"${s.srcSet ? ` srcset="${esc(s.srcSet)}" sizes="96px"` : ""} alt="${esc(alt)}" decoding="async"${style ? ` style="${style}"` : ""}></span>`;
}

/** Every card the site builds: path → file (the page and its contact file). Hidden cards are left out. */
export function buildCards(doc: CardsDoc, opts: CardRenderOptions = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of doc.people) {
    if (p.hidden) continue;
    out[cardPath(p)] = renderCardPage(doc, p, opts);
    out[vcardPath(p)] = toVCard(doc, p, { origin: opts.origin ? opts.origin.replace(/\/$/, "") + (opts.base ?? "") : undefined });
  }
  return out;
}
