// The UI kit check (EDITOR-UI-RESEARCH.md, round two): raw colours, off-scale font sizes and corners,
// and raw stacking values in the editor's CSS may only go down. New UI uses the names in editor.css.
// `node scripts/check-ui-kit.mjs` fails if any file has more than scripts/ui-kit-baseline.json allows;
// `--update` writes today's counts as the new baseline (run it after removing some).
import { globSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const baselineFile = join(root, "scripts/ui-kit-baseline.json");
const FONT = new Set(["11px", "12px", "13px", "15px", "20px"]);
const RADIUS = new Set(["0", "4px", "6px", "8px", "12px", "999px", "50%", "inherit"]);

export function count(css) {
  // The theme lists at the top of editor.css are where colours are allowed.
  const body = css.includes("html,\nbody") ? css.slice(css.indexOf("html,\nbody")) : css;
  const colours = (body.match(/#[0-9a-fA-F]{3,8}\b|rgba?\((?!var\()[^)]*\)|hsla?\([^)]*\)/g) ?? []).length;
  const fonts = [...body.matchAll(/font-size:\s*([^;}\n]+)/g)].map((m) => m[1].replace(/\s*!important/, "").trim()).filter((v) => !v.startsWith("var(") && !v.startsWith("calc(") && v !== "inherit" && !FONT.has(v)).length;
  const radii = [...body.matchAll(/border-radius:\s*([^;}\n]+)/g)].map((m) => m[1].replace(/\s*!important/, "").trim()).filter((v) => !v.startsWith("var(") && !v.startsWith("calc(") && !v.split(/\s+/).every((p) => RADIUS.has(p))).length;
  const layers = [...body.matchAll(/z-index:\s*([^;}\n]+)/g)].map((m) => m[1].trim()).filter((v) => !v.startsWith("var(") && !v.startsWith("calc(") && !["0", "1", "-1", "auto", "2", "3"].includes(v)).length;
  return { colours, fonts, radii, layers };
}

// Generated theme lists (theme-gen.ts) are colour lists by design.
const files = globSync("src/editor/**/*.css", { cwd: root }).filter((f) => !f.endsWith(".generated.css")).sort();
const now = {};
for (const f of files) now[f] = count(readFileSync(join(root, f), "utf8"));

if (process.argv.includes("--update")) {
  writeFileSync(baselineFile, JSON.stringify(now, null, 2) + "\n");
  const t = Object.values(now).reduce((s, c) => ({ colours: s.colours + c.colours, fonts: s.fonts + c.fonts, radii: s.radii + c.radii, layers: s.layers + c.layers }), { colours: 0, fonts: 0, radii: 0, layers: 0 });
  console.log(`ui kit baseline written: ${t.colours} raw colours, ${t.fonts} off-scale font sizes, ${t.radii} off-scale corners, ${t.layers} raw stacking values`);
  process.exit(0);
}

const base = JSON.parse(readFileSync(baselineFile, "utf8"));
const problems = [];
for (const [f, c] of Object.entries(now)) {
  const b = base[f] ?? { colours: 0, fonts: 0, radii: 0, layers: 0 };
  for (const k of Object.keys(c)) if (c[k] > b[k]) problems.push(`${relative(".", f)}: ${c[k]} ${k} (allowed ${b[k]})`);
}
if (problems.length) {
  console.error("UI kit check failed. Use the names in src/editor/editor.css (colours, --ed-fs-*, --ed-r-*, --ed-layer-*):\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log("ui kit: ok");
