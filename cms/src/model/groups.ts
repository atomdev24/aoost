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
