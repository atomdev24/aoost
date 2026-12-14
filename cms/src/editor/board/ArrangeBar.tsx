import { useEffect, useLayoutEffect, useState } from "react";
import { alignSelection, distributeSelection, findCanvas, groupSelection, orderSelection, ungroupSelection } from "../canvas/actions";
import { currentPage, getState, useEditor } from "../store";
import { frameOrigin, useBoard } from "./store";

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ALIGN = [
  { mode: "left", label: "Align left", d: "M2.5 2v12M5 5h8M5 11h5" },
  { mode: "center", label: "Align centres across", d: "M8 2v12M4 5h8M5.5 11h5" },
  { mode: "right", label: "Align right", d: "M13.5 2v12M3 5h8M6 11h5" },
  { mode: "top", label: "Align top", d: "M2 2.5h12M5 5v8M11 5v5" },
  { mode: "middle", label: "Align middles", d: "M2 8h12M5 4v8M11 5.5v5" },
  { mode: "bottom", label: "Align bottom", d: "M2 13.5h12M5 3v8M11 6v5" },
] as const;

type Box = { left: number; top: number; width: number };

/**
 * The arrange bar: when two or more free-layout layers are picked, a small frosted bar above them
 * with align (six ways), space evenly, bring forward / send backward, and Group. It follows the
 * selection and hides while a layer is being dragged.
 */
export function ArrangeBar() {
  const selection = useEditor((s) => s.selection);
  const site = useEditor((s) => s.site);
  const bp = useEditor((s) => s.bp);
  const view = useBoard((s) => s.view);
  const [box, setBox] = useState<Box | null>(null);
  const [pressing, setPressing] = useState(false);

  const page = currentPage(getState());
  const section = selection[0] ? findCanvas(page, selection[0]) : undefined;
  const layers = section ? section.children.filter((n) => selection.includes(n.id)) : [];
  const grouped = layers.length > 1 && layers.every((n) => n.group && n.group === layers[0]!.group);
  const show = layers.length > 1;

  useLayoutEffect(() => {
    if (!show) return setBox(null);
    const doc = document.querySelector<HTMLIFrameElement>("#preview-frame")?.contentDocument;
    if (!doc) return setBox(null);
    const rs = layers.map((n) => doc.querySelector(`[data-node-id="${CSS.escape(n.id)}"]`)?.getBoundingClientRect()).filter(Boolean) as DOMRect[];
    if (!rs.length) return setBox(null);
    const o = frameOrigin(bp);
    const left = Math.min(...rs.map((r) => r.left));
    const right = Math.max(...rs.map((r) => r.right));
    const top = Math.min(...rs.map((r) => r.top));
    setBox({ left: (o.x + left) * view.zoom + view.x, top: (o.y + top) * view.zoom + view.y, width: (right - left) * view.zoom });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, selection, site, bp, view]);

  // Hidden while layers are dragged in the frame (a plain click leaves it up).
  useEffect(() => {
    if (!show) return;
    const doc = document.querySelector<HTMLIFrameElement>("#preview-frame")?.contentDocument;
    if (!doc) return;
    const move = (e: PointerEvent) => e.buttons && setPressing(true);
    const up = () => setTimeout(() => setPressing(false), 120);
    doc.addEventListener("pointermove", move, true);
    doc.addEventListener("pointerup", up, true);
    doc.addEventListener("pointercancel", up, true);
    return () => {
      doc.removeEventListener("pointermove", move, true);
      doc.removeEventListener("pointerup", up, true);
      doc.removeEventListener("pointercancel", up, true);
    };
  }, [show]);

  if (!show || !box || pressing) return null;
  const run = (fn: () => unknown) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };
  return (
    <div
      className="bd-arrange"
      role="toolbar"
      aria-label="Arrange layers"
      // Above the selection and its name tag (about 28px tall at any zoom).
      style={{ left: box.left + box.width / 2, top: Math.max(56, box.top - 40) }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <span className="bd-arrange-count">{layers.length} layers</span>
      <span className="bd-arrange-rule" />
      {ALIGN.map((a) => (
        <button key={a.mode} type="button" aria-label={a.label} title={a.label} onClick={run(() => alignSelection(a.mode))}>
          <Icon d={a.d} />
        </button>
      ))}
      <span className="bd-arrange-rule" />
      <button type="button" aria-label="Space evenly across" title="Space evenly across (3 or more)" disabled={layers.length < 3} onClick={run(() => distributeSelection("x"))}>
        <Icon d="M2 3v10M14 3v10M6 5.5h4v5H6z" />
      </button>
      <button type="button" aria-label="Space evenly down" title="Space evenly down (3 or more)" disabled={layers.length < 3} onClick={run(() => distributeSelection("y"))}>
        <Icon d="M3 2h10M3 14h10M5.5 6h5v4h-5z" />
      </button>
      <span className="bd-arrange-rule" />
      <button type="button" aria-label="Bring forward" title="Bring forward (⌘])" onClick={run(() => orderSelection("forward"))}>
        <Icon d="M5 9.5h8v4H5zM3 2.5h8v4.5" />
      </button>
      <button type="button" aria-label="Send backward" title="Send backward (⌘[)" onClick={run(() => orderSelection("backward"))}>
        <Icon d="M3 2.5h8v4H3zM5 9v4.5h8V8.5" />
      </button>
      <span className="bd-arrange-rule" />
      <button type="button" className="bd-arrange-text" title={grouped ? "Ungroup (⇧⌘G)" : "Group (⌘G)"} onClick={run(() => (grouped ? ungroupSelection() : groupSelection()))}>
        {grouped ? "Ungroup" : "Group"}
      </button>
    </div>
  );
}
