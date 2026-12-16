import { canvasSize, layerBox } from "../../responsive/canvas";
import { unionBox, wholeGroup } from "../../model/groups";
import type { Section } from "../../schema";
import { currentPage, getState } from "../store";
import { getMode } from "../workspace/mode";
import { HANDLES } from "./handles";
import type { Rect } from "./geometry";

/**
 * A picked group shows one box around all its layers, with its own handles: dragging one resizes
 * the group as one (CanvasController). The members' own handles hide while it shows, so it's clear
 * the group is what changes. Drawn straight into the frame's page, beside the layers.
 */
export const GROUP_BOX = "ed-group-box";

/** The picked group, in a free-layout section, with its members' boxes and the box around them. */
export function pickedGroup(): { section: Section; ids: string[]; boxes: Map<string, Rect>; box: Rect } | null {
  const state = getState();
  if (state.selection.length < 2) return null;
  const section = currentPage(state).sections.find((s) => s.kind === "canvas" && s.children.some((n) => n.id === state.selection[0]));
  if (!section || !wholeGroup(section, state.selection)) return null;
  const members = section.children.filter((n) => state.selection.includes(n.id) && !n.locked && !n.style.base.hidden);
  if (members.length < 2) return null;
  const boxes = new Map(members.map((n) => [n.id, layerBox(section, n, state.bp)]));
  return { section, ids: members.map((n) => n.id), boxes, box: unionBox([...boxes.values()]) };
}

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

/** Places a group box (or the one being dragged) over its section, in the artboard's percentages. */
export function placeGroupBox(el: HTMLElement, box: Rect, artboard: { width: number; height: number }) {
  Object.assign(el.style, { left: pct(box.x, artboard.width), top: pct(box.y, artboard.height), width: pct(box.w, artboard.width), height: pct(box.h, artboard.height) });
}

/** Shows, moves or removes the group box in a frame's page to match what is picked. */
export function syncGroupBox(doc: Document) {
  const picked = getMode() === "simple" ? null : pickedGroup();
  const si = picked ? doc.querySelector<HTMLElement>(`.s[data-section-id="${CSS.escape(picked.section.id)}"] > .si`) : null;
  for (const old of doc.querySelectorAll<HTMLElement>(`.${GROUP_BOX}`)) if (old.parentElement !== si) old.remove();
  for (const s of doc.querySelectorAll<HTMLElement>(".si.ed-has-group-box")) if (s !== si) s.classList.remove("ed-has-group-box");
  // Puck still marks one member as its own selection: its corner marks go while the group box shows.
  doc.documentElement.classList.toggle("ed-group-picked", !!(picked && si));
  if (!picked || !si) return;
  let el = si.querySelector<HTMLElement>(`:scope > .${GROUP_BOX}`);
  if (!el) {
    el = doc.createElement("div");
    el.className = GROUP_BOX;
    el.setAttribute("aria-hidden", "true");
    for (const h of HANDLES) {
      const handle = doc.createElement("span");
      handle.className = "ed-h";
      handle.dataset.edGroupHandle = h;
      el.append(handle);
    }
    si.append(el);
  }
  si.classList.add("ed-has-group-box");
  placeGroupBox(el, picked.box, canvasSize(picked.section, getState().bp));
}
