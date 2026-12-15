import type { AxeResults, Result } from "axe-core";
import type { Check } from "./checks";

/**
 * Accessibility check before publishing, with axe-core (Deque, MPL-2.0): the WCAG 2.2 A and AA
 * rules it can test automatically, run inside the out-of-sight phone preview that checks.ts already
 * opens. Pictures without descriptions and small taps stay with checks.ts (worded for this editor),
 * so those two rules are off here. axe's 550 KB loads only when someone opens the publish sheet.
 */

let source: Promise<string> | null = null;
const axeSource = () => (source ??= import("axe-core/axe.min.js?raw").then((m) => m.default as string));

/** Plain words for the rules people meet most; anything else keeps axe's own sentence. */
const PLAIN: Record<string, string> = {
  "color-contrast": "Text with too little contrast against its background",
  "link-name": "Links with no words a screen reader can say",
  "button-name": "Buttons with no words a screen reader can say",
  "heading-order": "Headings that skip a level",
  "empty-heading": "Empty headings",
  label: "Form fields without a label",
  "select-name": "Drop-downs without a label",
  "frame-title": "Embedded frames (video, maps) without a title",
  "duplicate-id-aria": "Two parts of the page share an id that labels use",
  "aria-hidden-focus": "Hidden parts a keyboard can still land on",
  "nested-interactive": "A link or button inside another one",
  list: "Lists built in a way screen readers can't follow",
  listitem: "List items outside a list",
  "meta-viewport": "Zooming is blocked on phones",
  "document-title": "The page has no title",
  "html-has-lang": "The page doesn't say its language",
  "video-caption": "Videos without captions",
};

const OFF = { "image-alt": { enabled: false }, "target-size": { enabled: false }, region: { enabled: false } };

type AxeWindow = Window & { axe?: { run: (context: Document, options: object) => Promise<AxeResults> } };

/** Where on the page a problem is, by block name, the way checks.ts names places. */
function placeOf(doc: Document, r: Result, where: (el: Element) => string): string {
  const names = new Set<string>();
  for (const node of r.nodes) {
    const sel = node.target[0];
    const el = typeof sel === "string" ? doc.querySelector(sel) : null;
    if (el) names.add(where(el));
  }
  return [...names].slice(0, 3).join(", ");
}

/** Run axe in a loaded preview document and sum it up as one check. */
export async function axeCheck(doc: Document, where: (el: Element) => string): Promise<Check> {
  const win = doc.defaultView as AxeWindow | null;
  if (!win) throw new Error("The page couldn't be read");
  if (!win.axe) {
    const script = doc.createElement("script");
    script.textContent = await axeSource();
    doc.head.append(script);
  }
  const res = await win.axe!.run(doc, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    rules: OFF,
    resultTypes: ["violations"],
  });
  return summarise(res.violations, (r) => placeOf(doc, r, where));
}

/** One check from axe's violations: the worst first (serious and critical), each with where it is. */
export function summarise(violations: Result[], place: (r: Result) => string): Check {
  const rank = { critical: 0, serious: 1, moderate: 2, minor: 3 } as const;
  const sorted = [...violations].sort((a, b) => rank[a.impact ?? "minor"] - rank[b.impact ?? "minor"]);
  const count = sorted.reduce((n, r) => n + r.nodes.length, 0);
  if (!count) return { id: "a11y", ok: true, title: "No accessibility problems found", detail: "axe found nothing it can test automatically (WCAG 2.2 A and AA)." };
  const lines = sorted.slice(0, 4).map((r) => {
    const at = place(r);
    return `${PLAIN[r.id] ?? r.help} (${r.nodes.length}${at ? `: ${at}` : ""})`;
  });
  const more = sorted.length > 4 ? `; and ${sorted.length - 4} more kinds` : "";
  return { id: "a11y", ok: false, title: `${count} accessibility ${count === 1 ? "problem" : "problems"}`, detail: lines.join("; ") + more };
}
