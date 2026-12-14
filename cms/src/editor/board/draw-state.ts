import { useSyncExternalStore } from "react";
import { showTip } from "../tips/tips";

/** The tools that draw on the board: drag out a shape or a text box, Figma style. */
export const DRAW_TOOLS = ["rect", "ellipse", "line", "text"] as const;
export type DrawTool = (typeof DRAW_TOOLS)[number];
export const isDrawTool = (t: string): t is DrawTool => (DRAW_TOOLS as readonly string[]).includes(t);

let drawing: DrawTool | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Arm a drawing tool (choosing it again puts it down). One shape, then back to Select. */
export function setDraw(tool: DrawTool | null) {
  drawing = tool === drawing ? null : tool;
  if (drawing) showTip("draw");
  emit();
}
export const stopDraw = () => {
  if (drawing === null) return;
  drawing = null;
  emit();
};
export const getDraw = () => drawing;
export const useDraw = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => drawing,
  );
