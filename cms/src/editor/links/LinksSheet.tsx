import { useEffect } from "react";
import { LinksEditor } from "./LinksEditor";
import { closeLinks } from "./open";

/** The link-in-bio editor inside the CMS: a sheet over the workspace, opened from the rail's Links button. */
export function LinksSheet() {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || (e.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      e.stopPropagation();
      closeLinks();
    };
    addEventListener("keydown", esc, true);
    return () => removeEventListener("keydown", esc, true);
  }, []);
  return (
    <div className="lk-sheet" role="dialog" aria-modal="true" aria-label="Link in bio">
      <LinksEditor onClose={closeLinks} />
    </div>
  );
}
