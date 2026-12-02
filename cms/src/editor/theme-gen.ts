/*
 * Editor themes from three inputs (EDITOR-UI-RESEARCH.md, round two; Linear's 98 variables → 3).
 * A base colour (lightness, hue, chroma), an accent hue and chroma, and a contrast level make a
 * 12-step neutral ramp in OKLCH (equal steps look equal in every hue) and the accent steps; the
 * editor's colour names are read off them. Graphite, Ink and Paper at night keep their hand-picked
 * lists in editor.css; the generated themes are written to themes.generated.css by
 * `npx tsx scripts/make-themes.ts`, and a test keeps that file in step with this code.
 */

export type ThemeInput = {
  id: string;
  mode: "dark" | "light";
  base: { l: number; h: number; c: number };
  accent: { h: number; c: number };
  contrast: "normal" | "high";
};

export const GENERATED: ThemeInput[] = [
  { id: "contrast", mode: "dark", base: { l: 0.17, h: 260, c: 0 }, accent: { h: 255, c: 0.19 }, contrast: "high" },
  { id: "light", mode: "light", base: { l: 0.99, h: 260, c: 0.004 }, accent: { h: 255, c: 0.17 }, contrast: "normal" },
  { id: "aerobotics", mode: "dark", base: { l: 0.18, h: 165, c: 0.02 }, accent: { h: 150, c: 0.13 }, contrast: "normal" },
];

/** OKLCH to a #rrggbb hex (clipped into sRGB). */
export function oklch(l: number, c: number, h: number): string {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_, -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_, -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_];
  const gamma = (x: number) => {
    const v = Math.min(1, Math.max(0, x));
    return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  };
  return "#" + lin.map((x) => Math.round(gamma(x) * 255).toString(16).padStart(2, "0")).join("");
}

/** Relative luminance contrast of two hex colours (WCAG 2), for the build-time checks. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}

const DARK_STEPS = [0, 0.03, 0.062, 0.087, 0.112, 0.14, 0.19, 0.26, 0.37, 0.43, 0.57, 0.73];
const LIGHT_STEPS = [0.995, 0.975, 0.95, 0.93, 0.905, 0.88, 0.83, 0.75, 0.62, 0.57, 0.46, 0.22];

/** The 12-step neutral ramp: 1–2 backgrounds, 3–5 controls, 6–8 lines, 9–10 fills, 11 labels, 12 text. */
export function ramp(t: ThemeInput): string[] {
  const k = t.contrast === "high" ? 1.35 : 1;
  const ls = t.mode === "dark" ? DARK_STEPS.map((d) => t.base.l + d * k) : LIGHT_STEPS.map((l, i) => (i === 0 ? l : LIGHT_STEPS[0]! + (l - LIGHT_STEPS[0]!) * k));
  return ls.map((l, i) => oklch(Math.min(1, Math.max(0, l)), t.base.c * (i > 9 ? 0.6 : 1), t.base.h));
}

const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");

