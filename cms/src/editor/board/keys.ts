import { getPalette } from "../commands/palette-store";
import { runAction } from "../commands/run";
import { matchShortcut } from "../commands/shortcuts";
import { closeFlyout, getRailState } from "../workspace/rail-store";
import { selectBlock } from "./bridge";
import { getBoard, setSpaceDown } from "./store";
import { setCommentMode, toggleCommentMode } from "../comments/mode";
import { runTool, type Tool } from "./tools";
import { panelStyle } from "../display";
import { isDrawTool, setDraw, stopDraw } from "./draw-state";
import { ADDS_TO_PAGE, cancelAdd, deferAdd, endBurst, inTypingBurst, isLetterShortcut, isPrintable } from "../commands/typing-guard";
import { getMode } from "../workspace/mode";
import { currentPage, getState } from "../store";
import { locate } from "../../model/page-ops";
import { getRichEdit, startRichEdit, typeIntoRichEdit } from "../rich/edit-store";
import { showTip } from "../tips/tips";
import { closeRadial, getRadial, holdRadial, notePointer, releaseRadial } from "../tryouts/radial-store";
import { tryoutOn } from "../tryouts/settings";

/**
 * Keyboard for the whole workspace, attached to the editor's document and to
 * every frame's document (keys pressed while a frame has focus land there).
 * The keys are in commands/shortcuts.ts and what they run in commands/run.ts;
 * the cheat sheet (?) lists them all.
 */
let onTool: ((tool: Tool) => void) | null = null;
export const setToolListener = (fn: ((tool: Tool) => void) | null) => {
  onTool = fn;
};

const typing = (doc: Document) => {
  const el = doc.activeElement as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
};

/**
 * A field that edits the page: the inspector, the panels, or text typed straight into a frame.
 * ⌘Z there is the editor's undo, not the browser's: the browser's own field undo counted the
 * editor rewriting the field as a step, so a second ⌘Z put the undone typing back.
 */
const PAGE_FIELDS = ".ed-inspector, .ed-flyout, [data-page-field]";
const pageField = (doc: Document) => {
  const el = doc.activeElement as HTMLElement | null;
  if (!el) return false;
  // Text being edited in place keeps its own undo (the edit is saved as one step when it ends).
  if (el.closest("[data-rich-editing]")) return false;
  if (el.isContentEditable && doc !== document) return true;
  // Search boxes keep the browser's own undo: typing a search isn't an edit.
  if (el.matches('input[type="search"], [role="searchbox"], [role="combobox"]')) return false;
  return !!el.closest(PAGE_FIELDS);
};
const HISTORY = new Set(["history.undo", "history.redo"]);

export function applyTool(tool: Tool) {
  onTool?.(tool);
  // Text and the shapes are drawn: arm the tool, and DrawLayer takes the next drag on the board.
  if (isDrawTool(tool)) {
    setCommentMode(false);
    return setDraw(tool);
  }
  stopDraw();
  if (tool === "comment") return toggleCommentMode();
  if (tool !== "claude") setCommentMode(false);
  if (tool === "select" || tool === "claude") return;
  const id = runTool(tool);
  if (id) selectBlock(id);
}

/** The selected block, if it's one unlocked Text block that isn't being edited yet. */
function selectedText(): string | null {
  const s = getState();
  if (s.selection.length !== 1 || getRichEdit()) return null;
  const at = locate(currentPage(s), s.selection[0]!);
  const node = at?.kind === "node" ? at.node : at?.kind === "overlay" ? at.overlay.node : null;
  return node?.type === "Text" && !node.locked ? node.id : null;
}

