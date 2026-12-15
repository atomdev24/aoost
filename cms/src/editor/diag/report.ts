import { getState } from "../store";
import { editorContext } from "../problems";
import { flightSnapshot } from "../flight-recorder";
import { frames, problems } from "./diag";

/** A frame's still picture, small (480 px wide JPEG), so the report stays a few hundred KB. */
function small(canvas: HTMLCanvasElement): string | null {
  try {
    const w = Math.min(480, canvas.width);
    const h = Math.round((canvas.height * w) / canvas.width);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d")!.drawImage(canvas, 0, 0, w, h);
    return c.toDataURL("image/jpeg", 0.7);
  } catch {
    return null;
  }
}

/**
 * Everything Claude needs to see what the editor showed, in one file: the page's draft, how each
 * frame was laid out (aoostDiag.frames()), what looks wrong, where the editor was, the last moments
 * of the flight recorder and small pictures of the frames. Nothing leaves the browser until the
 * person shares the file.
 */
export function diagnosticReport() {
  const s = getState();
  const page = s.site.pages.find((p) => p.id === s.pageId) ?? null;
  let recording = "";
  try {
    recording = flightSnapshot();
  } catch {
    /* recorder not running */
  }
  const pictures: Record<string, string> = {};
  document.querySelectorAll<HTMLElement>(".bd-frame").forEach((f) => {
    const canvas = f.querySelector<HTMLCanvasElement>("canvas.bd-still-canvas");
    const key = `${f.dataset.bp}${f.classList.contains("vr-frame") ? "-variant" : ""}`;
    if (canvas && !pictures[key]) {
      const url = small(canvas);
      if (url) pictures[key] = url;
    }
  });
  return {
    kind: "aoost-diagnostic-report",
    version: 1,
    at: new Date().toISOString(),
    context: editorContext(),
    problems: problems(),
    frames: frames(),
    page,
    recording,
    pictures,
  };
}

/** Download the report as a JSON file (⋯ → Save a diagnostic report). */
export function saveDiagnosticReport() {
  const report = diagnosticReport();
  const slug = (report.page?.id ?? "page").replace(/[^a-z0-9-]+/gi, "-");
  const blob = new Blob([JSON.stringify(report, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `aoost-diagnostic-${slug}-${report.at.slice(0, 16).replace(/[:T]/g, "-")}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
