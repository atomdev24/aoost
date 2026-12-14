import { useEffect, useState } from "react";

/**
 * How far down the board the top chrome reaches (the top bar and the notes docked under it, like
 * the demo pill), in board pixels. Frame labels and version names stick just below it, so nothing
 * sits under the chrome at any zoom or pan.
 */
export function useChromeBottom(): number {
  const [bottom, setBottom] = useState(0);
  useEffect(() => {
    if (typeof document === "undefined") return;
    const measure = () => {
      const board = document.querySelector(".bd")?.getBoundingClientRect().top ?? 0;
      const els = [document.querySelector(".ed-top"), document.getElementById("ed-dock-top")].filter(Boolean) as Element[];
      const b = Math.max(0, ...els.map((el) => (el.childElementCount || el.classList.contains("ed-top") ? el.getBoundingClientRect().bottom : 0)));
      setBottom(Math.max(0, Math.round(b - board)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    const watch = () => {
      ro.disconnect();
      for (const el of [document.querySelector(".ed-top"), document.getElementById("ed-dock-top")]) if (el) ro.observe(el);
    };
    watch();
    const mo = new MutationObserver(() => {
      watch();
      measure();
    });
    const dock = document.getElementById("ed-dock-top");
    if (dock) mo.observe(dock, { childList: true, subtree: true });
    addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      mo.disconnect();
      removeEventListener("resize", measure);
    };
  }, []);
  return bottom;
}

/**
 * A label's top (screen px, before its own upward offset) kept below `safe`, but never lower than
 * `until` (near the frame's bottom), so it scrolls away with a frame that has left the view.
 */
export const stickTop = (top: number, safe: number, until: number) => (top >= safe ? top : Math.max(top, Math.min(safe, until)));
