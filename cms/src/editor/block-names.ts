import type { Node, Section } from "../schema";

/**
 * Block labels are written "Short: what it is" ("Cards: a row of matching cards"). Panels show the
 * short part as the name and the rest as a hint, so a name is never said twice or cut off.
 */
export const blockName = (label: string) => label.replace(/^aoost · /, "").split(":")[0]!.trim();

/** The part after the colon, capitalised ("A row of matching cards"), or "" when there is none. */
export function blockHint(label: string) {
  const i = label.indexOf(":");
  if (i < 0) return "";
  const rest = label.slice(i + 1).trim();
  return rest ? rest[0]!.toUpperCase() + rest.slice(1) : "";
}

const MAX = 32;
/** Plain words from rich text or markdown: no tags, no **, # or links. */
export const plainText = (s: string) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`>~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
const clip = (s: string) => (s.length > MAX ? `${s.slice(0, MAX - 1).trimEnd()}…` : s);

const HEADING_FIELDS = ["title", "heading", "headline"] as const;

/** The first heading in a block: a Text styled as a heading, or a block's title / heading field. */
function headingOf(n: Node): string | null {
  const c = n.content as Record<string, unknown>;
  if (n.type === "Text") {
    const heading = /^h[1-4]$/.test(String(c.tag ?? "")) || /^(h[1-4]|display|title|heading)/i.test(String(c.styleId ?? ""));
    return heading && typeof c.text === "string" ? plainText(c.text) || null : null;
  }
  for (const f of HEADING_FIELDS) if (typeof c[f] === "string" && plainText(c[f] as string)) return plainText(c[f] as string);
  return null;
}

/**
 * What to call a section that hasn't been named: its first heading ("Product catalogues"), else
 * "Section N". Named sections keep their name.
 */
export function sectionName(s: Section, index: number): string {
  return s.name ?? sectionHeading(s) ?? `Section ${index + 1}`;
}

/** A section's first heading, clipped to fit a label, or null. */
export function sectionHeading(s: Section): string | null {
  for (const n of s.children) {
    const h = headingOf(n);
    if (h) return clip(h);
  }
  return null;
}
