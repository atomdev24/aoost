import { useSyncExternalStore } from "react";

/** Whether the Shapes studio is open in the CMS (the rail's Shapes button, ⌘K "Shapes"). */
let open = false;
/** Which side of the studio shows: organic shapes, or 3D pose (EDITOR-POSE.md). */
export type StudioMode = "shapes" | "pose";
let mode: StudioMode = typeof location !== "undefined" && /^\/admin\/pose\/?$/.test(location.pathname) ? "pose" : "shapes";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (v: boolean) => {
  if (open === v) return;
  open = v;
  emit();
};
export const openShapes = () => set(true);
export const closeShapes = () => set(false);
export const toggleShapes = () => set(!open);
/** ⌘K "3D pose": open the studio on its 3D side. */
export const openPose = () => {
  mode = "pose";
  open = true;
  emit();
};
export const setStudioMode = (m: StudioMode) => {
  if (mode === m) return;
  mode = m;
  emit();
};
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export const useShapesOpen = () =>
  useSyncExternalStore(
    subscribe,
    () => open,
    () => open,
  );
export const useStudioMode = () =>
  useSyncExternalStore(
    subscribe,
    () => mode,
    () => mode,
  );