export function attachKeys(doc: Document): () => void {
  const down = (e: KeyboardEvent) => {
    // The radial menu is open: Esc closes it, its own keys (arrows, Enter) go to it, nothing else runs.
    if (getRadial()) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeRadial();
      } else if (e.key.toLowerCase() === "q") e.preventDefault();
      return;
    }
    // Typing must never turn into shortcuts (commands/typing-guard.ts).
    const inField = typing(doc) || !!(doc.activeElement as HTMLElement | null)?.closest?.("[data-rich-editing]");
    const burst = !inField && inTypingBurst(e);
    if (burst && cancelAdd()) showTip("typing");
    // Letters typed while a text block is still opening go into it too.
    if (!inField && (isPrintable(e) || e.key === " ") && typeIntoRichEdit(e.key)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    // Simple mode: a letter on a selected text block opens the text and goes in. (Full mode keeps
    // its one-letter tools, T, R, O…, with text selected; Enter or a double-click edits there.)
    if (!inField && getMode() === "simple" && isPrintable(e) && e.key !== "?" && e.key !== "/") {
      const text = selectedText();
      if (text) {
        e.preventDefault();
        e.stopImmediatePropagation();
        startRichEdit(text, getState().bp, { type: e.key });
        return;
      }
    }
    const sc = matchShortcut(e);
    if (!sc) return;
    if (!inField && isLetterShortcut(e)) {
      // Simple mode has no one-letter shortcuts; in Full, a letter right after another is typing.
      if (getMode() === "simple") return;
      if (burst) {
        e.preventDefault();
        showTip("typing");
        return;
      }
    }
    // Text edited in place has its own keys (⌘A, ⌘K for a link, ⌘Z…); only Save reaches the editor.
    if ((doc.activeElement as HTMLElement | null)?.closest?.("[data-rich-editing]") && sc.id !== "draft.save") return;
    if (typing(doc) && !sc.whileTyping && !(HISTORY.has(sc.id) && pageField(doc))) return;
    // The cheat sheet is up: only ? (and its own Esc) reach the editor.
    if (getPalette().cheat && sc.id !== "help.shortcuts" && sc.id !== "palette.open") return;
    // Holding Q opens the radial menu (a try-out); letting go runs what's under the pointer.
    if (sc.id === "radial.hold") {
      if (!tryoutOn("radial")) return;
      e.preventDefault();
      if (!e.repeat) holdRadial();
      return;
    }
    if (sc.id === "canvas.pan") {
      e.preventDefault();
      if (!e.repeat) setSpaceDown(true);
      return;
    }
    // Esc first closes an unpinned flyout, then steps out of the selection.
    if (sc.id === "block.stepOut") {
      const rail = getRailState();
      // Docked panels stay open (like Figma's), so there Esc goes straight to the selection.
      const docked = panelStyle() === "docked" && innerWidth >= 768;
      if (!rail.pinned && rail.active && !docked) {
        e.preventDefault();
        e.stopPropagation();
        closeFlyout();
        return;
      }
    }
    // Undo from inside a page field: leave the field first, so it shows the undone value
    // (a field keeps its own text while it has the cursor).
    if (HISTORY.has(sc.id) && typing(doc) && pageField(doc)) (doc.activeElement as HTMLElement).blur();
    if (sc.action && ADDS_TO_PAGE.has(sc.action) && isLetterShortcut(e)) {
      // F and I add a block: wait a moment, so the first letter of a typed word doesn't.
      const action = sc.action;
      e.preventDefault();
      e.stopImmediatePropagation();
      deferAdd(() => void runAction(action));
      return;
    }
    if (!sc.action || !runAction(sc.action)) return;
    // Ours, not the browser's (⌘1–4, ⌘+/−, ⌘D, ⌘K…) and not Puck's (⌘Z, Delete).
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const up = (e: KeyboardEvent) => {
    if (e.code === "Space" && getBoard().spaceDown) setSpaceDown(false);
    if (e.key.toLowerCase() === "q") releaseRadial();
  };
  const blur = () => {
    setSpaceDown(false);
    if (doc === document) closeRadial();
  };
  // Inside a page frame the pointer is in the frame's own pixels, and the frame is zoomed with the board: pass on where it is here.
  const frame = doc !== document;
  const frameEl = frame ? (doc.defaultView?.frameElement as HTMLElement | null) : null;
  const move = (e: PointerEvent) => {
    if (!frameEl || !e.isTrusted) return;
    const r = frameEl.getBoundingClientRect();
    const k = r.width / (frameEl.clientWidth || r.width);
    notePointer(r.left + e.clientX * k, r.top + e.clientY * k);
  };
  doc.addEventListener("keydown", down, true);
  doc.addEventListener("keyup", up, true);
  doc.addEventListener("pointerdown", endBurst, true);
  if (frame) doc.defaultView?.addEventListener("pointermove", move, { capture: true, passive: true });
  doc.defaultView?.addEventListener("blur", blur);
  return () => {
    doc.removeEventListener("keydown", down, true);
    doc.removeEventListener("keyup", up, true);
    doc.removeEventListener("pointerdown", endBurst, true);
    doc.defaultView?.removeEventListener("pointermove", move, true);
    doc.defaultView?.removeEventListener("blur", blur);
  };
}
