// Pre-render the public site from content/ into dist/ (the Worker's static assets).
//   content/*.json  →  dist/*.html, _redirects, search.json, robots.txt
//   src/runtime     →  dist/assets/site.js
//   static/, ../art, ../assets/fonts are copied as they are. dist/admin is left alone.
import { build } from "esbuild";
import sharp from "sharp";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSite, outputPath } from "../src/render/build";
import { renderLinksPage } from "../src/render/links-page";
import { LINKS_FILE, LINKS_PATH, validateLinks } from "../src/model/links";
import { buildCards } from "../src/render/card-page";
import { CARDS_FILE, validateCards } from "../src/model/cards";
import { SIGNATURE_FILE, validateSignature } from "../src/model/signature";
import { SHAPES_FILE, validateShapes } from "../src/model/shapes";
import { POSES_FILE, validatePoses } from "../src/model/poses";
import { STATIC_WIDTHS, staticVariant } from "../src/render/media";
import { loadSite, readContentFiles } from "../src/schema/load-node";
import * as pagefind from "pagefind";

const cms = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(cms, "..");
const dist = resolve(cms, "dist");

mkdirSync(dist, { recursive: true });
for (const entry of readdirSync(dist)) if (entry !== "admin") rmSync(resolve(dist, entry), { recursive: true, force: true });

const site = loadSite(repo);
// Share tags need absolute URLs; the site's own domain comes from the repo's CNAME file.
const cname = existsSync(resolve(repo, "CNAME")) ? readFileSync(resolve(repo, "CNAME"), "utf8").trim() : "";
const files = buildSite(site, { siteUrl: process.env.SITE_URL || undefined, shareOrigin: cname ? `https://${cname}` : undefined, assetVersion: Date.now().toString(36) });
for (const [path, body] of Object.entries(files)) {
  const file = resolve(dist, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body);
}

// Link in bio (/links): its own file, published apart from the site's draft (EDITOR-LINK-IN-BIO.md).
const linksFile = resolve(repo, LINKS_FILE);
if (existsSync(linksFile)) {
  const text = readFileSync(linksFile, "utf8");
  const parsed = validateLinks(JSON.parse(text));
  if (!parsed.ok) throw new Error(`${LINKS_FILE} is invalid: ${JSON.stringify(parsed.issues)}`);
  // The live file, for the editor to start from and compare against (not publicly served).
  writeFileSync(resolve(dist, "_links.json"), text);
  if (files[outputPath(LINKS_PATH)]) console.warn(`build-site: a page already uses ${LINKS_PATH}, so the link-in-bio page isn't built there.`);
  else writeFileSync(resolve(dist, outputPath(LINKS_PATH)), renderLinksPage(parsed.doc, { clarity: site.settings.analytics?.clarity, origin: cname ? `https://${cname}` : undefined, siteName: cname || site.settings.title }));
}

// Staff cards (/card/<slug> and /card/<slug>.vcf): their own file, published apart (EDITOR-STAFF-CARDS.md).
const cardsFile = resolve(repo, CARDS_FILE);
if (existsSync(cardsFile)) {
  const text = readFileSync(cardsFile, "utf8");
  const parsed = validateCards(JSON.parse(text));
  if (!parsed.ok) throw new Error(`${CARDS_FILE} is invalid: ${JSON.stringify(parsed.issues)}`);
  writeFileSync(resolve(dist, "_cards.json"), text);
  for (const [path, body] of Object.entries(buildCards(parsed.doc, { clarity: site.settings.analytics?.clarity, origin: cname ? `https://${cname}` : undefined }))) {
    const out = path.endsWith(".vcf") ? path.slice(1) : outputPath(path);
    if (files[out]) {
      console.warn(`build-site: a page already uses ${path}, so that card isn't built.`);
      continue;
    }
    mkdirSync(dirname(resolve(dist, out)), { recursive: true });
    writeFileSync(resolve(dist, out), body);
  }
}

// The email signature banner: no page, only the live file the Worker reads for /sig/banner and /sig/link (EDITOR-SIGNATURE-BANNER.md).
const signatureFile = resolve(repo, SIGNATURE_FILE);
if (existsSync(signatureFile)) {
  const text = readFileSync(signatureFile, "utf8");
  const parsed = validateSignature(JSON.parse(text));
  if (!parsed.ok) throw new Error(`${SIGNATURE_FILE} is invalid: ${JSON.stringify(parsed.issues)}`);
  writeFileSync(resolve(dist, "_signature.json"), text);
}

