import { useSyncExternalStore } from "react";

/** Whether the Staff cards sheet is open in the CMS (the rail's Cards button, ⌘K "Staff cards"). */
let open = false;
const listeners = new Set<() => void>();
const set = (v: boolean) => {
  if (open === v) return;
  open = v;
  listeners.forEach((l) => l());
};
export const openCards = () => set(true);
export const closeCards = () => set(false);
export const toggleCards = () => set(!open);
export const useCardsOpen = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => open,
    () => open,
  );
