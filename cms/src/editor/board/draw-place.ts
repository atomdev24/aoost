import { addNode, addSection, createNode, createSection, locate } from "../../model/page-ops";
import { placeNear } from "../../model/side-by-side";
import type { RefItem } from "../../model/refs";
import { canvasSize } from "../../responsive/canvas";
import { setAt } from "../../responsive/resolve";
import type { Breakpoint, Node, Section, Style } from "../../schema";
import { withBox } from "../canvas/actions";
import { dropAt } from "../canvas/drop-place";
import { startRichEdit } from "../rich/edit-store";
import { currentPage, getState, updatePage } from "../store";
import { activateBreakpoint, selectBlock } from "./bridge";
import { clampBox, DEFAULT_SIZE, dragBox, isClick, lineBox, lineEnd, scaleBox, type DrawBox, type Pt } from "./draw-geometry";
import type { DrawTool } from "./draw-state";
import { addRef } from "./refs-store";
import { getBoard } from "./store";

/** What a drawing tool makes: a Shape block (with its kind) or a Text block. */
export function nodeFor(tool: DrawTool): Node {
  if (tool === "text") return createNode("Text");
  if (tool === "line") return createNode("Shape", { content: { kind: "line", fill: "", stroke: "token:ink", strokeWidth: 2, corners: 0 } });
  return createNode("Shape", { content: { kind: tool === "ellipse" ? "ellipse" : "rectangle" } });
}

type FrameHit = { bp: Breakpoint; doc: Document; rect: DOMRect; editable: boolean };

/** The page frame (editable or a live copy) under a point on screen, if any. */
function frameAt(p: Pt): FrameHit | null {
  const editable = document.querySelector<HTMLIFrameElement>("#preview-frame");
  const frames: { f: HTMLIFrameElement; bp: Breakpoint; editable: boolean }[] = [];
  if (editable) frames.push({ f: editable, bp: getState().bp, editable: true });
  for (const f of document.querySelectorAll<HTMLIFrameElement>("iframe.bd-live[data-bp]")) frames.push({ f, bp: f.dataset.bp as Breakpoint, editable: false });
  for (const { f, bp, editable: ed } of frames) {
    const r = f.getBoundingClientRect();
    if (!f.contentDocument || r.width === 0 || p.x < r.left || p.x > r.right || p.y < r.top || p.y > r.bottom) continue;
    return { bp, doc: f.contentDocument, rect: r, editable: ed };
  }
  return null;
}

/** A point on screen in a frame's own pixels. */
const local = (hit: FrameHit, p: Pt): Pt => {
  const z = getBoard().view.zoom;
  return { x: (p.x - hit.rect.left) / z, y: (p.y - hit.rect.top) / z };
};

/** The drawn shape's box in screen pixels: dragged, or the default size centred on a click. */
export function screenBox(tool: DrawTool, a: Pt, b: Pt, mods: { shift?: boolean; alt?: boolean }): DrawBox {
  if (isClick(a, b)) {
    const z = getBoard().view.zoom;
    const d = DEFAULT_SIZE[tool];
    return tool === "line" ? lineBox({ x: a.x - (d.w * z) / 2, y: a.y }, { x: a.x + (d.w * z) / 2, y: a.y }, 12 * z) : { x: a.x, y: a.y, w: d.w * z, h: d.h * z, rotation: 0 };
  }
  if (tool === "line") return lineBox(a, lineEnd(a, b, mods.shift), 12 * getBoard().view.zoom);
  return dragBox(a, b, mods);
}

/** After a Text box is placed: start typing in it, as in Figma. */
function typeInto(id: string) {
  setTimeout(() => startRichEdit(id, getState().bp, { selectAll: true }), 120);
}

/**
 * Put what was drawn where it was drawn. Returns what happened, for tests and the status line:
 * - "layer": in a free-layout section, at exactly that place and size (on the frame's screen size);
 * - "block": in a stacked or grid section, where a dropped block would go (sized to what was drawn);
 * - "board": on empty board, parked there and never published (drag it onto a page to use it).
 */
