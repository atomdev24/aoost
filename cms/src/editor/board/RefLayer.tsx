import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { RefItem } from "../../model/refs";
import { imageSources } from "../../render/media";
import { InDock } from "../workspace/Dock";
import { activateBreakpoint } from "./bridge";
import { framePointAt, previewRefDrop, refToPage } from "./ref-page";
/** A right-sized copy of an uploaded picture for how wide the board draws it, not the full upload. */
function refPicture(src: string, shown: number): { src: string; srcSet?: string; sizes?: string } {
  const s = imageSources(src);
  return s.srcSet ? { ...s, sizes: `${Math.max(1, Math.ceil(shown))}px` } : s;
}

// Parked blocks render the page's own code, so they load only when one is on the board.
const ParkedBlock = lazy(() => import("./ParkedBlock").then((m) => ({ default: m.ParkedBlock })));
import { getRefs, loadRefs, lowerRef, moveRef, raiseRef, removeRef, selectRef, sizeRef, useRefs, setParkedText } from "./refs-store";
import { openRowsMenu } from "../menu/context-store";
import { runRow, SEP } from "../menu/rows";
import { getBoard, setInteracting } from "./store";
import { getState } from "../store";

/**
 * Reference images on the board, in world space behind the frames. Drag to move, drag the corner
 * to resize (keeps the shape), Delete to remove. They are for the editor only: nothing outside a
 * frame is ever on the site.
 */
export function RefLayer({ pageId, zoom }: { pageId: string; zoom: number }) {
  const items = useRefs((s) => s.items);
  const selected = useRefs((s) => s.selected);
  // The parked text being typed into, right on the board.
  const [editing, setEditing] = useState<string | null>(null);

  useEffect(() => void loadRefs(pageId), [pageId]);

  // Delete / Backspace removes the selected reference; Esc lets it go; a press elsewhere deselects.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const id = getRefs().selected;
      if (!id) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        e.stopImmediatePropagation();
        removeRef(id);
      } else if (e.key === "Escape") {
        e.stopImmediatePropagation();
        selectRef(null);
      }
    };
    const press = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.(".bd-ref")) selectRef(null);
    };
    window.addEventListener("keydown", key, true);
    document.addEventListener("pointerdown", press, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      document.removeEventListener("pointerdown", press, true);
    };
  }, []);

  /** Drag in screen pixels, applied in world pixels at the zoom of the moment. */
  const drag = (e: React.PointerEvent, apply: (dx: number, dy: number) => void, drop?: (m: PointerEvent) => void, over?: (m: PointerEvent) => void) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    const start = { x: e.clientX, y: e.clientY };
    const z = getBoard().view.zoom;
    let moved = false;
    const move = (m: PointerEvent) => {
      const dx = (m.clientX - start.x) / z;
      const dy = (m.clientY - start.y) / z;
      if (!moved && Math.hypot(dx * z, dy * z) < 3) return;
      if (!moved) setInteracting(true);
      moved = true;
      apply(dx, dy);
      over?.(m);
    };
    const up = (m: PointerEvent) => {
      if (moved) setInteracting(false);
      if (moved && m.type === "pointerup") drop?.(m);
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  };

  const line = 1.5 / zoom;
  return (
    <>
      {items.map((r) => {
        const on = r.id === selected;
        return (
          <div
            key={r.id}
            className={`bd-ref${on ? " is-selected" : ""}`}
            data-ref={r.id}
            style={{ left: r.x, top: r.y, width: r.w, height: r.h, outlineWidth: on ? line : 0, outlineOffset: line }}
            title={isParkedText(r) ? "Parked text: double-click to change the words; drag onto the page to use it" : "Reference: only on this board, never on the site"}
            onDoubleClick={(e) => {
              if (!isParkedText(r)) return;
              e.stopPropagation();
              selectRef(r.id);
              setEditing(r.id);
            }}
            onContextMenu={(e) => {
              if (getState().selection.length) activateBreakpoint(getState().bp, null);
              selectRef(r.id);
              openRowsMenu(e, "Reference picture", [
                runRow("Bring to front", () => raiseRef(r.id)),
                runRow("Send to back", () => lowerRef(r.id)),
                ...(r.src ? [runRow("Copy picture address", () => void navigator.clipboard?.writeText(new URL(r.src, location.origin).href))] : []),
                SEP,
                runRow("Delete reference", () => removeRef(r.id), { danger: true, keys: "⌫" }),
              ]);
            }}
            onPointerDown={(e) => {
              // Typing in it: presses place the caret, they don't drag.
              if (editing === r.id) return void e.stopPropagation();
              // A right press is for the menu (onContextMenu): no drag, no reorder.
              if (e.button === 2) return void e.stopPropagation();
              // A reference is picked on its own: the page's selection is let go.
              if (getState().selection.length) activateBreakpoint(getState().bp, null);
              selectRef(r.id);
              raiseRef(r.id);
              const el = e.currentTarget as HTMLElement;
              drag(
                e,
                (dx, dy) => moveRef(r.id, r.x + dx, r.y + dy),
                // Let go over the page: it becomes a picture there (the board keeps it otherwise).
                (m) => {
                  el.classList.remove("is-into-page");
                  previewRefDrop(-1e6, -1e6);
                  const ref = getRefs().items.find((x) => x.id === r.id);
                  if (ref) refToPage(ref, m.clientX, m.clientY);
                },
                (m) => {
                  el.classList.toggle("is-into-page", !!framePointAt(m.clientX, m.clientY));
                  previewRefDrop(m.clientX, m.clientY);
                },
              );
            }}
          >
            {r.node ? (
              <Suspense fallback={null}>
                <ParkedBlock item={r} />
              </Suspense>
            ) : <img {...refPicture(r.src, r.w * zoom)} alt="" draggable={false} />}
            {editing === r.id ? <ParkedTextEditor item={r} zoom={zoom} done={() => setEditing(null)} /> : null}
            {on ? (
              <>
                <span className="bd-ref-tag" style={{ fontSize: 11 / zoom, top: -22 / zoom, padding: `${2 / zoom}px ${6 / zoom}px`, borderRadius: 5 / zoom }}>
                  {isParkedText(r) ? "Parked text · double-click to edit · drag onto the page to use it" : r.node ? "Parked block · not on the site · drag onto the page to use it" : "Reference · not on the site"}
                </span>
                {r.node ? null : (
                <span
                  className="bd-ref-handle"
                  aria-label="Resize"
                  style={{ width: 12 / zoom, height: 12 / zoom, right: -6 / zoom, bottom: -6 / zoom, borderWidth: line }}
                  onPointerDown={(e) => {
                    const ratio = r.h / r.w;
                    drag(e, (dx) => {
                      const w = Math.max(24, r.w + dx);
                      sizeRef(r.id, w, w * ratio);
                    });
                  }}
                />
                )}
              </>
            ) : null}
          </div>
        );
      })}
    </>
  );
}