/** The editor's colour names for a generated theme. */
export function tokens(t: ThemeInput): Record<string, string> {
  const n = ramp(t);
  const dark = t.mode === "dark";
  const high = t.contrast === "high";
  const glass = rgbOf(n[2]!);
  const accent = dark ? oklch(0.66, t.accent.c, t.accent.h) : oklch(0.53, t.accent.c, t.accent.h);
  const out: Record<string, string> = {
    // Light: a pale grey board so white page frames stand out on it (as in Figma).
    "--ed-canvas": dark ? n[0]! : n[2]!,
    "--ed-dot": dark ? n[3]! : n[5]!,
    "--ed-surface": n[1]!,
    "--ed-raised-2": n[3]!,
    "--ed-glass-bg": `rgb(${glass} / ${high ? 0.9 : dark ? 0.66 : 0.72})`,
    "--ed-solid-bg": `rgb(${glass} / 0.97)`,
    "--ed-panel-solid": `rgb(${rgbOf(dark ? n[2]! : n[0]!)} / 0.96)`,
    "--ed-tint": dark ? "255 255 255" : "0 0 0",
    "--ed-glass-edge": dark ? "inset 0 1px 0 rgb(255 255 255 / 0.1)" : "inset 0 1px 0 rgb(255 255 255 / 0.7)",
    "--ed-glass-border": `1px solid rgb(var(--ed-tint) / ${high ? 0.3 : 0.08})`,
    "--ed-glass-shadow": dark ? "0 8px 24px rgb(0 0 0 / 0.35)" : "0 1px 2px rgb(0 0 0 / 0.06), 0 8px 24px rgb(0 0 0 / 0.1)",
    "--ed-line": `rgb(var(--ed-tint) / ${high ? 0.2 : 0.08})`,
    "--ed-line-strong": `rgb(var(--ed-tint) / ${high ? 0.36 : 0.16})`,
    "--ed-text": n[11]!,
    "--ed-sub": n[10]!,
    "--ed-hint": dark ? oklch(Math.min(1, t.base.l + (high ? 0.66 : 0.5)), t.base.c * 0.6, t.base.h) : oklch(0.5, t.base.c, t.base.h),
    "--ed-accent": accent,
    "--ed-accent-hi": dark ? oklch(0.82, t.accent.c * 0.7, t.accent.h) : oklch(0.45, t.accent.c * 0.8, t.accent.h),
    "--ed-accent-fill": oklch(0.53, t.accent.c, t.accent.h),
    "--ed-on-accent": "#fff",
    "--ed-seg": `rgb(var(--ed-tint) / ${dark ? 0.06 : 0.05})`,
    "--ed-seg-on": `rgb(var(--ed-tint) / ${high ? 0.24 : dark ? 0.14 : 0.1})`,
    "--ed-input": dark ? "rgb(0 0 0 / 0.28)" : "rgb(0 0 0 / 0.04)",
  };
  if (!dark) {
    // Signal words on light panels need darker shades.
    Object.assign(out, { "--ed-green-text": "#1a7f37", "--ed-red-text": "#c62828", "--ed-amber-text": "#8a5300", "--ed-variant-text": "#8a2fc4" });
  }
  return out;
}

/** The frame selection colour (page frames are separate documents and get it as a rule). */
export const selectionOf = (t: ThemeInput) => tokens(t)["--ed-accent"]!;

/** The frame selection colours of the generated themes, as a small module the editor loads up front. */
export function selectionTs(list: ThemeInput[] = GENERATED): string {
  const rows = list.map((t) => `  ${t.id}: "${selectionOf(t)}",`).join("\n");
  return `// Made by src/editor/theme-gen.ts (npx tsx scripts/make-themes.ts). Don't edit by hand.\nexport const GENERATED_SELECT: Record<string, string> = {\n${rows}\n};\n`;
}

/** Puck's own grey scale is flipped onto dark greys in editor.css; a light theme flips it back. */
function puckLight(t: ThemeInput): string {
  const n = ramp(t);
  const v: Record<string, string> = {
    white: "#ffffff",
    black: n[11]!,
    "grey-01": n[11]!,
    "grey-02": n[11]!,
    "grey-03": n[10]!,
    "grey-04": n[10]!,
    "grey-08": n[6]!,
    "grey-09": n[5]!,
    "grey-10": n[4]!,
    "grey-11": n[3]!,
    "grey-12": n[1]!,
    "azure-10": "color-mix(in srgb, var(--ed-accent) 16%, white)",
    "azure-11": "color-mix(in srgb, var(--ed-accent) 10%, white)",
    "azure-12": "color-mix(in srgb, var(--ed-accent) 6%, white)",
  };
  const lines = Object.entries(v).map(([k, c]) => `  --puck-color-${k}: ${c};`);
  return `html[data-ed-theme="${t.id}"],\nhtml[data-ed-theme="${t.id}"] .Puck {\n${lines.join("\n")}\n}\nhtml[data-ed-theme="${t.id}"] .Puck :is(input, textarea, select) {\n  color-scheme: light;\n}`;
}

/** The CSS for every generated theme. */
export function themesCss(list: ThemeInput[] = GENERATED): string {
  const blocks = list.map((t) => {
    const lines = Object.entries(tokens(t)).map(([k, v]) => `  ${k}: ${v};`);
    if (t.mode === "light") lines.push("  color-scheme: light;");
    const k = tokens(t);
    const dot = `.ed-theme-dot[data-theme="${t.id}"] { background: linear-gradient(135deg, ${k["--ed-dot"]} 50%, ${k["--ed-accent"]} 50%); }`;
    const puck = t.mode === "light" ? `\n${puckLight(t)}` : "";
    return `html[data-ed-theme="${t.id}"] {\n${lines.join("\n")}\n}\n${dot}${puck}`;
  });
  return `/* Made by src/editor/theme-gen.ts (npx tsx scripts/make-themes.ts). Don't edit by hand. */\n${blocks.join("\n")}\n`;
}
