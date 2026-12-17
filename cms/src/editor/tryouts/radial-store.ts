import { useSyncExternalStore } from "react";

/**
 * The radial menu's state (the menu itself loads later: RadialMenu.tsx). Holding Q opens it at
 * the pointer; letting go runs the action under the pointer. The pointer is followed on the
 * editor and inside the page frames (board/keys.ts passes their moves on in screen pixels).
 */
export type RadialState = { x: number; y: number; openedAt: number; held: boolean } | null;

let state: RadialState = null;
let pointer = typeof window === "undefined" ? { x: 0, y: 0 } : { x: innerWidth / 2, y: innerHeight / 2 };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
let onRelease: (() => void) | null = null;

export const notePointer = (x: number, y: number) => {
  pointer = { x, y };
};
// On the window, capturing: it hears every move before anything on the board can stop it.
if (typeof window !== "undefined")
  window.addEventListener(
    "pointermove",
    // Only real moves: the page frame passes copies of its own moves up (for dragging), in its pixels.
    (e) => e.isTrusted && notePointer(e.clientX, e.clientY),
    { capture: true, passive: true },
  );
export const getPointer = () => pointer;

/** Q went down: open at the pointer (a repeat while held does nothing). */
export function holdRadial() {
  if (state) return;
  state = { x: pointer.x, y: pointer.y, openedAt: performance.now(), held: true };
  emit();
}
/** Q came up: the open menu runs what's under the pointer, or stays open after a quick tap. */
export function releaseRadial() {
  if (!state?.held) return;
  state = { ...state, held: false };
  emit();
  onRelease?.();
}
export function closeRadial() {
  if (!state) return;
  state = null;
  emit();
}
/** The menu says what letting go of Q does. */
export const setRadialRelease = (fn: (() => void) | null) => {
  onRelease = fn;
};
export const getRadial = () => state;
export const useRadial = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => state,
  );
