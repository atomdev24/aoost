import { lazy, Suspense, type ReactNode } from "react";
import { ShapesEditor } from "./ShapesEditor";
import { setStudioMode, useStudioMode, type StudioMode } from "./open";

/** 3D pose brings three.js with it: loaded only when its side is opened. */
const PoseEditor = lazy(() => import("./pose/PoseEditor").then((m) => ({ default: m.PoseEditor })));

/**
 * The studio: organic shapes (EDITOR-SHAPES.md) and 3D pose (EDITOR-POSE.md), one switch in the
 * top bar. Used by the rail's sheet and by /admin/shapes and /admin/pose on their own.
 */
export function Studio({ onClose, aside }: { onClose?: () => void; aside?: ReactNode }) {
  const mode = useStudioMode();
  const modes = <ModeSwitch mode={mode} />;
  if (mode === "pose")
    return (
      <Suspense fallback={<div className="lk lk-center">Loading 3D…</div>}>
        <PoseEditor onClose={onClose} aside={aside} modes={modes} />
      </Suspense>
    );
  return <ShapesEditor onClose={onClose} aside={aside} modes={modes} />;
}

function ModeSwitch({ mode }: { mode: StudioMode }) {
  const go = (m: StudioMode) => {
    setStudioMode(m);
    // On its own page, the address follows, so a reload or a bookmark opens the same side.
    if (/^\/admin\/(shapes|pose)\/?$/.test(location.pathname)) history.replaceState(history.state, "", m === "pose" ? "/admin/pose" : "/admin/shapes");
  };
  return (
    <div className="shp-modes" role="tablist" aria-label="Studio">
      <button type="button" role="tab" aria-selected={mode === "shapes"} className={mode === "shapes" ? "is-on" : ""} onClick={() => go("shapes")}>
        Shapes
      </button>
      <button type="button" role="tab" aria-selected={mode === "pose"} className={mode === "pose" ? "is-on" : ""} onClick={() => go("pose")}>
        3D
      </button>
    </div>
  );
}
