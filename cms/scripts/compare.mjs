// Does the editor show what gets published? Opens each page in the editor, takes every frame on
// the board as the board draws it (aoostDiag.picture), opens the same page's draft preview at the
// same width, and puts them side by side with the differences in magenta.
//
//   npm run compare -- [--page home,about] [--sizes mobile,desktop] [--demo] [--base URL] [--draft report.json]
//
// Needs the Worker running (npx wrangler dev --var AUTH_MODE:password) and, for the aoost editor,
// EDITOR_PASSWORD in cms/.dev.vars. --demo compares the Aerobotics demo (/demo, no sign-in).
// --draft loads a page from a diagnostic report (⋯ → Save a diagnostic report) into the local draft
// first, so a problem seen on someone else's screen can be looked at here (local draft only).
// PW_CHROME=/path/to/chrome uses an installed Chrome where Playwright's own browser isn't available.
//
// Writes cms/test-results/compare/: index.html (open it in a browser), report.md (for Claude) and
// the pictures. Exits 1 when a frame differs from the site by more than a rounding error.
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const cmsDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const v = args[i + 1];
  return v && !v.startsWith("--") ? v : true;
};
const demo = flag("demo", false) === true;
const base = String(flag("base", `http://localhost:${process.env.E2E_PORT ?? 8787}`)).replace(/\/$/, "");
const pre = demo ? "/demo" : "";
const onlyPages = flag("page", "") ? String(flag("page")).split(",") : null;
const sizes = flag("sizes", "") ? String(flag("sizes")).split(",") : null;
const draftFile = flag("draft", "");
const out = resolve(cmsDir, String(flag("out", "test-results/compare")));
const THRESHOLD = 40; // per-channel difference (0-255) that counts as visible
const ROWS_OK = 3; // rows of difference allowed (text anti-aliasing, a scrollbar)

const password = demo ? null : (process.env.EDITOR_PASSWORD ?? (existsSync(resolve(cmsDir, ".dev.vars")) ? /^EDITOR_PASSWORD=(.*)$/m.exec(readFileSync(resolve(cmsDir, ".dev.vars"), "utf8"))?.[1]?.trim() : undefined));
if (!demo && !password) {
  console.error("No EDITOR_PASSWORD (cms/.dev.vars or the environment). Use --demo for the Aerobotics demo.");
  process.exit(2);
}
const auth = password ? { Authorization: `Bearer ${password}` } : {};

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// No scrollbars: a board frame has none, so the site gets the same width to lay out in.
const browser = await chromium.launch({ args: ["--hide-scrollbars"], ...(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {}) });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, serviceWorkers: "block" });
if (password) {
  const res = await ctx.request.post(`${base}/api/login`, { data: { password } });
  if (!res.ok()) {
    console.error(`Sign-in failed (${res.status()}). Is the Worker running in password mode at ${base}?`);
    process.exit(2);
  }
}
const api = (path) => `${base}${pre}/api/editor/${path}`;

let site = (await (await ctx.request.get(api("site"), { headers: auth })).json()).site;
if (draftFile) {
  if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(base)) {
    console.error("--draft only loads into a local draft (localhost).");
    process.exit(2);
  }
  const report = JSON.parse(readFileSync(resolve(String(draftFile)), "utf8"));
  if (report.kind !== "aoost-diagnostic-report" || !report.page) throw new Error("Not a diagnostic report with a page in it.");
  const res = await ctx.request.post(api("ops"), { headers: { ...auth, "Content-Type": "application/json" }, data: { ops: [{ op: "putPage", page: report.page }], summary: "Loaded a page from a diagnostic report" } });
  if (!res.ok()) throw new Error(`Couldn't load the report's page into the draft (${res.status()}): ${await res.text()}`);
  site = (await (await ctx.request.get(api("site"), { headers: auth })).json()).site;
  console.log(`Loaded "${report.page.title ?? report.page.id}" from ${draftFile} into the local draft.`);
}

const pages = site.pages.filter((p) => !p.variantOf && (!onlyPages || onlyPages.includes(p.id) || onlyPages.includes(p.slug)));
if (!pages.length) {
  console.error(`No pages match ${onlyPages}. Pages: ${site.pages.map((p) => p.id).join(", ")}`);
  process.exit(2);
}

/** Where the page ends (the bottom of <main>), the same way in both documents. */
const layout = () => {
  const main = document.querySelector("main");
  const end = main ? main.getBoundingClientRect().bottom + scrollY : document.documentElement.scrollHeight;
  return { pageHeight: Math.round(end) };
};

/** Board frames are drawn as tall as the screen sizes below (frame-css.ts SCREEN_HEIGHT). */
const SCREEN_HEIGHT = { desktop: 900, mobile: 844, tablet: 1194, widescreen: 1080 };

