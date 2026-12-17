import { useEffect } from "react";
import { ShapesEditor } from "./ShapesEditor";
import { closeShapes } from "./open";

/** The shape studio inside the CMS: a sheet over the workspace (rail "Shapes", ⌘K "Shapes"). */
export function ShapesSheet() {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || (e.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      e.stopPropagation();
      closeShapes();
    };
    addEventListener("keydown", esc, true);
    return () => removeEventListener("keydown", esc, true);
  }, []);
  return (
    <div className="lk-sheet" role="dialog" aria-modal="true" aria-label="Shapes">
      <ShapesEditor onClose={closeShapes} />
    </div>
  );
}
