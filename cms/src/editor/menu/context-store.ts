import { useSyncExternalStore } from "react";
import type { Breakpoint } from "../../schema";
import type { Row } from "./rows";

/**
 * The right-click menu: where it opens and what was clicked. On the page it's a block, a section
 * or empty page (rows come from ContextMenu's rowsFor, with `extra` rows on top, e.g. Rename from
 * Layers). Anywhere else in the editor (board, frame labels, version headers, Pages, Media) the
 * caller hands over its own rows.
 */
export type ContextTarget =
  | { x: number; y: number; id: string | null; kind: "node" | "section" | "page"; extra?: Row[]; bp?: Breakpoint }
  | { x: number; y: number; kind: "custom"; label: string; rows: Row[]; id?: undefined };

let state: ContextTarget | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function openContextMenu(t: ContextTarget) {
  state = t;
  emit();
}
export function closeContextMenu() {
  if (!state) return;
  state = null;
  emit();
}

type PointerLike = { clientX: number; clientY: number; preventDefault(): void; stopPropagation(): void };

/** Open the editor's menu at the pointer with these rows (an onContextMenu handler). */
export function openRowsMenu(e: PointerLike, label: string, rows: Row[]) {
  e.preventDefault();
  e.stopPropagation();
  if (!rows.length) return;
  openContextMenu({ x: e.clientX, y: e.clientY, kind: "custom", label, rows });
}

export const getContextMenu = () => state;
export const useContextMenu = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => state,
  );