/** "Couldn't save" and similar, at the bottom left of the board. */
export function RefNotice() {
  const error = useRefs((s) => s.error);
  if (!error) return null;
  return (
    <InDock slot="bottom" name="refs">
      <div className="bd-hidden-chip bd-ref-notice" role="status">
        {error}
      </div>
    </InDock>
  );
}

/** A text block parked on the board (its words can be changed there). */
const isParkedText = (r: RefItem) => r.node?.type === "Text" && typeof (r.node.content as { text?: unknown } | undefined)?.text === "string";

/**
 * Types new words into parked text, over the block on the board. Enter keeps them (Shift+Enter
 * for a new line), Esc leaves them as they were, and clicking away keeps them too.
 */
function ParkedTextEditor({ item, zoom, done }: { item: RefItem; zoom: number; done: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const before = String((item.node!.content as { text?: string }).text ?? "");
  const closed = useRef(false);
  useEffect(() => {
    const t = ref.current!;
    t.focus();
    t.select();
  }, []);
  const finish = (keep: boolean) => {
    if (closed.current) return;
    closed.current = true;
    const text = ref.current!.value;
    if (keep && text !== before) setParkedText(item.id, text);
    done();
  };
  return (
    <textarea
      ref={ref}
      className="bd-ref-edit"
      aria-label="Words of the parked text"
      defaultValue={before}
      spellCheck
      style={{ fontSize: 15 / zoom, padding: `${6 / zoom}px ${8 / zoom}px`, borderRadius: 6 / zoom, borderWidth: 1.5 / zoom, minWidth: 260 / zoom, minHeight: 72 / zoom }}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") finish(false);
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          finish(true);
        }
      }}
      onBlur={() => finish(true)}
    />
  );
}
