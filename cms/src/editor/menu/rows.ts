import type { ActionId } from "../commands/registry";

/**
 * Rows of the editor's right-click menu (ContextMenu.tsx draws them; it loads later, so the shapes
 * and helpers live here where the board, Layers, Pages and Media can use them up front).
 * `action` runs a command and shows its keys; `run` calls a function; `sub` opens a side menu.
 * `danger` rows ignore a press in the first moment after the menu opens.
 */
export type Row =
  | { kind: "action"; id: ActionId; label?: string; enabled?: boolean; danger?: boolean }
  | { kind: "run"; label: string; run: () => void; enabled?: boolean; danger?: boolean; keys?: string; checked?: boolean }
  | { kind: "sub"; label: string; rows: Row[] }
  | { kind: "sep" };

export const act = (id: ActionId, extra: Partial<Extract<Row, { kind: "action" }>> = {}): Row => ({ kind: "action", id, ...extra });
export const SEP: Row = { kind: "sep" };
export const runRow = (label: string, run: () => void, extra: Partial<Extract<Row, { kind: "run" }>> = {}): Row => ({ kind: "run", label, run, ...extra });
