import { useState } from "react";
import { aspectRatio } from "../../../model/shapes";
import { type PoseView } from "../../../model/poses";
import { isCancelled, uploadFile } from "../../media";
import { DEMO } from "../../demo";
import { Modal } from "../../ui/kit";
import { lineArtSvg, SHEET_COUNTS, stickerSheet, turntableGif, turntableVideo, videoSize } from "./exports";
import type { PoseRenderer } from "./renderer";

type Made = { blob: Blob; name: string };
type Kind = "turntable" | "sheet" | "svg";

/**
 * More ways out of the 3D pose studio, in one dialog: a turntable (MP4 or GIF), a sheet of
 * stickers to print, and the line art as an SVG. Each is made on demand, then downloaded or added
 * to the media library.
 */
export function MoreExports({
  renderer,
  view,
  own,
  names,
  selected,
  baseName,
  onClose,
}: {
  renderer: PoseRenderer | null;
  view: PoseView;
  own: { url: string; key: string } | null;
  names: string[];
  selected: number;
  baseName: string;
  onClose: () => void;
}) {
  const [format, setFormat] = useState<"mp4" | "gif">("mp4");
  const [seconds, setSeconds] = useState(4);
  const [spin, setSpin] = useState<"all" | "one">("all");
  const [count, setCount] = useState<(typeof SHEET_COUNTS)[number]>(6);
  const [busy, setBusy] = useState<{ kind: Kind; part: number } | null>(null);
  const [made, setMade] = useState<Partial<Record<Kind, Made>>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const several = names.length > 1;
  const ar = aspectRatio(view.aspect);

  const run = async (kind: Kind, make: (progress: (p: number) => void) => Promise<Made>) => {
    if (!renderer || busy) return;
    setBusy({ kind, part: 0 });
    setProblem(null);
    try {
      const m = await make((part) => setBusy({ kind, part }));
      setMade((all) => ({ ...all, [kind]: m }));
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const turntable = () =>
    run("turntable", async (progress) => {
      const opts = { seconds, ...(format === "mp4" ? { fps: 30, ...videoSize(view, 1080, ar) } : { fps: 15, ...videoSize(view, 540, ar) }), only: spin === "one" && several ? selected : undefined };
      const blob = format === "mp4" ? await turntableVideo(renderer!, view, own, opts, progress) : await turntableGif(renderer!, view, own, opts, progress);
      return { blob, name: `${baseName} turntable.${format}` };
    });
  const sheet = () => run("sheet", async (progress) => ({ blob: await stickerSheet(renderer!, view, own, count, progress), name: `${baseName} stickers.png` }));
  const svg = () =>
    run("svg", async () => {
      const { w, h } = videoSize(view, 2000, ar);
      const text = await lineArtSvg(renderer!, view, own, w, h);
      return { blob: new Blob([text], { type: "image/svg+xml" }), name: `${baseName} line art.svg` };
    });

  return (
    <Modal title="More exports" onClose={onClose} wide>
      <div className="pose-more">
        {problem ? <p className="shp-error">{problem}</p> : null}
        <section>
          <h4>Turntable</h4>
          <p className="lk-hint">One full turn, looping. The light stays put, so the shading moves as it turns.</p>
          <div className="pose-more-row">
            <Seg label="Format" value={format} options={[["mp4", "Video (MP4)"], ["gif", "GIF"]]} onChange={setFormat} />
            <Seg label="Length" value={String(seconds)} options={[["3", "3 s"], ["4", "4 s"], ["6", "6 s"], ["8", "8 s"]]} onChange={(v) => setSeconds(Number(v))} />
            {several ? <Seg label="Spin" value={spin} options={[["all", "All models"], ["one", `${names[selected]} only`]]} onChange={setSpin} /> : null}
          </div>
          <Action kind="turntable" label="Make the turntable" busy={busy} made={made.turntable} onMake={turntable} onProblem={setProblem} />
        </section>
        <section>
          <h4>Sticker sheet</h4>
          <p className="lk-hint">An A4 page at 300 dpi of die-cut stickers with no background, each model in turn{view.border ? "" : ", with a white border"}. The Sticker tab sets the border.</p>
          <div className="pose-more-row">
            <Seg label="Stickers" value={String(count)} options={SHEET_COUNTS.map((n) => [String(n), String(n)] as [string, string])} onChange={(v) => setCount(Number(v) as (typeof SHEET_COUNTS)[number])} />
          </div>
          <Action kind="sheet" label="Make the sheet" busy={busy} made={made.sheet} onMake={sheet} onProblem={setProblem} />
        </section>
        <section>
          <h4>Line art as SVG</h4>
          <p className="lk-hint">The outlines and creases traced into shapes in the ink colour: sharp at any size, for print, cutting or the site.</p>
          <Action kind="svg" label="Make the SVG" busy={busy} made={made.svg} onMake={svg} onProblem={setProblem} />
        </section>
      </div>
    </Modal>
  );
}

function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <div className="pose-more-seg">
      <span>{label}</span>
      <div className="shp-choice" role="radiogroup" aria-label={label}>
        {options.map(([v, name]) => (
          <button key={v} type="button" role="radio" aria-checked={v === value} className={v === value ? "is-on" : ""} onClick={() => onChange(v)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

function Action({ kind, label, busy, made, onMake, onProblem }: { kind: Kind; label: string; busy: { kind: Kind; part: number } | null; made?: Made; onMake: () => void; onProblem: (p: string | null) => void }) {
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const mine = busy?.kind === kind;
  const download = () => {
    if (!made) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(made.blob);
    a.download = made.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const toMedia = async () => {
    if (!made) return;
    setAdding(true);
    try {
      const item = await uploadFile(new File([made.blob], made.name, { type: made.blob.type }));
      setAdded(item.name);
    } catch (e) {
      if (!isCancelled(e)) onProblem((e as Error).message);
    } finally {
      setAdding(false);
    }
  };
  return (
    <div className="pose-more-actions">
      <button type="button" className="lk-btn" disabled={!!busy} onClick={onMake}>
        {mine ? `Making… ${Math.round(busy.part * 100)}%` : made ? "Make again" : label}
      </button>
      {made && !mine ? (
        <>
          <button type="button" className="lk-btn is-primary" onClick={download}>
            Download {(made.blob.size / 1024 / 1024).toFixed(1)} MB
          </button>
          <button type="button" className="lk-btn" disabled={adding || DEMO} onClick={() => void toMedia()}>
            {adding ? "Adding…" : added ? "Added" : "Add to media"}
          </button>
        </>
      ) : null}
      {mine ? <progress max={1} value={busy.part} aria-label="Progress" /> : null}
    </div>
  );
}
