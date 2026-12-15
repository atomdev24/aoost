/**
 * Keeps typing from turning into shortcuts (usability test, 15 Dec 2026). Someone who types a
 * sentence while a block is only selected used to set off one-letter shortcuts: an image, a new
 * section, the comment tool, the Pages panel. Three rules:
 *
 * 1. In Simple mode, a letter typed on a selected text block opens the text and goes into it
 *    (like Keynote), and there are no one-letter shortcuts at all (? still opens the cheat sheet).
 * 2. In Full mode the one-letter tools stay (T, R, O… with text selected too, as in Figma).
 * 3. In Full mode, a letter that comes fast after another letter is typing, not a shortcut.
 */

/** How close two letters must be to count as typing (a fast typist is ~150 ms apart). */
export const BURST_MS = 600;

type KeyLike = { key: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean };

/** A plain printable character: a letter, digit or punctuation, without ⌘, Ctrl or Alt. */
export const isPrintable = (e: KeyLike) => e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey && !e.altKey;

/** One-letter shortcuts (tools and panels) that Simple mode switches off. "?" and "/" stay. */
export const isLetterShortcut = (e: KeyLike) => isPrintable(e) && /^[a-z]$/i.test(e.key);

let lastLetterAt = -Infinity;

/**
 * Call on every key press the editor sees (before shortcuts). Returns true when this letter is
 * part of a burst of typing, so it must not run a shortcut.
 */
export function inTypingBurst(e: KeyLike, now = performance.now()): boolean {
  if (!isPrintable(e)) {
    // Shift, ⌘ and the like on their own don't end it (Shift L, or a capital letter mid-word).
    if (!["Shift", "Meta", "Control", "Alt", "CapsLock"].includes(e.key)) endBurst();
    return false;
  }
  const burst = now - lastLetterAt < BURST_MS;
  lastLetterAt = now;
  return burst;
}

/** A click, a drag or a key that isn't a letter (Esc, Enter, arrows) ends a burst of typing. */
export function endBurst() {
  lastLetterAt = -Infinity;
}

/** Shortcuts that add something to the page wait this long, and a following letter cancels them. */
export const ADD_DELAY_MS = 350;
export const ADDS_TO_PAGE = new Set(["tool.frame", "tool.image"]);

let pendingAdd: ReturnType<typeof setTimeout> | null = null;
/** Run an adding shortcut after ADD_DELAY_MS unless typing follows. */
export function deferAdd(run: () => void) {
  cancelAdd();
  pendingAdd = setTimeout(() => {
    pendingAdd = null;
    run();
  }, ADD_DELAY_MS);
}
/** A letter arrived: whatever adding shortcut was waiting was really typing. Returns true if one was cancelled. */
export function cancelAdd(): boolean {
  if (!pendingAdd) return false;
  clearTimeout(pendingAdd);
  pendingAdd = null;
  return true;
}

/** Tests only. */
export const resetTypingGuard = () => {
  lastLetterAt = -Infinity;
};
