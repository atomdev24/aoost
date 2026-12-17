import type { ActionId, Group } from "./registry";

/**
 * The keyboard map (Alex confirmed this list). A combo matches on `key`
 * (e.key, lower-cased) or `code` (e.code, for keys whose character changes
 * with Shift). `mod` is ⌘ on a Mac and Ctrl elsewhere.
 */
export type Combo = { key?: string; code?: string; mod?: boolean; shift?: boolean | "any"; alt?: boolean };

export type Shortcut = {
  id: string;
  /** What it runs; none for held keys (Space-drag) the board handles itself. */
  action?: ActionId;
  group: Group;
  label: string;
  /** How it's written, in order: "mod", "shift", then keys. */
  keys: string[];
  combos: Combo[];
  /** Also fires while typing in a field (only ⌘ shortcuts may). */
  whileTyping?: boolean;
};

const one = (action: ActionId, group: Group, label: string, key: string, extra: Partial<Shortcut> = {}): Shortcut => ({
  id: action,
  action,
  group,
  label,
  keys: [key.toUpperCase()],
  combos: [{ key }],
  ...extra,
});

export const SHORTCUTS: Shortcut[] = [
  { id: "palette.open", action: "palette.open", group: "Palette and help", label: "Search and commands", keys: ["mod", "K"], combos: [{ key: "k", mod: true }], whileTyping: true },
  { id: "radial.hold", group: "Palette and help", label: "Radial menu (hold, try-out)", keys: ["Q"], combos: [{ key: "q" }] },
  { id: "help.shortcuts", action: "help.shortcuts", group: "Palette and help", label: "Keyboard shortcuts", keys: ["?"], combos: [{ key: "?", shift: "any" }] },

  one("tool.select", "Tools", "Select", "v"),
  one("tool.frame", "Tools", "Frame", "f"),
  one("tool.text", "Tools", "Text", "t"),
  one("tool.rect", "Tools", "Rectangle", "r"),
  one("tool.ellipse", "Tools", "Ellipse", "o"),
  { id: "tool.line", action: "tool.line", group: "Tools", label: "Line", keys: ["shift", "L"], combos: [{ key: "l", shift: true }] },
  one("tool.image", "Tools", "Image", "i"),
  one("tool.comment", "Tools", "Comment", "c"),

  { id: "canvas.pan", group: "Canvas", label: "Pan (hold and drag)", keys: ["Space"], combos: [{ code: "Space" }] },
  { id: "canvas.zoomIn", action: "canvas.zoomIn", group: "Canvas", label: "Zoom in", keys: ["mod", "+"], combos: [{ key: "=", mod: true, shift: "any" }, { key: "+", mod: true, shift: "any" }] },
  { id: "canvas.zoomOut", action: "canvas.zoomOut", group: "Canvas", label: "Zoom out", keys: ["mod", "−"], combos: [{ key: "-", mod: true, shift: "any" }, { key: "_", mod: true, shift: "any" }] },
  { id: "canvas.zoom100", action: "canvas.zoom100", group: "Canvas", label: "Zoom to 100%", keys: ["mod", "0"], combos: [{ key: "0", mod: true }] },
  { id: "canvas.fitAll", action: "canvas.fitAll", group: "Canvas", label: "Fit all", keys: ["shift", "1"], combos: [{ code: "Digit1", shift: true }] },
  { id: "canvas.fitSelection", action: "canvas.fitSelection", group: "Canvas", label: "Zoom to the selection", keys: ["shift", "2"], combos: [{ code: "Digit2", shift: true }] },
  { id: "frame.widescreen", action: "frame.widescreen", group: "Canvas", label: "Widescreen frame", keys: ["mod", "1"], combos: [{ code: "Digit1", mod: true }] },
  { id: "frame.desktop", action: "frame.desktop", group: "Canvas", label: "Desktop frame", keys: ["mod", "2"], combos: [{ code: "Digit2", mod: true }] },
  { id: "frame.tablet", action: "frame.tablet", group: "Canvas", label: "Tablet frame", keys: ["mod", "3"], combos: [{ code: "Digit3", mod: true }] },
  { id: "frame.mobile", action: "frame.mobile", group: "Canvas", label: "Mobile frame", keys: ["mod", "4"], combos: [{ code: "Digit4", mod: true }] },
  { id: "canvas.grid", action: "canvas.grid", group: "Canvas", label: "Dot grid", keys: ["'"], combos: [{ key: "'" }, { code: "Quote" }] },

  { id: "block.duplicate", action: "block.duplicate", group: "Blocks", label: "Duplicate", keys: ["mod", "D"], combos: [{ key: "d", mod: true }] },
  { id: "block.delete", action: "block.delete", group: "Blocks", label: "Delete", keys: ["Delete"], combos: [{ key: "delete" }, { key: "backspace" }] },
  { id: "block.copy", action: "block.copy", group: "Blocks", label: "Copy", keys: ["mod", "C"], combos: [{ key: "c", mod: true }] },
  { id: "block.cut", action: "block.cut", group: "Blocks", label: "Cut", keys: ["mod", "X"], combos: [{ key: "x", mod: true }] },
  { id: "block.paste", action: "block.paste", group: "Blocks", label: "Paste", keys: ["mod", "V"], combos: [{ key: "v", mod: true }] },
  { id: "block.copyStyle", action: "block.copyStyle", group: "Blocks", label: "Copy style", keys: ["alt", "mod", "C"], combos: [{ code: "KeyC", mod: true, alt: true }] },
  { id: "block.pasteStyle", action: "block.pasteStyle", group: "Blocks", label: "Paste style", keys: ["alt", "mod", "V"], combos: [{ code: "KeyV", mod: true, alt: true }] },
  { id: "layer.forward", action: "layer.forward", group: "Blocks", label: "Bring forward", keys: ["mod", "]"], combos: [{ code: "BracketRight", mod: true }] },
  { id: "layer.backward", action: "layer.backward", group: "Blocks", label: "Send backward", keys: ["mod", "["], combos: [{ code: "BracketLeft", mod: true }] },
  { id: "layer.front", action: "layer.front", group: "Blocks", label: "Bring to front", keys: ["alt", "mod", "]"], combos: [{ code: "BracketRight", mod: true, alt: true }] },
  { id: "layer.back", action: "layer.back", group: "Blocks", label: "Send to back", keys: ["alt", "mod", "["], combos: [{ code: "BracketLeft", mod: true, alt: true }] },
  { id: "layer.group", action: "layer.group", group: "Blocks", label: "Group layers", keys: ["mod", "G"], combos: [{ code: "KeyG", mod: true }] },
  { id: "layer.ungroup", action: "layer.ungroup", group: "Blocks", label: "Ungroup", keys: ["mod", "shift", "G"], combos: [{ code: "KeyG", mod: true, shift: true }] },
  { id: "block.moveUp", action: "block.moveUp", group: "Blocks", label: "Move up", keys: ["mod", "↑"], combos: [{ key: "arrowup", mod: true }] },
  { id: "block.moveDown", action: "block.moveDown", group: "Blocks", label: "Move down", keys: ["mod", "↓"], combos: [{ key: "arrowdown", mod: true }] },
  { id: "block.hide", action: "block.hide", group: "Blocks", label: "Hide on this size", keys: ["mod", "shift", "H"], combos: [{ key: "h", mod: true, shift: true }] },
  { id: "block.edit", action: "block.edit", group: "Blocks", label: "Edit or adjust", keys: ["Enter"], combos: [{ key: "enter" }] },
  { id: "block.stepOut", action: "block.stepOut", group: "Blocks", label: "Step out", keys: ["Esc"], combos: [{ key: "escape" }] },

  one("panel.layers", "Panels", "Layers", "l"),
  one("panel.pages", "Panels", "Pages", "p"),
  one("panel.media", "Panels", "Media", "m"),
  one("panel.insert", "Panels", "Add (Insert)", "a"),
  { id: "insert.quick", action: "insert.quick", group: "Panels", label: "Quick insert", keys: ["/"], combos: [{ key: "/" }] },

  { id: "history.undo", action: "history.undo", group: "History and publishing", label: "Undo", keys: ["mod", "Z"], combos: [{ key: "z", mod: true }] },
  { id: "history.redo", action: "history.redo", group: "History and publishing", label: "Redo", keys: ["mod", "shift", "Z"], combos: [{ key: "z", mod: true, shift: true }] },
  { id: "draft.save", action: "draft.save", group: "History and publishing", label: "Save the draft", keys: ["mod", "S"], combos: [{ key: "s", mod: true }], whileTyping: true },
  { id: "publish.sheet", action: "publish.sheet", group: "History and publishing", label: "Publish sheet", keys: ["mod", "shift", "P"], combos: [{ key: "p", mod: true, shift: true }], whileTyping: true },
];

