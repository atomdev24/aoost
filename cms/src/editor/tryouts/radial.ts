import type { ActionId } from "../commands/registry";

/**
 * What the radial menu offers, and which wedge the pointer is in. Eight wedges, clockwise from the
 * top, so each action keeps its direction and hands learn it (Blender's pie menus, Figma's quick
 * actions). With a block selected: the block actions people reach for most. With nothing selected:
 * adding, the board and history.
 */
export type RadialItem = { id: ActionId; label: string; danger?: true };

export const BLOCK_ITEMS: RadialItem[] = [
  { id: "block.duplicate", label: "Duplicate" },
  { id: "block.copy", label: "Copy" },
  { id: "block.moveUp", label: "Move up" },
  { id: "block.hide", label: "Hide here" },
  { id: "block.delete", label: "Delete", danger: true },
  { id: "block.moveDown", label: "Move down" },
  { id: "block.paste", label: "Paste" },
  { id: "tool.comment", label: "Comment" },
];

export const BOARD_ITEMS: RadialItem[] = [
  { id: "insert.quick", label: "Add a block" },
  { id: "history.redo", label: "Redo" },
  { id: "canvas.fitAll", label: "Fit all" },
  { id: "page.preview", label: "Preview" },
  { id: "palette.open", label: "Search" },
  { id: "block.paste", label: "Paste" },
  { id: "history.undo", label: "Undo" },
  { id: "tool.comment", label: "Comment" },
];

/** Where the labels sit, and the middle you move away from before a wedge counts. */
export const RADIUS = 104;
export const DEAD_ZONE = 26;

/** The wedge (0 = top, clockwise) the pointer points at from the middle, or null in the middle. */
export function wedgeAt(dx: number, dy: number, count = 8): number | null {
  if (Math.hypot(dx, dy) < DEAD_ZONE) return null;
  const turn = (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1; // 0 at the top, clockwise
  return Math.round(turn * count) % count;
}

/** Where wedge i's label goes, from the middle. */
export function wedgeSpot(i: number, count = 8, r = RADIUS): { x: number; y: number } {
  const a = (i / count) * 2 * Math.PI;
  return { x: Math.round(Math.sin(a) * r), y: Math.round(-Math.cos(a) * r) };
}

/** Keep the whole ring on screen. */
export function clampCentre(x: number, y: number, w: number, h: number, margin = RADIUS + 56): { x: number; y: number } {
  return { x: Math.min(Math.max(x, margin), Math.max(margin, w - margin)), y: Math.min(Math.max(y, margin - 40), Math.max(margin, h - margin + 40)) };
}