/**
 * The site as someone scrolling it sees it: one screen at a time, each given time to settle
 * (reveals, scroll effects), stitched together. Fixed things (the nav) are kept in the first screen only.
 */
async function scrollShot(page, screen) {
  const total = Math.min(9000, await page.evaluate(() => document.documentElement.scrollHeight));
  const parts = [];
  for (let y = 0; y < total; y += screen) {
    const top = Math.min(y, Math.max(0, total - screen));
    await page.evaluate((t) => window.scrollTo(0, t), top);
    await page.waitForTimeout(700);
    if (y > 0) await page.evaluate(() => document.querySelectorAll("body *").forEach((e) => getComputedStyle(e).position === "fixed" && e.style.setProperty("visibility", "hidden", "important")));
    parts.push({ input: await page.screenshot({ animations: "disabled" }), top: y, cut: y - top });
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  const width = page.viewportSize().width;
  const layers = await Promise.all(parts.map(async (p) => ({ input: p.cut ? await sharp(p.input).extract({ left: 0, top: p.cut, width, height: screen - p.cut }).toBuffer() : p.input, top: p.top, left: 0 })));
  return sharp({ create: { width, height: total, channels: 3, background: "#fff" } }).composite(layers).png().toBuffer();
}

const png = (dataUrl) => Buffer.from(dataUrl.split(",")[1], "base64");

/** Pixel comparison: the two pictures side by side with a magenta difference picture, and the rows that differ. */
async function diff(a, b, file) {
  const [A, B] = await Promise.all([a, b].map((buf) => sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true })));
  const W = Math.min(A.info.width, B.info.width);
  const H = Math.max(A.info.height, B.info.height);
  const outBuf = Buffer.alloc(W * H * 3);
  const rows = [];
  for (let y = 0; y < H; y++) {
    let changed = false;
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 3;
      const ia = y < A.info.height ? (y * A.info.width + x) * 3 : -1;
      const ib = y < B.info.height ? (y * B.info.width + x) * 3 : -1;
      const pa = ia < 0 ? null : A.data.subarray(ia, ia + 3);
      const pb = ib < 0 ? null : B.data.subarray(ib, ib + 3);
      const d = !pa || !pb ? 255 : Math.max(Math.abs(pa[0] - pb[0]), Math.abs(pa[1] - pb[1]), Math.abs(pa[2] - pb[2]));
      if (d > THRESHOLD) {
        changed = true;
        outBuf[o] = 255;
        outBuf[o + 1] = 45;
        outBuf[o + 2] = 149;
      } else {
        const p = pa ?? pb;
        const g = Math.round((p[0] + p[1] + p[2]) / 3);
        outBuf[o] = outBuf[o + 1] = outBuf[o + 2] = 200 + Math.round(g / 5);
      }
    }
    if (changed) rows.push(y);
  }
  await sharp(outBuf, { raw: { width: W, height: H, channels: 3 } }).png().toFile(file);
  // Rows that differ, as ranges ("120-180")
  const ranges = [];
  for (const y of rows) {
    const last = ranges.at(-1);
    if (last && y - last[1] <= 8) last[1] = y;
    else ranges.push([y, y]);
  }
  return { rows: rows.length, ranges: ranges.map(([s, e]) => (s === e ? `${s}` : `${s}-${e}`)), editorHeight: A.info.height, siteHeight: B.info.height };
}

