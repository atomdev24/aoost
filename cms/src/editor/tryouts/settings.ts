import { useSyncExternalStore } from "react";

/**
 * Try-outs (EDITOR-TRYOUTS.md): ideas from the UI research to live with before they become
 * part of the editor. Each can be turned off in the "…" menu; the choice is kept per browser.
 * - radial: hold Q for a ring of the actions used most, release over one to run it.
 * - edits: blocks someone else (a teammate or Claude) changed keep a mark with their name.
 */
export type Tryout = "radial" | "edits";
export const TRYOUTS: { id: Tryout; name: string; hint: string }[] = [
  { id: "radial", name: "Radial menu (hold Q)", hint: "Hold Q over the board for the actions you use most; let go over one to run it" },
  { id: "edits", name: "Show others' edits", hint: "Blocks a teammate or Claude changed keep a mark with their name until you select them" },
];
const KEY = "aoost.tryouts";
type State = Record<Tryout, boolean>;
const DEFAULTS: State = { radial: true, edits: true };

function read(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<State>;
    return { radial: saved.radial ?? DEFAULTS.radial, edits: saved.edits ?? DEFAULTS.edits };
  } catch {
    return { ...DEFAULTS };
  }
}

let state = read();
const listeners = new Set<() => void>();
export const tryoutOn = (t: Tryout) => state[t];
export function setTryout(t: Tryout, on: boolean) {
  state = { ...state, [t]: on };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* kept for this load only */
  }
  listeners.forEach((l) => l());
}
export const useTryouts = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => state,
  );
