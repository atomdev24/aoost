import { useEffect } from "react";
import { CardsEditor } from "./CardsEditor";
import { closeCards } from "./open";

/** The staff cards editor inside the CMS: a sheet over the workspace, opened from the rail's Cards button. */
export function CardsSheet() {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || (e.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      e.stopPropagation();
      closeCards();
    };
    addEventListener("keydown", esc, true);
    return () => removeEventListener("keydown", esc, true);
  }, []);
  return (
    <div className="lk-sheet" role="dialog" aria-modal="true" aria-label="Staff cards">
      <CardsEditor onClose={closeCards} />
    </div>
  );
}
