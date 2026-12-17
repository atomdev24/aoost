import { useEffect } from "react";
import { ShapesEditor } from "./ShapesEditor";

/** /admin/shapes on its own: the shape studio without the rest of the CMS. */
export function ShapesApp() {
  useEffect(() => {
    document.title = "Shapes";
  }, []);
  return (
    <div className="lk-app">
      <ShapesEditor
        aside={
          <a className="lk-btn is-quiet" href="/admin/">
            Full editor
          </a>
        }
      />
    </div>
  );
}
