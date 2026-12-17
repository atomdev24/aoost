import { useSyncExternalStore } from "react";
import type { Page } from "../../schema";
import { onServerMessage } from "../socket";
import { getState, subscribe } from "../store";
import { getOthers } from "../presence/store";
import { tryoutOn } from "./settings";

/**
 * Who changed what (a try-out, EDITOR-TRYOUTS.md): blocks a teammate or Claude changed while you
 * had the page open keep a mark with their name, so you can see where they've been. A mark goes
 * when you select the block, after ten minutes, or when the try-out is turned off. Kept for this
 * tab only.
 */
export type EditMark = { id: string; pageId: string; name: string; color: string; at: number };

export const CLAUDE_COLOR = "#D97757";
const SOMEONE_COLOR = "#0A84FF";
export const MARK_LIFE_MS = 10 * 60 * 1000;

let marks: EditMark[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const put = (next: EditMark[]) => {
  marks = next;
  emit();
};

/** The ids of a page's sections and blocks. */
const idsOf = (page: Page) => new Set([...page.sections.flatMap((s) => [s.id, ...s.children.map((n) => n.id)]), ...(page.overlays ?? []).map((o) => o.node.id)]);

export function whoIs(origin: string): { name: string; color: string } {
  if (origin === "mcp") return { name: "Claude", color: CLAUDE_COLOR };
  const o = getOthers().find((x) => x.clientId === origin);
  return o ? { name: o.name, color: o.color } : { name: "Someone", color: SOMEONE_COLOR };
}

/** Note the blocks an edit from elsewhere changed (newest mark wins). */
export function noteEdit(origin: string, changed: string[], pages: Page[], now = Date.now()) {
  if (!changed.length) return;
  const who = whoIs(origin);
  const add: EditMark[] = [];
  for (const id of changed) {
    const page = pages.find((p) => idsOf(p).has(id)) ?? getState()?.site?.pages.find((p) => idsOf(p).has(id));
    if (page) add.push({ id, pageId: page.id, ...who, at: now });
  }
  if (!add.length) return;
  const fresh = new Set(add.map((m) => m.id));
  put([...marks.filter((m) => !fresh.has(m.id)), ...add]);
}

export const clearEditMarks = () => put([]);
export const getEditMarks = () => marks;

onServerMessage((msg) => {
  if (msg.type !== "ops" || !tryoutOn("edits")) return;
  if (msg.origin === getState().clientId || msg.origin === "sync" || msg.origin === "demo-reset") return;
  noteEdit(msg.origin, msg.changedNodeIds ?? [], msg.ops.flatMap((o) => (o.op === "putPage" ? [o.page] : [])));
});

// Selecting a marked block means you've seen it.
let lastSelection: string[] = [];
subscribe(() => {
  const sel = getState().selection;
  if (sel === lastSelection) return;
  lastSelection = sel;
  if (marks.some((m) => sel.includes(m.id))) put(marks.filter((m) => !sel.includes(m.id)));
});

/** The marks still standing (older ones fall away). */
export const liveMarks = (all: EditMark[], now = Date.now()) => all.filter((m) => now - m.at < MARK_LIFE_MS);

export const useEditMarks = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => marks,
  );
