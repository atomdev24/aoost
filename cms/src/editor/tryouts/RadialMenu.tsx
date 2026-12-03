import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { canRun, runAction } from "../commands/run";
import { useEditor } from "../store";
import { closeRadial, getPointer, getRadial, setRadialRelease, useRadial } from "./radial-store";
import { BLOCK_ITEMS, BOARD_ITEMS, clampCentre, wedgeAt, wedgeSpot, type RadialItem } from "./radial";
import "./radial.css";

/** A press in the first moment after opening never deletes (a held Q released by accident). */
const SETTLE_MS = 300;
/** Shorter than this, Q was tapped: the ring stays open for a click. */
const TAP_MS = 250;

/**
 * The radial menu (a try-out, EDITOR-TRYOUTS.md): eight actions in a ring round the pointer. Hold
 * Q, move towards one and let go to run it; or tap Q and click one. Esc or a click outside closes
 * it. The arrow keys move round the ring and Enter runs the lit one.
 */
export function RadialMenu() {
  const r = useRadial();
  const hasSelection = useEditor((s) => s.selection.length > 0);
  const [active, setActive] = useState<number | null>(null);
  const ring = useRef<HTMLDivElement>(null);
  const items: RadialItem[] = hasSelection ? BLOCK_ITEMS : BOARD_ITEMS;
  const centre = r ? clampCentre(r.x, r.y, innerWidth, innerHeight) : { x: 0, y: 0 };
  const usable = (i: number) => !!items[i] && canRun(items[i]!.id);

  const run = (i: number | null) => {
    const item = i === null ? null : items[i];
    const open = getRadial();
    if (!item || !open || !usable(i!)) return false;
    if (item.danger && performance.now() - open.openedAt < SETTLE_MS) return false;
    closeRadial();
    runAction(item.id);
    return true;
  };
  const latest = useRef({ run, active });
  latest.current = { run, active };

  useEffect(() => {
    ring.current?.focus({ preventScroll: true });
    // Letting go of Q: run the lit wedge, or stay open after a tap, or close after a hold over the middle.
    setRadialRelease(() => {
      const open = getRadial();
      if (!open) return;
      if (latest.current.run(latest.current.active)) return;
      if (performance.now() - open.openedAt > TAP_MS) closeRadial();
    });
    // The pointer may already be off-centre if Q went down mid-move.
    const p = getPointer();
    setActive(wedgeAt(p.x - centre.x, p.y - centre.y));
    return () => setRadialRelease(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!r) return null;
  const point = (x: number, y: number) => setActive(wedgeAt(x - centre.x, y - centre.y));
  const label = hasSelection ? "Block" : "Board";

  return createPortal(
    <div
      className="ed-radial-scrim"
      data-held={r.held || undefined}
      onPointerMove={(e) => point(e.clientX, e.clientY)}
      onPointerDown={(e) => e.target === e.currentTarget && closeRadial()}
      onContextMenu={(e) => (e.preventDefault(), closeRadial())}
    >
      <div
        ref={ring}
        className="ed-radial"
        role="menu"
        aria-label={`Quick actions for the ${hasSelection ? "selected block" : "board"}`}
        tabIndex={-1}
        style={{ left: centre.x, top: centre.y }}
        onKeyDown={(e) => {
          if (e.key === "Escape") closeRadial();
          else if (e.key === "ArrowRight" || e.key === "ArrowDown") setActive((a) => ((a ?? -1) + 1) % items.length);
          else if (e.key === "ArrowLeft" || e.key === "ArrowUp") setActive((a) => ((a ?? 1) - 1 + items.length) % items.length);
          else if (e.key === "Enter") run(active);
          else return;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <div className="ed-radial-hub" aria-hidden="true">
          {active !== null ? <span className="ed-radial-pointer" style={{ transform: `rotate(${active * 45}deg)` }} /> : null}
          <span className="ed-radial-hub-label">{label}</span>
        </div>
        {items.map((item, i) => {
          const spot = wedgeSpot(i, items.length);
          const off = !usable(i);
          return (
            <button
              key={item.id + i}
              type="button"
              role="menuitem"
              className={`ed-radial-item${item.danger ? " is-danger" : ""}`}
              data-active={active === i || undefined}
              data-side={spot.x > 8 ? "right" : spot.x < -8 ? "left" : "middle"}
              disabled={off}
              style={{ transform: `translate(${spot.x}px, ${spot.y}px)` }}
              onPointerEnter={() => setActive(i)}
              onClick={() => run(i)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>,
    document.body,
  );
}
