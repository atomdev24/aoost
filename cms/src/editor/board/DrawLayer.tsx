import { useEffect, useRef, useState } from "react";
import { isClick, type Pt } from "./draw-geometry";
import { placeDrawn, screenBox } from "./draw-place";
import { stopDraw, useDraw, type DrawTool } from "./draw-state";
import { getBoard } from "./store";

const NAME: Record<DrawTool, string> = { rect: "Rectangle", ellipse: "Ellipse", line: "Line", text: "Text" };

/**
 * Drawing on the board, Figma style: with a drawing tool chosen, the board takes the pointer (a
 * crosshair); drag out a shape or a text box (a click gives the default size), and it goes where it
 * was drawn (draw-place.ts). One drawing, then back to Select. Esc or a right-click puts the tool down.
 */
export function DrawLayer() {
  const tool = useDraw();
  const host = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ a: Pt; b: Pt; shift: boolean; alt: boolean } | null>(null);

  useEffect(() => {
    if (!tool) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      setDrag(null);
      stopDraw();
    };
    const win = document.querySelector<HTMLIFrameElement>("#preview-frame")?.contentWindow;
    window.addEventListener("keydown", key, true);
    win?.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      win?.removeEventListener("keydown", key, true);
    };
  }, [tool]);

  if (!tool) return null;
  const rect = host.current?.getBoundingClientRect();
  const box = drag && rect ? screenBox(tool, drag.a, drag.b, drag) : null;

  return (
    <div
      ref={host}
      className="ed-draw"
      role="application"
      aria-label={`Draw a ${NAME[tool].toLowerCase()}: drag on the board`}
      onContextMenu={(e) => {
        e.preventDefault();
        stopDraw();
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        const p = { x: e.clientX, y: e.clientY };
        setDrag({ a: p, b: p, shift: e.shiftKey, alt: e.altKey });
      }}
      onPointerMove={(e) => {
        if (!drag) return;
        setDrag({ ...drag, b: { x: e.clientX, y: e.clientY }, shift: e.shiftKey, alt: e.altKey });
      }}
      onPointerUp={(e) => {
        if (!drag) return;
        const b = { x: e.clientX, y: e.clientY };
        const d = { ...drag, b, shift: e.shiftKey, alt: e.altKey };
        setDrag(null);
        stopDraw();
        placeDrawn(tool, d.a, isClick(d.a, b) ? d.a : b, d);
      }}
      onPointerCancel={() => setDrag(null)}
    >
      {box && rect ? (
        <div
          className={`ed-draw-ghost is-${tool}`}
          style={{ left: box.x - rect.left, top: box.y - rect.top, width: box.w, height: box.h, transform: box.rotation ? `rotate(${box.rotation}deg)` : undefined }}
        >
          <span className="ed-draw-size">
            {tool === "line" ? `${Math.round(box.w / getBoard().view.zoom)} px · ${Math.round(box.rotation)}°` : `${Math.round(box.w / getBoard().view.zoom)} × ${Math.round(box.h / getBoard().view.zoom)}`}
          </span>
        </div>
      ) : null}
      <span className="ed-draw-hint" role="status">
        {NAME[tool]} · drag to draw · Shift square · Alt from the middle · Esc to cancel
      </span>
    </div>
  );
}
