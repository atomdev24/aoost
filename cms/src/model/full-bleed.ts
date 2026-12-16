import { getComponent } from "../components/registry";
import { newId, type Page, type Section } from "../schema";
import { sectionForBlock } from "./page-ops";

/**
 * Full-width blocks (the Aerobotics bands: `fullBleed`) stretch to the page's edges from a section
 * of their own with no padding. A click in Insert gives them one (catalog.ts, sectionForBlock), but a
 * block dragged in lands inside whatever section it was dropped on, whose padding, width and
 * columns pushed the band off to one side with a gap on the right (Dec 2026). So after an edit, a
 * full-width block that has just arrived in a section with anything else in it, or with padding,
 * moves into a section of its own at that spot: the blocks before it stay, the ones after it go
 * into a copy of the section below it.
 */
const isFull = (type: string) => !!getComponent(type)?.fullBleed;

/** Already a band's own section: just the block, no padding (what sectionForBlock makes). */
const ownSection = (s: Section) => s.children.length === 1 && (s.layout.base as { padding?: string }).padding === "0px";

export function fullBleedOwnSections(before: Page, after: Page): Page {
  const was = new Map(before.sections.flatMap((s) => s.children.map((n) => [n.id, s.id] as const)));
  // Only blocks that just arrived in their section: older pages are left exactly as they are.
  const arrived = (s: Section) => s.children.findIndex((n) => isFull(n.type) && was.get(n.id) !== s.id);
  let changed = false;
  const split = (s: Section): Section[] => {
    if (s.kind === "canvas") return [s];
    const i = arrived(s);
    if (i < 0 || ownSection(s)) return [s];
    changed = true;
    const node = s.children[i]!;
    const head = s.children.slice(0, i);
    const tail = s.children.slice(i + 1);
    const own: Section = sectionForBlock(node);
    const out: Section[] = [];
    // The section keeps its id where its first blocks are, so links and comments stay with it.
    if (head.length) out.push({ ...s, children: head });
    out.push(head.length || tail.length ? own : { ...own, id: s.id });
    if (tail.length) out.push(...split({ ...s, id: head.length ? newId("s") : s.id, name: head.length ? undefined : s.name, children: tail }));
    return out;
  };
  const sections = after.sections.flatMap(split);
  return changed ? { ...after, sections } : after;
}
