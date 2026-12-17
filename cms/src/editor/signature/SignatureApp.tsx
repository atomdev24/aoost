import { useEffect } from "react";
import { SignatureEditor } from "./SignatureEditor";

/** /admin/signature on its own: the signature banner editor without the rest of the CMS. */
export function SignatureApp() {
  useEffect(() => {
    document.title = "Signature banner";
  }, []);
  return (
    <div className="lk-app">
      <SignatureEditor
        aside={
          <a className="lk-btn is-quiet" href="/admin/">
            Full editor
          </a>
        }
      />
    </div>
  );
}
