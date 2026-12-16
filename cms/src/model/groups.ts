import type { Section } from "../schema";

/**
 * Groups in a free-layout section: layers sharing a `group` id. Grouping puts them next to each
 * other in the stacking order (at the topmost one's place), so they stay one band of layers.
 */
export function groupLayers(s: Section, ids: string[], groupId: string): Section {
  const picked = s.children.filter((n) => ids.includes(n.id));
  if (picked.length < 2) return s;
  const top = Math.max(...picked.map((n) => s.children.indexOf(n)));
  const before = s.children.slice(0, top + 1).filter((n) => !ids.includes(n.id));
  const after = s.children.slice(top + 1);
  return { ...s, children: [...before, ...picked.map((n) => ({ ...n, group: groupId })), ...after] };
}

/** Take the picked layers (and the rest of any group they're in) out of their groups. */
export function ungroupLayers(s: Section, ids: string[]): Section {
  const groups = new Set(s.children.filter((n) => ids.includes(n.id) && n.group).map((n) => n.group!));
  if (!groups.size) return s;
  return {
    ...s,
    children: s.children.map((n) => {
      if (!n.group || !groups.has(n.group)) return n;
      const { group: _g, ...rest } = n;
      return rest;
    }),
  };
}

/** The ids a press on this layer should select: its whole group, or just itself. */
export function groupOf(s: Section, id: string): string[] {
  const g = s.children.find((n) => n.id === id)?.group;
  return g ? s.children.filter((n) => n.group === g).map((n) => n.id) : [id];
}

type Box = { x: number; y: number; w: number; h: number };

/** The smallest box around all of them. */
export function unionBox(boxes: Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const r = Math.max(...boxes.map((b) => b.x + b.w));
  const bt = Math.max(...boxes.map((b) => b.y + b.h));
  return { x, y, w: r - x, h: bt - y };
}

/**
 * A group resized as one: each layer keeps its place and size in proportion to the group's box,
 * as in Figma. `from` is the group's box before, `to` after.
 */
export function scaleBoxes<K extends string>(boxes: Record<K, Box>, from: Box, to: Box): Record<K, Box> {
  const sx = from.w ? to.w / from.w : 1;
  const sy = from.h ? to.h / from.h : 1;
  const r = (n: number) => Math.round(n * 100) / 100;
  const out = {} as Record<K, Box>;
  for (const k of Object.keys(boxes) as K[]) {
    const b = boxes[k];
    out[k] = { x: r(to.x + (b.x - from.x) * sx), y: r(to.y + (b.y - from.y) * sy), w: r(Math.max(1, b.w * sx)), h: r(Math.max(1, b.h * sy)) };
  }
  return out;
}

/** The group id when the picked layers are exactly one whole group (two or more layers), else null. */
export function wholeGroup(s: Section, picked: string[]): string | null {
  if (picked.length < 2) return null;
  const first = s.children.find((n) => n.id === picked[0])?.group;
  if (!first) return null;
  const members = s.children.filter((n) => n.group === first).map((n) => n.id);
  return members.length === picked.length && members.every((id) => picked.includes(id)) ? first : null;
}