const results = [];
for (const p of pages) {
  const page = await ctx.newPage();
  const name = p.title ?? p.id;
  try {
    await page.goto(`${base}${demo ? "/demo/" : "/admin"}?page=${encodeURIComponent(p.id)}`);
    await page.frameLocator("#preview-frame").locator("[data-section-id]").first().waitFor({ timeout: 30_000 });
    await page.waitForFunction(() => "aoostDiag" in window, null, { timeout: 10_000 });
    await page.waitForTimeout(3500); // fonts, pictures and the board's stills settle
    const frames = await page.evaluate(() => window.aoostDiag.frames());
    const problems = await page.evaluate(() => window.aoostDiag.problems());
    for (const f of frames) {
      if (f.kind === "variant" || (sizes && !sizes.includes(f.bp) && !sizes.includes(String(f.width)))) continue;
      const key = `${p.id}-${f.bp}`.replace(/[^a-z0-9-]+/gi, "-");
      const shot = await page.evaluate((bp) => window.aoostDiag.picture(bp), f.bp);
      const handle = await page.$(`.bd-frame[data-bp="${f.bp}"]:not(.vr-frame) iframe`);
      const edFrame = (await (await handle?.contentFrame())?.evaluate(layout)) ?? null;
      const sitePage = await ctx.newPage();
      const screen = SCREEN_HEIGHT[f.bp] ?? 900;
      await sitePage.setViewportSize({ width: f.width, height: screen });
      await sitePage.goto(`${base}${pre}/preview${p.slug === "/" ? "/" : `${p.slug}/`}`);
      await sitePage.waitForLoadState("load");
      await sitePage.evaluate(() => document.fonts.ready);
      await sitePage.waitForTimeout(1500);
      const siteShot = await scrollShot(sitePage, screen);
      const site_ = await sitePage.evaluate(layout);
      await sitePage.close();
      writeFileSync(`${out}/${key}-site.png`, siteShot);
      let d = null;
      if (shot) {
        writeFileSync(`${out}/${key}-editor.png`, png(shot));
        d = await diff(png(shot), siteShot, `${out}/${key}-diff.png`);
      }
      const ok = !!d && d.rows <= ROWS_OK && d.editorHeight === d.siteHeight && Math.abs((edFrame?.pageHeight ?? 0) - site_.pageHeight) <= 2;
      results.push({ page: name, id: p.id, slug: p.slug, bp: f.bp, width: f.width, key, ok, diff: d, frame: f, editorPage: edFrame?.pageHeight ?? null, sitePage: site_.pageHeight, problems: problems.filter((x) => x.toLowerCase().startsWith(f.bp))});
      console.log(`${ok ? "same" : "DIFF"}  ${name} @ ${f.bp} (${f.width}px)${d ? `: editor ${d.editorHeight}px, site ${d.siteHeight}px, ${d.rows} rows differ` : ": no picture"}`);
    }
    if (problems.length) console.log(`      ${problems.join("\n      ")}`);
  } catch (e) {
    results.push({ page: name, id: p.id, slug: p.slug, error: String(e).split("\n")[0] });
    console.log(`ERR   ${name}: ${String(e).split("\n")[0]}`);
  }
  await page.close();
}
await browser.close();

// report.md for Claude, index.html for a person
const title = (r) => `${r.page} @ ${r.bp} (${r.width}px): ${r.ok ? "same" : "differs"}`;
const lines = (r) => [
  `frame ${r.frame.frameHeight}px (${r.frame.mode === "CSS1Compat" ? "standards mode" : "QUIRKS MODE"}), editor page ends at ${r.editorPage}px, site page ends at ${r.sitePage}px`,
  ...(r.diff ? [`pictures: editor ${r.diff.editorHeight}px, site ${r.diff.siteHeight}px; ${r.diff.rows} rows differ${r.diff.ranges.length ? ` (y ${r.diff.ranges.slice(0, 12).join(", ")}${r.diff.ranges.length > 12 ? ", …" : ""})` : ""}`] : ["no editor picture"]),
  ...r.problems,
];
const summary = `${base}${pre}, ${results.filter((r) => r.ok).length} of ${results.length} frames match.`;
const md = [`# Editor vs site, ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`, "", summary, ""];
for (const r of results) {
  if (r.error) md.push(`## ${r.page}: could not compare`, r.error, "");
  else md.push(`## ${title(r)}`, ...lines(r).map((l) => `- ${l}`), `- pictures: ${r.key}-editor.png, ${r.key}-site.png, ${r.key}-diff.png`, "");
}
writeFileSync(`${out}/report.md`, md.join("\n"));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const html = `<!doctype html><meta charset="utf-8"><title>Editor vs site</title>
<style>body{font:14px/1.4 system-ui,sans-serif;margin:24px;background:#141516;color:#eee}h2{font-size:15px;margin:32px 0 8px}.ok{color:#7ddc8a}.no{color:#FF2D95}
.row{display:flex;gap:12px;align-items:flex-start;overflow-x:auto}.row figure{margin:0}.row img{display:block;width:360px;height:auto;background:#fff}figcaption{font-size:12px;color:#aaa;margin-bottom:4px}ul{margin:4px 0;padding-left:18px;color:#ccc}</style>
<h1 style="font-size:18px">Editor vs site</h1><p>${esc(summary)} Magenta marks what differs.</p>
${results
  .map((r) =>
    r.error
      ? `<h2 class="no">${esc(r.page)}: could not compare</h2><p>${esc(r.error)}</p>`
      : `<h2 class="${r.ok ? "ok" : "no"}">${esc(title(r))}</h2><ul>${lines(r).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
<div class="row">${["editor", "site", "diff"].map((k) => `<figure><figcaption>${k === "diff" ? "differences" : k}</figcaption><img src="${r.key}-${k}.png" alt="${k}" loading="lazy"></figure>`).join("")}</div>`,
  )
  .join("\n")}`;
writeFileSync(`${out}/index.html`, html);
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} match. Report: ${out}/report.md and ${out}/index.html`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
