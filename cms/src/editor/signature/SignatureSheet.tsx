import { useEffect } from "react";
import { SignatureEditor } from "./SignatureEditor";
import { closeSignature } from "./open";

/** The signature banner editor inside the CMS: a sheet over the workspace, opened from ⌘K. */
export function SignatureSheet() {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || (e.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      e.stopPropagation();
      closeSignature();
    };
    addEventListener("keydown", esc, true);
    return () => removeEventListener("keydown", esc, true);
  }, []);
  return (
    <div className="lk-sheet" role="dialog" aria-modal="true" aria-label="Signature banner">
      <SignatureEditor onClose={closeSignature} />
    </div>
  );
}
