import { useEffect, useState } from "react";
import { InDock } from "./Dock";
import { dropNotice, dropUndo, undoPublish, usePublish } from "./publish";

/**
 * After a publish: "Published to the live site · N changes" with a countdown and Undo publish
 * (publish.ts undoPublish), for UNDO_MS. Never takes focus; Esc doesn't touch it.
 */
export function PublishToast() {
  const undo = usePublish((s) => s.undo);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!undo) return;
    const t = setInterval(() => {
      setNow(Date.now());
      if (Date.now() > undo.until) dropUndo();
    }, 250);
    return () => clearInterval(t);
  }, [undo]);
  if (!undo) return <PublishNotice />;
  const left = Math.max(0, Math.ceil((undo.until - now) / 1000));
  return (
    <InDock slot="bottom" name="publish-undo">
      <div className="ed-toast ed-publish-toast" role="status">
        <span className="ed-publish-toast-dot" aria-hidden="true" />
        <span>
          Published to the live site
          {undo.count ? <span className="ed-publish-toast-count">{` · ${undo.count} ${undo.count === 1 ? "change" : "changes"}`}</span> : null}
        </span>
        <span className="ed-publish-toast-left" aria-label={`${left} seconds to undo`}>
          {left} s
        </span>
        <button type="button" onClick={() => void undoPublish()}>
          Undo publish
        </button>
      </div>
    </InDock>
  );
}

/** How the publish ended ("Published. Your changes are live."), for a few seconds after it does. */
function PublishNotice() {
  const notice = usePublish((s) => s.notice);
  if (!notice) return null;
  return (
    <InDock slot="bottom" name="publish-notice">
      <div className="ed-toast ed-publish-toast" role="status">
        <span className="ed-publish-toast-dot" aria-hidden="true" />
        <span>{notice}</span>
        <button type="button" onClick={dropNotice}>
          OK
        </button>
      </div>
    </InDock>
  );
}