// Shapes (EDITOR-SHAPES.md): recipes only, no page; the live copy the shape studio starts from.
const shapesFile = resolve(repo, SHAPES_FILE);
if (existsSync(shapesFile)) {
  const text = readFileSync(shapesFile, "utf8");
  const parsed = validateShapes(JSON.parse(text));
  if (!parsed.ok) throw new Error(`${SHAPES_FILE} is invalid: ${JSON.stringify(parsed.issues)}`);
  writeFileSync(resolve(dist, "_shapes.json"), text);
}

// 3D views (EDITOR-POSE.md): saved poses only, no page; the live copy the pose studio starts from.
const posesFile = resolve(repo, POSES_FILE);
if (existsSync(posesFile)) {
  const text = readFileSync(posesFile, "utf8");
  const parsed = validatePoses(JSON.parse(text));
  if (!parsed.ok) throw new Error(`${POSES_FILE} is invalid: ${JSON.stringify(parsed.issues)}`);
  writeFileSync(resolve(dist, "_poses.json"), text);
}

// The published content, for the draft store to start from and compare against (not publicly served).
// The files exactly as they are in git, not re-serialized: publishing checks the draft's base against
// the branch byte for byte, so a file written by hand (in a PR) must not look like newer content.
writeFileSync(resolve(dist, "_published.json"), JSON.stringify(readContentFiles(repo)));

cpSync(resolve(cms, "static"), dist, { recursive: true });
if (existsSync(resolve(repo, "art"))) {
  cpSync(resolve(repo, "art"), resolve(dist, "art"), { recursive: true });
  // The repo's own artwork gets resized WebP copies (never enlarged), like uploads do in the editor.
  // Folders too (art/mag/…): imageSources gives every /art/ picture a srcset.
  for (const file of readdirSync(resolve(repo, "art"), { recursive: true, encoding: "utf8" }).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f) && !/\.\d+\.webp$/i.test(f))) {
    for (const width of STATIC_WIDTHS) {
      await sharp(resolve(repo, "art", file)).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toFile(resolve(dist, "art", staticVariant(file, width)));
    }
  }
}
if (existsSync(resolve(repo, "assets/fonts"))) {
  cpSync(resolve(repo, "assets/fonts"), resolve(dist, "fonts"), { recursive: true, filter: (src) => !src.endsWith(".txt") && !src.endsWith(".DS_Store") });
}

await build({
  entryPoints: [resolve(cms, "src/runtime/index.ts")],
  outfile: resolve(dist, "assets/site.js"),
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
});

// Players that only some pages need: separate files, loaded on demand by runtime/lazy.ts.
await build({ entryPoints: [resolve(cms, "src/runtime/lottie-entry.ts")], outfile: resolve(dist, "assets/lottie.js"), bundle: true, minify: true, format: "iife", target: "es2020" });
await build({ entryPoints: [resolve(cms, "src/runtime/model-viewer-entry.ts")], outfile: resolve(dist, "assets/model-viewer.js"), bundle: true, minify: true, format: "esm", target: "es2020" });

// The aoost homepage's own scripts (the ported original), loaded only on pages that use those blocks.
await build({ entryPoints: [resolve(cms, "src/components/aoost/runtime/index.js")], outfile: resolve(dist, "assets/aoost.js"), bundle: true, minify: true, format: "iife", target: "es2020" });
// The TrueFruit by season block's script (ported from the Framer component), loaded only on pages that use it.
await build({ entryPoints: [resolve(cms, "src/components/TrueFruitSeason/runtime.ts")], outfile: resolve(dist, "assets/truefruit.js"), bundle: true, minify: true, format: "iife", target: "es2020" });
// The rodeo's horse-and-rider sprite sheet sits at the repo root; the game loads it from /rider.png.
if (existsSync(resolve(repo, "rider.png"))) cpSync(resolve(repo, "rider.png"), resolve(dist, "rider.png"));

// Site search (Pagefind, MIT): a static index of every page marked data-pagefind-body (published,
// listed pages only), split into small chunks the nav search loads on demand. Per-language indexes
// come from each page's <html lang>. The editor's previews keep using search.json.
const { index } = await pagefind.createIndex({});
if (!index) throw new Error("build-site: Pagefind couldn't start.");
const indexed = await index.addDirectory({ path: dist, glob: "**/*.html" });
if (indexed.errors.length) throw new Error(`build-site: Pagefind: ${indexed.errors.join("; ")}`);
await index.writeFiles({ outputPath: resolve(dist, "pagefind") });
await pagefind.close();

const searched = Object.values((JSON.parse(readFileSync(resolve(dist, "pagefind/pagefind-entry.json"), "utf8")) as { languages: Record<string, { page_count: number }> }).languages).reduce((n, l) => n + l.page_count, 0);
console.log(`build-site: ${Object.keys(files).filter((f) => f.endsWith(".html")).length} pages → dist/ (${searched} in search)`);
