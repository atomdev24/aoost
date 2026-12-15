import type { Node, Page, Site } from "../schema";
import { languageName, translatable } from "./i18n";

/**
 * Translation watch (AUTOMATIONS.md, piece 3). When the main language of a block changes after a
 * language was translated, that language's words for the block are out of date. The server keeps
 * a snapshot of the words (main and each language) and compares the draft against it every 15
 * minutes. An entry clears when that language's words change, or someone marks them still right.
 */
export type Snapshot = Record<string, { main: string; tr: Record<string, string> }>;
export type Stale = { pageId: string; nodeId: string; lang: string; at: number };
export type WatchState = { snap: Snapshot | null; stale: Stale[] };

const WORDS = /text|title|label|heading|line|caption|body|alt|byline|excerpt|name|description|rich/i;
const nodes = (p: Page): Node[] => [...p.sections.flatMap((s) => s.children), ...p.overlays.map((o) => o.node)];
/** The words in a block's content (what gets translated), as one comparable string. */
export const words = (content: Record<string, unknown>) =>
  JSON.stringify(Object.keys(content).sort().filter((k) => WORDS.test(k)).map((k) => [k, content[k]]));

export function snapshot(site: Site): Snapshot {
  const out: Snapshot = {};
  for (const p of site.pages) {
    if (!translatable(p) || !p.translations || !Object.keys(p.translations).length) continue;
    for (const n of nodes(p)) {
      const tr: Record<string, string> = {};
      for (const [lang, t] of Object.entries(p.translations)) if (t.content[n.id]) tr[lang] = JSON.stringify(t.content[n.id]);
      out[`${p.id}/${n.id}`] = { main: words(n.content as Record<string, unknown>), tr };
    }
  }
  return out;
}

const key = (s: Pick<Stale, "pageId" | "nodeId" | "lang">) => `${s.pageId}/${s.nodeId}/${s.lang}`;

/** Compare the draft with the last snapshot: what went out of date, and what's still out of date. */
export function watch(state: WatchState, site: Site, now: number): { state: WatchState; fresh: Stale[] } {
  const snap = snapshot(site);
  if (!state.snap) return { state: { snap, stale: [] }, fresh: [] };
  const prev = state.snap;
  const fresh: Stale[] = [];
  const have = new Set(state.stale.map(key));
  for (const [id, cur] of Object.entries(snap)) {
    const old = prev[id];
    if (!old || old.main === cur.main) continue;
    const [pageId, nodeId] = id.split("/") as [string, string];
    for (const [lang, tr] of Object.entries(cur.tr)) {
      // Changed in the same run as the main language: someone translated it together, fine.
      if (old.tr[lang] !== tr) continue;
      const s = { pageId, nodeId, lang, at: now };
      if (!have.has(key(s))) fresh.push(s), have.add(key(s));
    }
  }
  // Still out of date: the block and its translation are there, and the translation hasn't changed.
  const kept = state.stale.filter((s) => {
    const id = `${s.pageId}/${s.nodeId}`;
    const cur = snap[id];
    return cur?.tr[s.lang] !== undefined && cur.tr[s.lang] === prev[id]?.tr[s.lang];
  });
  return { state: { snap, stale: [...kept, ...fresh] }, fresh };
}

/** "Still right": drop entries without waiting for the words to change. */
export const dismiss = (state: WatchState, items: Pick<Stale, "pageId" | "nodeId" | "lang">[]): WatchState => {
  const drop = new Set(items.map(key));
  return { ...state, stale: state.stale.filter((s) => !drop.has(key(s))) };
};

/** One line per page for a notice: "Home: Spanish, French (2 blocks)". */
export function staleSummary(stale: Stale[], site: Site): string[] {
  const byPage = new Map<string, { langs: Set<string>; blocks: Set<string> }>();
  for (const s of stale) {
    const e = byPage.get(s.pageId) ?? { langs: new Set(), blocks: new Set() };
    e.langs.add(s.lang);
    e.blocks.add(s.nodeId);
    byPage.set(s.pageId, e);
  }
  const titles = new Map(site.pages.map((p) => [p.id, p.title]));
  return [...byPage].map(([id, e]) => `${titles.get(id) ?? id}: ${[...e.langs].map(languageName).join(", ")} (${e.blocks.size} ${e.blocks.size === 1 ? "block" : "blocks"})`);
}
