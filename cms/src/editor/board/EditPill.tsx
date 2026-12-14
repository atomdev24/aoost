import { PENCIL } from "../ui/EditingIcon";
import { useBoard } from "./store";

/**
 * "Edit Home · Desktop": the way to start editing a frame you aren't editing (Dec 2026). It shows
 * when the pointer is over that frame (CSS, .bd-frame:hover), in the middle of the part of the
 * frame on screen, drawn at screen size whatever the zoom. In another version's frame a plain
 * click no longer switches (a double-click still jumps to that block); on touch, a tap still
 * does. Other sizes of the version you're editing still switch on a click, as before.
 */
export function EditPill({ frameX, frameY, frameW, frameH, label, onEdit }: { frameX: number; frameY: number; frameW: number; frameH: number; label: string; onEdit: () => void }) {
  // The middle of what's on screen of this frame, in frame pixels (rounded so zooming re-renders rarely).
  const middle = (start: number, length: number, pan: number, screen: number, zoom: number) => {
    const from = Math.max(start, -pan / zoom);
    const to = Math.min(start + length, (screen - pan) / zoom);
    return Math.round(Math.max(0, Math.min(length, (from + to) / 2 - start)) / 8) * 8;
  };
  const top = useBoard((s) => middle(frameY, frameH, s.view.y, s.size.h || 800, s.view.zoom || 1));
  const left = useBoard((s) => middle(frameX, frameW, s.view.x, s.size.w || 1200, s.view.zoom || 1));
  // Zoomed far out the pill would be bigger than the frame and cover its neighbours: none then.
  const roomy = useBoard((s) => frameW * s.view.zoom >= 200 && frameH * s.view.zoom >= 120);
  if (!roomy) return null;
  return (
    <button
      type="button"
      className="bd-edit-pill"
      style={{ top, left }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onEdit();
      }}
    >
      {PENCIL}
      Edit {label}
    </button>
  );
}

/** Touch screens have no hover (so no pill): there a tap on a frame still switches to it. */
export const tapToSwitch = () => typeof matchMedia === "function" && matchMedia("(hover: none)").matches;

/** A click that should switch to a frame you aren't editing: a double-click, or any tap on touch. */
export const switchesFrame = (e: { detail: number }) => tapToSwitch() || e.detail >= 2;
