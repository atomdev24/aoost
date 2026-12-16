/**
 * When a still picture (stills.ts) may be taken. Drawing one blocks the editor for a moment
 * (about 0.1 s here, up to half a second for a tall page on a laptop), and that can't be stopped
 * once the browser has started it. So a picture is only started after a real quiet moment (no
 * wheel, pointer or key input in any frame for QUIET_MS, and the board not moving), and the
 * capture checks again before each blocking step, giving up if someone has started working.
 */
export const QUIET_MS = 1200;

let lastInput = -Infinity;
const watched = new WeakSet<Window>();
const INPUTS = ["pointerdown", "pointermove", "wheel", "keydown", "touchstart", "gesturestart"] as const;

/** Notes the time of the latest input (pointer moves only while a button is down). */
export function noteInput(e?: Event, now = performance.now()) {
  if (e && e.type === "pointermove" && !(e as PointerEvent).buttons) return;
  lastInput = now;
}

/** Listens for input in a window (the editor's own, and each frame's: their events don't reach the editor). */
export function watchInput(win: Window | null | undefined) {
  if (!win || watched.has(win)) return;
  watched.add(win);
  for (const type of INPUTS) win.addEventListener(type, (e) => noteInput(e), { capture: true, passive: true });
}

export type BoardMotion = { moving: boolean; interacting: boolean };

/** Quiet enough to start (or carry on with) a picture. */
export const isQuiet = (board: BoardMotion, now = performance.now(), last = lastInput) => !board.moving && !board.interacting && now - last >= QUIET_MS;

/** How long to wait before it could be quiet (0 when it is). */
export const waitForQuiet = (board: BoardMotion, now = performance.now(), last = lastInput) =>
  isQuiet(board, now, last) ? 0 : board.moving || board.interacting ? 400 : Math.max(50, QUIET_MS - (now - last));

/** Thrown by a capture that gave up because someone started working; the frame is tried again later. */
export class CaptureStopped extends Error {
  constructor() {
    super("capture stopped: the board is in use");
  }
}

/** A frame's height counts as changed only past a few pixels (fonts and images settling wobble it). */
export const heightChanged = (a: number | undefined, b: number | undefined) => (a === undefined) !== (b === undefined) || Math.abs((a ?? 0) - (b ?? 0)) >= 4;

/** Only for tests. */
export const resetInput = () => void (lastInput = -Infinity);
