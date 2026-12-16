import { swallowNextClick } from "./swallow-click";
import { useGetPuck } from "@puckeditor/core";
import { useEffect, useRef } from "react";
import { canvasSize, layerBox } from "../../responsive/canvas";
import { currentPage, getState, setSelection, subscribe } from "../store";
import { keepsRatio } from "./ratio";
import { nodeToBoard } from "../board/ref-page";
import { reanchor } from "./reading-anchor";
import { nudgeSelection, setLayerBoxes } from "./actions";
import { groupOf, scaleBoxes } from "../../model/groups";
import { GROUP_BOX, pickedGroup, placeGroupBox, syncGroupBox } from "./group-box";
import { axisLock, resize, snapMove, type Guide, type Handle, type Rect } from "./geometry";

const LAYER = '.s[data-kind="canvas"] > .si > .n';
const SNAP_PX = 6; // on-screen distance at which a layer snaps
const DRAG_START_PX = 3;

/**
 * Free-canvas interaction, living inside the preview iframe: drag layers
 * anywhere, resize from handles, snap to the artboard and to other layers
 * with smart guides, hold Shift to lock an axis (or flip "keep proportions"
 * while resizing), Alt to turn snapping off, arrows to nudge.
 * Puck still owns selection; this only takes over once the pointer moves.
 */
