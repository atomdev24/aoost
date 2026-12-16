// Lighthouse on the Aerobotics page templates and the Homepage concept, served by a local test
// server's demo (never the live site):
//
//   npx wrangler dev --port 8799 --var AUTH_MODE:password
//   npx tsx scripts/probes/templates-lighthouse.ts 8799 before        # writes .probe-out/lh-before/*.json + summary
//
// The demo already has a page per template except the three homes (its home is the Homepage
// concept), so those are added to the shared demo draft first. Pages are read from the draft preview
// (/demo/preview/…), which is noindex, so the SEO score is left out. Lighthouse runs with its
// default phone settings; set LIGHTHOUSE to a lighthouse binary to skip npx, CHROME_PATH for Chrome.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { AEROBOTICS_TEMPLATES } from "../../src/editor/templates/aerobotics-templates";
import { page } from "../../src/seed/site";

const port = Number(process.argv[2] ?? 8799);
const label = process.argv[3] ?? "run";
const base = `http://localhost:${port}`;
const out = resolve(".probe-out", `lh-${label}`);
mkdirSync(out, { recursive: true });
// The shared demo copy (per-visitor copies otherwise: Lighthouse and these posts would see different drafts).
const COOKIE = "aoost_demo_room=shared";

const post = (path: string, body?: unknown) =>
  fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json", Cookie: COOKIE }, body: body === undefined ? undefined : JSON.stringify(body) }).then((r) => {
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
  });

await post("/demo/api/editor/demo/reset");
const homes: [string, string, string][] = [
  ["aero-home", "Aerobotics home", "/aerobotics-home"],
  ["aero-home-product-led", "Home, product-led", "/home-product-led"],
  ["aero-home-story-led", "Home, story-led", "/home-story-led"],
];
const ops = homes.map(([id, title, slug]) => ({ op: "putPage", page: { ...page({ id, title, slug, template: "blank", sections: AEROBOTICS_TEMPLATES.find((t) => t.id === id)!.sections() }), status: "published" } }));
await post("/demo/api/editor/ops", { ops });

const TARGETS: [string, string][] = [
  ["Homepage concept", "/"],
  ...homes.map(([, title, slug]) => [title, slug] as [string, string]),
  ["Product", "/true-fruit-size"],
  ["Campaign or event", "/events/interpoma-2026"],
  ["Pricing", "/pricing"],
  ["About us", "/about-us"],
  ["Careers", "/careers"],
  ["Contact", "/contact-us"],
  ["Request a demo", "/request-a-demo"],
  ["Drone partners", "/drone-partners"],
];
const CATS = ["performance", "accessibility", "best-practices"] as const;
const AUDITS = ["largest-contentful-paint", "total-byte-weight", "uses-responsive-images", "modern-image-formats", "offscreen-images", "image-alt", "color-contrast", "unsized-images", "heading-order", "link-name", "button-name"];

const rows: string[] = [];
const bin = process.env.LIGHTHOUSE;
for (const [name, slug] of TARGETS) {
  const file = resolve(out, `${slug.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home"}.json`);
  const args = [`${base}/demo/preview${slug === "/" ? "/" : slug}`, "--quiet", "--output=json", `--output-path=${file}`, `--only-categories=${CATS.join(",")}`, `--extra-headers=${JSON.stringify({ Cookie: COOKIE })}`, "--chrome-flags=--headless=new --no-sandbox"];
  if (bin) execFileSync(bin, args, { stdio: "inherit" });
  else execFileSync("npx", ["--yes", "lighthouse@13", ...args], { stdio: "inherit" });
  const r = JSON.parse(readFileSync(file, "utf8"));
  const score = (c: string) => Math.round((r.categories[c]?.score ?? 0) * 100);
  const failing = AUDITS.filter((a) => r.audits[a] && r.audits[a].score !== null && r.audits[a].score < 0.9).map((a) => `${a}${r.audits[a].displayValue ? ` (${r.audits[a].displayValue})` : ""}`);
  rows.push(`| ${name} | ${CATS.map(score).join(" | ")} | ${r.audits["largest-contentful-paint"]?.displayValue ?? ""} | ${Math.round((r.audits["total-byte-weight"]?.numericValue ?? 0) / 1024)} KB | ${failing.join(", ")} |`);
}
const table = [`| Template | Perf | A11y | Best practices | LCP | Weight | Below 90 |`, `|---|---|---|---|---|---|---|`, ...rows].join("\n");
writeFileSync(resolve(out, "summary.md"), table + "\n");
console.log(table);