export function placeDrawn(tool: DrawTool, a: Pt, b: Pt, mods: { shift?: boolean; alt?: boolean } = {}): "layer" | "block" | "board" | null {
  const box = screenBox(tool, a, b, mods);
  const centre = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  const hit = frameAt(isClick(a, b) ? a : centre) ?? frameAt(a);
  const page = currentPage(getState());
  const node = nodeFor(tool);

  if (!hit) return park(tool, node, box);

  const at = local(hit, isClick(a, b) ? a : centre);
  const sectionEl = hit.doc.elementFromPoint(at.x, at.y)?.closest<HTMLElement>("section.s, [data-section-id]") ?? null;
  const sid = sectionEl?.dataset.sectionId ?? sectionEl?.id ?? "";
  const loc = sid ? locate(page, sid) : null;
  const section: Section | null = loc?.kind === "section" ? loc.section : null;
  const bp = hit.bp;
  if (bp !== getState().bp) activateBreakpoint(bp, null);
  const label = tool === "text" ? "Draw text" : "Draw shape";

  if (section?.kind === "canvas" && sectionEl) {
    // Free layout: exactly where it was drawn, in the artboard's own pixels.
    const r = sectionEl.getBoundingClientRect();
    const z = getBoard().view.zoom;
    const art = canvasSize(section, bp);
    const s = art.width / (r.width * z);
    const origin = { x: hit.rect.left + r.left * z, y: hit.rect.top + r.top * z };
    const placed = clampBox(scaleBox(box, s, origin.x, origin.y), art);
    const { rotation, ...rest } = placed;
    const full = { ...rest, ...(rotation ? { rotation } : {}) };
    const n = bp === "mobile" ? { ...node, style: { ...node.style, base: { ...node.style.base, ...full } } } : withBox(section, node, bp, full);
    updatePage(page.id, (p) => addNode(p, section.id, n), label);
    selectBlock(n.id);
    if (tool === "text") typeInto(n.id);
    return "layer";
  }

  const z = getBoard().view.zoom;
  if (!section) {
    // Nothing under it (past the last section): a new free-layout section, with the drawing in it.
    const fresh = createSection("canvas");
    const art = canvasSize(fresh, bp);
    const placed = { x: 40, y: 40, w: Math.max(8, Math.min(art.width - 80, Math.round(box.w / z))), h: Math.max(8, Math.min(art.height - 80, Math.round(box.h / z))) };
    const m = bp === "mobile" ? { ...node, style: { ...node.style, base: { ...node.style.base, ...placed } } } : withBox(fresh, node, bp, placed);
    updatePage(page.id, (p) => addSection(p, { ...fresh, children: [m] }), label);
    selectBlock(m.id);
    if (tool === "text") typeInto(m.id);
    return "layer";
  }

  // Stacked or grid section: placed like a dropped block, at the drawn size.
  const size: Partial<Style> = tool === "text" ? { maxWidth: `${Math.round(box.w / z)}px` } : { width: `${Math.round(box.w / z)}px`, minHeight: `${Math.max(tool === "line" ? 12 : 8, Math.round(box.h / z))}px` };
  const n: Node = { ...node, style: setAt(node.style, bp, size) };
  const drop = hit.editable ? dropAt(hit.doc, at.x, at.y) : null;
  if (drop) updatePage(page.id, (p) => placeNear(p, drop.targetId, n, drop.where, { share: drop.share }), label);
  else updatePage(page.id, (p) => addNode(p, section.id, n), label);
  selectBlock(n.id);
  if (tool === "text") typeInto(n.id);
  return "block";
}

const newRefId = () => `ref-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** On empty board: park the new block there (board pixels), drawn live by ParkedBlock, off the site. */
function park(tool: DrawTool, node: Node, box: DrawBox): "board" {
  const bd = document.querySelector<HTMLElement>(".bd");
  const r = bd?.getBoundingClientRect() ?? { left: 0, top: 0 };
  const { view } = getBoard();
  const x = (box.x - r.left - view.x) / view.zoom;
  const y = (box.y - r.top - view.y) / view.zoom;
  const w = Math.max(8, box.w / view.zoom);
  const h = Math.max(8, (tool === "line" ? 12 : box.h) / view.zoom);
  // Parked in a free-layout section of its own size, so it draws at exactly the size it was drawn.
  const placed = { x: 0, y: 0, w: Math.round(w), h: Math.round(h), ...(box.rotation ? { rotation: box.rotation } : {}) };
  const parked: Node = { ...node, style: { base: { ...node.style.base, ...placed }, desktop: placed } };
  const section = { id: `parked-${node.id}`, kind: "canvas", layout: { base: { columns: 1, gap: 0, padding: "0px", height: Math.round(h) }, desktop: { height: Math.round(h) } }, children: [] };
  const item: RefItem = { id: newRefId(), src: "", x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), node: parked as unknown as Record<string, unknown>, section: section as unknown as Record<string, unknown>, bp: "desktop" };
  addRef(item);
  return "board";
}