export function CanvasController() {
  const marker = useRef<HTMLSpanElement>(null);
  const getPuck = useGetPuck();

  useEffect(() => {
    const doc = marker.current!.ownerDocument;
    let cleanup: (() => void) | null = null;

    /** A picked group resized from its own box's handles: every layer scales with the box. */
    const groupResize = (e: PointerEvent, handle: Handle) => {
      const picked = pickedGroup();
      const boxEl = (e.target as Element).closest<HTMLElement>(`.${GROUP_BOX}`);
      const si = boxEl?.parentElement;
      if (!picked || !boxEl || !si) return;
      e.preventDefault();
      e.stopPropagation();
      const { section, boxes, box: from } = picked;
      const bp = getState().bp;
      const artboard = canvasSize(section, bp);
      const scale = si.getBoundingClientRect().width / artboard.width;
      const others = section.children.filter((n) => !boxes.has(n.id) && !n.style.base.hidden).map((n) => layerBox(section, n, bp));
      // Pictures in the group keep their shape unless Shift says otherwise (as for one layer).
      const ratio = section.children.some((n) => boxes.has(n.id) && keepsRatio(n));
      const els = new Map([...boxes.keys()].map((k) => [k, si.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(k)}"]`)]));
      const start = Object.fromEntries(boxes) as Record<string, Rect>;
      const origin = { x: e.clientX, y: e.clientY };
      try {
        (e.target as Element).setPointerCapture(e.pointerId);
      } catch {
        /* not capturable */
      }
      let result: Record<string, Rect> | null = null;
      const onMove = (ev: PointerEvent) => {
        const dx = (ev.clientX - origin.x) / scale;
        const dy = (ev.clientY - origin.y) / scale;
        if (!result && Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) < DRAG_START_PX) return;
        ev.preventDefault();
        doc.documentElement.classList.add("ed-dragging");
        const to = resize(from, handle, dx, dy, { keepRatio: ratio !== ev.shiftKey, others, artboard, threshold: ev.altKey ? 0 : SNAP_PX / scale }).box;
        result = scaleBoxes(start, from, to);
        for (const [k, b] of Object.entries(result)) {
          const s = els.get(k)?.style;
          if (!s) continue;
          s.left = `${(b.x / artboard.width) * 100}%`;
          s.top = `${(b.y / artboard.height) * 100}%`;
          s.width = `${(b.w / artboard.width) * 100}%`;
          s.height = `${(b.h / artboard.height) * 100}%`;
        }
        placeGroupBox(boxEl, to, artboard);
      };
      const finish = () => {
        doc.removeEventListener("pointermove", onMove, true);
        doc.removeEventListener("pointerup", onUp, true);
        doc.removeEventListener("pointercancel", onUp, true);
        doc.documentElement.classList.remove("ed-dragging");
        cleanup = null;
      };
      const onUp = () => {
        finish();
        if (!result) return;
        setLayerBoxes(section.id, result, "Resize group");
        // The group stays picked (the release would otherwise pick whatever is under the pointer).
        const kept = picked.ids;
        setTimeout(() => {
          els.forEach((n) => n && ["left", "top", "width", "height"].forEach((p) => n.style.removeProperty(p)));
          setSelection(kept);
          syncGroupBox(doc);
        }, 80);
        swallowNextClick(doc);
      };
      doc.addEventListener("pointermove", onMove, true);
      doc.addEventListener("pointerup", onUp, true);
      doc.addEventListener("pointercancel", onUp, true);
      cleanup = finish;
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as Element;
      if (target.closest?.("[data-rich-editing]")) return;
      const groupHandle = target.closest?.<HTMLElement>("[data-ed-group-handle]")?.dataset.edGroupHandle as Handle | undefined;
      if (groupHandle) return groupResize(e, groupHandle);
      const el = target.closest<HTMLElement>(LAYER);
      if (!el) return;
      // Fruit-reading marks and the proportions switch handle their own presses.
      if (target.closest("[data-ann-i], [data-ed-ratio]")) return;
      const id = el.dataset.nodeId!;
      const si = el.parentElement!;
      const state = getState();
      const section = currentPage(state).sections.find((s) => s.children.some((n) => n.id === id));
      const node = section?.children.find((n) => n.id === id);
      if (!section || !node) return;

      if (e.shiftKey && !target.closest("[data-ed-handle]")) {
        // Shift-click adds to (or removes from) the canvas selection.
        const has = state.selection.includes(id);
        setSelection(has ? state.selection.filter((x) => x !== id) : [...state.selection, id]);
      }
      // A grouped layer picks its whole group; a press on a member of the group already picked
      // (without dragging) goes inside and picks just that one.
      let solo = false;
      if (!e.shiftKey && node.group && !target.closest("[data-ed-handle]")) {
        const ids = groupOf(section, id);
        const whole = state.selection.length === ids.length && ids.every((x) => state.selection.includes(x));
        if (whole) solo = true;
        else setSelection(ids);
      }
      if (node.locked) return;
      // Canvas layers move freely: keep this press away from Puck's list-drag sensor,
      // which would otherwise start dragging the whole section.
      e.stopPropagation();

      const handle = target.closest<HTMLElement>("[data-ed-handle]")?.dataset.edHandle as Handle | undefined;
      const artboard = canvasSize(section, state.bp);
      const scale = si.getBoundingClientRect().width / artboard.width;
      const picked = getState().selection;
      const moving = handle ? [id] : picked.includes(id) ? picked.filter((x) => section.children.some((n) => n.id === x && !n.locked)) : [id];
      const start = new Map<string, Rect>(section.children.filter((n) => moving.includes(n.id)).map((n) => [n.id, layerBox(section, n, state.bp)]));
      const others = section.children.filter((n) => !moving.includes(n.id) && !n.style.base.hidden).map((n) => layerBox(section, n, state.bp));
      const els = new Map<string, HTMLElement>([...start.keys()].map((k) => [k, si.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(k)}"]`)!]));
      const origin = { x: e.clientX, y: e.clientY };
      // Keep getting the pointer when it leaves the frame (a picture can be dragged out onto the board).
      try {
        target.setPointerCapture(e.pointerId);
      } catch {
        /* not capturable */
      }
      let dragging = false;
      let result = new Map<string, Rect>();
      const guideLayer = doc.createElement("div");
      guideLayer.className = "ed-guides";

      const paint = (boxes: Map<string, Rect>, guides: Guide[]) => {
        for (const [k, b] of boxes) {
          const s = els.get(k)?.style;
          if (!s) continue;
          s.left = `${(b.x / artboard.width) * 100}%`;
          s.top = `${(b.y / artboard.height) * 100}%`;
          s.width = `${(b.w / artboard.width) * 100}%`;
          s.height = `${(b.h / artboard.height) * 100}%`;
        }
        guideLayer.replaceChildren(
          ...guides.map((g) => {
            const line = doc.createElement("i");
            const pct = (n: number, of: number) => `${(n / of) * 100}%`;
            if (g.axis === "x") Object.assign(line.style, { left: pct(g.pos, artboard.width), top: pct(g.from, artboard.height), height: pct(g.to - g.from, artboard.height), width: "1px" });
            else Object.assign(line.style, { top: pct(g.pos, artboard.height), left: pct(g.from, artboard.width), width: pct(g.to - g.from, artboard.width), height: "1px" });
            return line;
          }),
        );
      };

      const onMove = (ev: PointerEvent) => {
        let dx = (ev.clientX - origin.x) / scale;
        let dy = (ev.clientY - origin.y) / scale;
        if (!dragging) {
          if (Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) < DRAG_START_PX) return;
          dragging = true;
          si.appendChild(guideLayer);
          doc.documentElement.classList.add("ed-dragging");
        }
        ev.preventDefault();
        const threshold = ev.altKey ? 0 : SNAP_PX / scale;
        const first = start.get(id)!;
        let guides: Guide[] = [];
        result = new Map();
        if (handle) {
          const r = resize(first, handle, dx, dy, { keepRatio: keepsRatio(node) !== ev.shiftKey, others, artboard, threshold });
          guides = r.guides;
          result.set(id, r.box);
        } else {
          if (ev.shiftKey) ({ dx, dy } = axisLock(dx, dy));
          const snapped = snapMove({ ...first, x: first.x + dx, y: first.y + dy }, others, artboard, threshold);
          guides = snapped.guides;
          const sx = snapped.box.x - first.x;
          const sy = snapped.box.y - first.y;
          for (const [k, b] of start) result.set(k, { ...b, x: Math.round((b.x + sx) * 100) / 100, y: Math.round((b.y + sy) * 100) / 100 });
        }
        paint(result, guides);
      };

      const finish = () => {
        doc.removeEventListener("pointermove", onMove, true);
        doc.removeEventListener("pointerup", onUp, true);
        doc.removeEventListener("pointercancel", onUp, true);
        guideLayer.remove();
        doc.documentElement.classList.remove("ed-dragging");
        cleanup = null;
      };
      const onUp = (ev: PointerEvent) => {
        finish();
        if (!dragging && solo) setTimeout(() => setSelection([id]), 90);
        if (!dragging || !result.size) return;
        // A picture dragged right out of the page goes onto the board as a reference.
        const out = ev.clientX < 0 || ev.clientY < 0 || ev.clientX > doc.documentElement.clientWidth || ev.clientY > doc.documentElement.scrollHeight;
        if (!handle && out && result.size === 1) {
          els.forEach((n) => n && ["left", "top", "width", "height"].forEach((p) => n.style.removeProperty(p)));
          nodeToBoard(id, ev.clientX, ev.clientY);
          return;
        }
        setLayerBoxes(section.id, Object.fromEntries(result), handle ? "Resize layer" : result.size > 1 ? "Move layers" : "Move layer");
        // A fruit reading moved or resized: anchor it to the spot of the picture under its centre.
        const moved = [...result.keys()];
        if (section.children.some((n) => moved.includes(n.id) && n.type === "FruitReading")) setTimeout(() => reanchor(moved), 120);
        // The generated CSS now holds these values; drop the temporary inline ones once it has rendered.
        const kept = getState().selection;
        setTimeout(() => {
          els.forEach((n) => n && ["left", "top", "width", "height"].forEach((p) => n.style.removeProperty(p)));
          // Keep the dragged layer selected (the pointer-up would otherwise select whatever is underneath).
          const puck = getPuck();
          const selector = puck.getSelectorForId(id);
          if (selector) puck.dispatch({ type: "setUi", ui: { itemSelector: selector } });
          setSelection(kept.includes(id) ? kept : [id]);
        }, 80);
        // Swallow the click that follows a drag so it doesn't re-trigger selection logic.
        swallowNextClick(doc);
      };
      doc.addEventListener("pointermove", onMove, true);
      doc.addEventListener("pointerup", onUp, true);
      doc.addEventListener("pointercancel", onUp, true);
      cleanup = finish;
    };

    const onKey = (e: KeyboardEvent) => {
      const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      // ⌘↑/↓ move the block in the page order (commands/shortcuts.ts), not nudge it.
      if (!delta || e.metaKey || e.ctrlKey) return;
      const active = doc.activeElement as HTMLElement | null;
      if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable)) return;
      const step = e.shiftKey ? 10 : 1;
      if (nudgeSelection(delta[0]! * step, delta[1]! * step)) e.preventDefault();
    };

    doc.addEventListener("pointerdown", onDown, true);
    doc.addEventListener("keydown", onKey);
    // The group box follows what is picked, the screen size and every edit.
    let frame = 0;
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => syncGroupBox(doc));
    };
    const offStore = subscribe(sync);
    // The frame's page redraws a section after edits, which drops the box: put it back then too.
    const redraws = new MutationObserver(sync);
    redraws.observe(doc.body, { childList: true, subtree: true });
    sync();
    return () => {
      offStore();
      redraws.disconnect();
      cancelAnimationFrame(frame);
      cleanup?.();
      doc.removeEventListener("pointerdown", onDown, true);
      doc.removeEventListener("keydown", onKey);
    };
  }, [getPuck]);

  return <span ref={marker} hidden />;
}

export { HANDLES } from "./handles";
