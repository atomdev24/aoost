import type { Node, Page, Site } from "../schema";
import type { Op } from "./ops";

type Part = { id: string; json: string };

/** Each section (without its blocks) and each block (without its inner blocks), in page order. */
function parts(page: Page): Part[] {
  const out: Part[] = [];
  const walk = (n: Node) => {
    const kids = (n as Node & { children?: Node[] }).children;
    out.push({ id: n.id, json: JSON.stringify({ ...n, children: undefined }) });
    if (Array.isArray(kids)) kids.forEach(walk);
  };
  for (const s of page.sections) {
    out.push({ id: s.id, json: JSON.stringify({ ...s, children: undefined }) });
    s.children.forEach(walk);
  }
  for (const o of page.overlays ?? []) walk(o.node);
  return out;
}

/**
 * The blocks and sections a set of incoming ops adds or changes, compared with the site as it is
 * before they apply. What another editor's save carries (a whole page) comes down to the few
 * blocks they actually touched, so the editor can flash and mark just those.
 */
export function editedNodeIds(before: Site, ops: Op[]): string[] {
  const out: string[] = [];
  for (const o of ops) {
    if (o.op !== "putPage") continue;
    const old = new Map(parts(before.pages.find((p) => p.id === o.page.id) ?? { ...o.page, sections: [], overlays: [] }).map((p) => [p.id, p.json]));
    for (const p of parts(o.page)) if (old.get(p.id) !== p.json) out.push(p.id);
  }
  return [...new Set(out)];
}