type KeyLike = { key: string; code: string; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean };

const fits = (c: Combo, e: KeyLike) => {
  const mod = e.metaKey || e.ctrlKey;
  if (!!c.mod !== mod) return false;
  if (!!c.alt !== e.altKey) return false;
  if (c.shift !== "any" && !!c.shift !== e.shiftKey) return false;
  if (c.code) return e.code === c.code;
  return e.key.toLowerCase() === c.key;
};

/** The shortcut a key press means, if any. Alt combinations are left to the browser and the fields, except the few listed with alt. */
export function matchShortcut(e: KeyLike): Shortcut | null {
  return SHORTCUTS.find((s) => s.combos.some((c) => fits(c, e))) ?? null;
}

/** A stable name for a combo, to find clashes. */
export const comboName = (c: Combo) => `${c.mod ? "mod+" : ""}${c.alt ? "alt+" : ""}${c.shift === true ? "shift+" : c.shift === "any" ? "anyshift+" : ""}${c.code ? `code:${c.code}` : `key:${c.key}`}`;

export const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** The keys as shown: ⌘ ⇧ ⌥ on a Mac, Ctrl Shift Alt elsewhere. */
export function keyLabels(s: Shortcut, mac = isMac()): string[] {
  return s.keys.map((k) => (k === "mod" ? (mac ? "⌘" : "Ctrl") : k === "shift" ? (mac ? "⇧" : "Shift") : k === "alt" ? (mac ? "⌥" : "Alt") : k));
}

export const shortcutFor = (action: ActionId) => SHORTCUTS.find((s) => s.action === action) ?? null;
