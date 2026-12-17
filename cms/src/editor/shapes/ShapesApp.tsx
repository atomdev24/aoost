import { useEffect } from "react";
import { Studio } from "./Studio";

/** /admin/shapes and /admin/pose on their own: the studio without the rest of the CMS. */
export function ShapesApp() {
  useEffect(() => {
    document.title = /^\/admin\/pose/.test(location.pathname) ? "3D pose" : "Shapes";
  }, []);
  return (
    <div className="lk-app">
      <Studio
        aside={
          <a className="lk-btn is-quiet" href="/admin/">
            Full editor
          </a>
        }
      />
    </div>
  );
}
