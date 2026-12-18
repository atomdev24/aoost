import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type Anchor = { x: number; y: number; w?: number; h?: number };

/** The anchor box of an element, for opening a popover beside it. */
export const anchorOf = (el: Element): Anchor => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

/**
 * Where a popover of size `box` goes beside `anchor`, kept inside the window (`view`) with an 8px
 * margin: below or beside its anchor, moved up when it would run off the bottom, and never taller
 * than the window (it scrolls inside past that).
 */
export function popoverPlace(anchor: Anchor, box: { w: number; h: number }, side: "below" | "left" | "right", view: { w: number; h: number }) {
  const maxHeight = view.h - 16;
  const w = box.w;
  const h = Math.min(box.h, maxHeight);
  const rawLeft = side === "left" ? anchor.x - w - 8 : side === "right" ? anchor.x + (anchor.w ?? 0) + 8 : anchor.x;
  const rawTop = side === "below" ? anchor.y + (anchor.h ?? 0) + 4 : anchor.y;
  const left = Math.max(8, Math.min(rawLeft, view.w - w - 8));
  const top = Math.max(8, Math.min(rawTop, view.h - h - 8));
  const anchorRight = anchor.x + (anchor.w ?? 0);
  // If a below popover shifts left to stay inside the window, anchor its scale to the right edge.
  const shiftedRight = side === "below" && left < rawLeft && Math.abs(left + w - anchorRight) <= Math.abs(left - anchor.x);
  const origin = side === "left" ? "top right" : side === "right" ? "top left" : shiftedRight ? "top right" : "top left";
  return { left, top, origin, maxHeight };
}

/**
 * A small frosted popover in screen space (portalled to <body>). It opens
 * below its anchor (or to its left when `side` is "left"), stays inside the
 * window as it grows or the window changes, and closes on Esc or a press outside.
 */
export function Popover({ anchor, onClose, children, className = "", side = "below", label, width }: { anchor: Anchor; onClose: () => void; children: ReactNode; className?: string; side?: "below" | "left" | "right"; label?: string; width?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; origin: string; maxHeight: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const place = () => {
      const w = el.offsetWidth;
      // Its full height, even while capped to the window (then it scrolls inside).
      setPos(popoverPlace(anchor, { w, h: el.scrollHeight }, side, { w: window.innerWidth, h: window.innerHeight }));
    };
    place();
    // Place it again whenever it changes size (a picture in it loading, a control appearing) or the window does.
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    ro?.observe(el);
    for (const child of Array.from(el.children)) ro?.observe(child);
    addEventListener("resize", place);
    return () => {
      ro?.disconnect();
      removeEventListener("resize", place);
    };
  }, [anchor.x, anchor.y, anchor.w, anchor.h, side]);
  useEffect(() => {
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && onClose();
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      e.preventDefault();
      onClose();
    };
    // Wait a tick so the press that opened the popover doesn't close it.
    const t = setTimeout(() => document.addEventListener("pointerdown", down, true));
    document.addEventListener("keydown", key, true);
    // A press inside a page frame happens in another document; the window losing focus tells us.
    // Only when focus went into a frame: a file dialog or the eyedropper also blurs the window.
    const blur = () => setTimeout(() => document.activeElement?.tagName === "IFRAME" && onClose());
    addEventListener("blur", blur);
    return () => {
      clearTimeout(t);
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("keydown", key, true);
      removeEventListener("blur", blur);
    };
  }, [onClose]);
  return createPortal(
    <div ref={ref} className={`ed-pop ${className}`} data-side={side} role="dialog" aria-label={label} style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999, transformOrigin: pos?.origin, width, maxHeight: pos?.maxHeight }} onPointerDown={(e) => e.stopPropagation()}>
      {children}
    </div>,
    document.body,
  );
}

export type MenuItem = { label: string; onSelect?: () => void; note?: boolean; checked?: boolean; danger?: boolean };

/** A small menu: a popover holding a list of actions (and muted notes). */
export function Menu({ anchor, items, onClose, label }: { anchor: Anchor; items: MenuItem[]; onClose: () => void; label: string }) {
  return (
    <Popover anchor={anchor} onClose={onClose} className="ed-pop-menu" label={label}>
      <ul role="menu" aria-label={label}>
        {items.map((it) =>
          it.note ? (
            <li key={it.label} role="none" className="ed-pop-note">
              {it.label}
            </li>
          ) : (
            <li key={it.label} role="none">
              <button
                type="button"
                role="menuitem"
                className={it.danger ? "is-danger" : undefined}
                aria-checked={it.checked}
                onClick={() => {
                  onClose();
                  it.onSelect?.();
                }}
              >
                {it.label}
              </button>
            </li>
          ),
        )}
      </ul>
    </Popover>
  );
}
