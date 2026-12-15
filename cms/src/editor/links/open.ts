import { useSyncExternalStore } from "react";

/** Whether the Links sheet is open in the CMS (the rail's Links button, ⌘K "Link in bio"). */
let open = false;
const listeners = new Set<() => void>();
const set = (v: boolean) => {
  if (open === v) return;
  open = v;
  listeners.forEach((l) => l());
};
export const openLinks = () => set(true);
export const closeLinks = () => set(false);
export const toggleLinks = () => set(!open);
export const useLinksOpen = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => open,
    () => open,
  );
