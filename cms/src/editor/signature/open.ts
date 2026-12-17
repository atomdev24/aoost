import { useSyncExternalStore } from "react";

/** Whether the Signature banner sheet is open in the CMS (⌘K "Signature banner"). */
let open = false;
const listeners = new Set<() => void>();
const set = (v: boolean) => {
  if (open === v) return;
  open = v;
  listeners.forEach((l) => l());
};
export const openSignature = () => set(true);
export const closeSignature = () => set(false);
export const toggleSignature = () => set(!open);
export const useSignatureOpen = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => open,
    () => open,
  );
