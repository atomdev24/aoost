// Freeze a real web page into one self-contained, script-free HTML file for the Page snapshot block
// (rrweb-snapshot, MIT). The start of in-site product demos: an exact copy of a platform screen,
// with its styles and pictures inlined and every script left out.
//
//   npm run snapshot -- <url> <name> [options]
//     --width 1440 --height 900     the window it's captured at (the block scales it to fit)
//     --auth state.json             a Playwright storage state, for pages behind a login
//                                   (make one with: npx playwright codegen --save-storage=state.json <url>)
//     --hide "<css selector>"       blank out matching parts (repeatable): names, emails, farm ids
//     --replace "Real name=Demo Farm"  swap text everywhere it appears (repeatable)
//     --wait 2500                   extra time for charts and maps to draw, in ms
//
// Writes static/snapshots/<name>.html and lists it in static/snapshots/index.json, so it ships with
// the next deploy and shows in the block's list. Check the file for anything private before committing.
import { chromium } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanSnapshotHtml, type SnapshotEntry } from "../src/components/PageSnapshot/snapshots";

const cms = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(cms, "static/snapshots");

function parse(argv: string[]) {
  const [url, name, ...rest] = argv;
  if (!url || !name || !/^[a-z0-9-]{2,60}$/.test(name)) {
    console.error('Usage: npm run snapshot -- <url> <name> [--width 1440] [--height 900] [--auth state.json] [--hide "<selector>"] [--replace "from=to"] [--wait ms]\n<name> is lower-case letters, digits and dashes.');
    process.exit(1);
  }
  const opts = { url, name, width: 1440, height: 900, auth: "", hide: [] as string[], replace: [] as [string, string][], wait: 2500 };
  for (let i = 0; i < rest.length; i += 2) {
    const [flag, value = ""] = [rest[i], rest[i + 1]];
    if (flag === "--width") opts.width = Number(value);
    else if (flag === "--height") opts.height = Number(value);
    else if (flag === "--auth") opts.auth = value;
    else if (flag === "--hide") opts.hide.push(value);
    else if (flag === "--wait") opts.wait = Number(value);
    else if (flag === "--replace") {
      const at = value.indexOf("=");
      if (at < 1) throw new Error(`--replace needs "from=to", got "${value}"`);
      opts.replace.push([value.slice(0, at), value.slice(at + 1)]);
    } else throw new Error(`Unknown option ${flag}`);
  }
  return opts;
}

const opts = parse(process.argv.slice(2));
const browser = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});
// bypassCSP: the page's own security policy would otherwise stop rrweb-snapshot from being added.
const context = await browser.newContext({ viewport: { width: opts.width, height: opts.height }, bypassCSP: true, ...(opts.auth ? { storageState: opts.auth } : {}) });
const page = await context.newPage();
await page.goto(opts.url, { waitUntil: "networkidle", timeout: 60_000 });
await page.waitForTimeout(opts.wait);

// Anonymise first, in the live page, so nothing private is ever serialised.
await page.evaluate(
  ({ hide, replace }) => {
    for (const sel of hide) for (const el of document.querySelectorAll<HTMLElement>(sel)) el.style.setProperty("visibility", "hidden", "important");
    if (!replace.length) return;
    for (const [from, to] of replace) document.title = document.title.split(from).join(to);
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) for (const [from, to] of replace) if (n.nodeValue?.includes(from)) n.nodeValue = n.nodeValue.split(from).join(to);
    for (const input of document.querySelectorAll<HTMLInputElement>("input, textarea")) for (const [from, to] of replace) input.value = input.value.split(from).join(to);
    // Words in attributes too: alt text, titles, labels, link addresses.
    for (const el of document.querySelectorAll("*"))
      for (const attr of ["alt", "title", "aria-label", "placeholder", "href", "value"]) {
        const v = el.getAttribute(attr);
        if (v) for (const [from, to] of replace) if (v.includes(from)) el.setAttribute(attr, v.split(from).join(to));
      }
  },
  { hide: opts.hide, replace: opts.replace },
);

await page.addScriptTag({ path: resolve(cms, "node_modules/rrweb-snapshot/dist/rrweb-snapshot.umd.min.cjs") });
const html = await page.evaluate(() => {
  type Lib = {
    snapshot: (d: Document, o: object) => unknown;
    rebuild: (n: unknown, o: object) => Node | null;
    createMirror: () => unknown;
    createCache: () => unknown;
  };
  const lib = (window as unknown as { rrwebSnapshot: Lib }).rrwebSnapshot;
  // Styles and pictures inlined (so the file stands alone), canvases (charts) kept as pictures.
  const tree = lib.snapshot(document, { inlineStylesheet: true, inlineImages: true, recordCanvas: true, maskAllInputs: false, slimDOM: "all" });
  const doc = document.implementation.createHTMLDocument("");
  lib.rebuild(tree, { doc, mirror: lib.createMirror(), cache: lib.createCache(), hackCss: false });
  return "<!doctype html>\n" + doc.documentElement.outerHTML;
});
const title = await page.title();
await browser.close();

mkdirSync(outDir, { recursive: true });
const file = `/snapshots/${opts.name}`;
writeFileSync(resolve(outDir, `${opts.name}.html`), cleanSnapshotHtml(html));
const listPath = resolve(outDir, "index.json");
const list: SnapshotEntry[] = existsSync(listPath) ? JSON.parse(readFileSync(listPath, "utf8")) : [];
const entry: SnapshotEntry = { name: opts.name, file, title: title || opts.name, width: opts.width, height: opts.height, captured: new Date().toISOString().slice(0, 10) };
writeFileSync(listPath, JSON.stringify([...list.filter((e) => e.name !== opts.name), entry], null, 2) + "\n");
console.log(`Saved static/snapshots/${opts.name}.html, shown at ${file} (${Math.round(Buffer.byteLength(html) / 1024)} KB). Open static/snapshots/${opts.name}.html and check it for anything private before you commit it.`);
