import { useSyncExternalStore } from "react";

/** Whether the Shapes studio is open in the CMS (the rail's Shapes button, ⌘K "Shapes"). */
let open = false;
const listeners = new Set<() => void>();
const set = (v: boolean) => {
  if (open === v) return;
  open = v;
  listeners.forEach((l) => l());
};
export const openShapes = () => set(true);
export const closeShapes = () => set(false);
export const toggleShapes = () => set(!open);
export const useShapesOpen = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => open,
    () => open,
  );
