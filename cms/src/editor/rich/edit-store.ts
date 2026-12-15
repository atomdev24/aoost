import { useSyncExternalStore } from "react";

/** Which text block is being edited in place on the canvas (one at a time), and on which screen size. */
type RichEdit = { id: string; bp: string; selectAll?: boolean; type?: string } | null;
let current: RichEdit = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const getRichEdit = () => current;
/**
 * Start typing in a text block; `selectAll` selects its words first (a new text box, so typing
 * replaces the placeholder). `type` is a letter pressed while the block was only selected: it
 * opens the text and lands at the end, so typing on a selected text block never runs a shortcut.
 */
export function startRichEdit(id: string, bp: string, opts: { selectAll?: boolean; type?: string } = {}) {
  if (current?.id === id && current.bp === bp) return;
  current = { id, bp, ...(opts.selectAll ? { selectAll: true } : {}), ...(opts.type ? { type: opts.type } : {}) };
  emit();
}
/**
 * Letters that arrive after typing opened the text but before its editor has the cursor: kept in
 * `type` until the editor mounts, then handed to it through the sink it registers.
 */
let typeSink: ((text: string) => void) | null = null;
export const setTypeSink = (fn: ((text: string) => void) | null) => {
  typeSink = fn;
};
export function typeIntoRichEdit(text: string): boolean {
  if (!current?.type) return false;
  if (typeSink) typeSink(text);
  else current = { ...current, type: current.type + text };
  return true;
}
export function stopRichEdit() {
  if (!current) return;
  current = null;
  emit();
}
export const useRichEdit = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => current,
    () => current,
  );

/** Words inside another block being edited in place: which block, which field, and the elements showing it. */
export type FieldEdit = { id: string; bp: string; path: (string | number)[]; value: string; els: HTMLElement[]; single: boolean; marks: boolean };
let field: FieldEdit | null = null;
const fieldSubs = new Set<() => void>();
export const getFieldEdit = () => field;
export function startFieldEdit(next: FieldEdit) {
  field = next;
  fieldSubs.forEach((f) => f());
}
export function stopFieldEdit() {
  if (!field) return;
  field = null;
  fieldSubs.forEach((f) => f());
}
export const useFieldEdit = () =>
  useSyncExternalStore(
    (f) => (fieldSubs.add(f), () => void fieldSubs.delete(f)),
    () => field,
    () => field,
  );
