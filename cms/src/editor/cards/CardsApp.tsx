import { useEffect } from "react";
import { CardsEditor } from "./CardsEditor";

/** /admin/cards on its own: the staff cards editor without the rest of the CMS (handy on a phone). */
export function CardsApp() {
  useEffect(() => {
    document.title = "Staff cards";
  }, []);
  return (
    <div className="lk-app">
      <CardsEditor
        aside={
          <a className="lk-btn is-quiet" href="/admin/">
            Full editor
          </a>
        }
      />
    </div>
  );
}
