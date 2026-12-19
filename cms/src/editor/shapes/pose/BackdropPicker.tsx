import { useEffect, useRef, useState } from "react";
import { imageSources } from "../../../render/media";
import { isCancelled, listMedia, uploadFile, type MediaItem } from "../../media";
import { Modal } from "../../ui/kit";

const PICTURE = /\.(jpe?g|png|webp|avif|gif)(\?|$)/i;

/**
 * Choose a background picture for a 3D view: one from the media library, or upload one (it goes into
 * the library too). Works on /admin/pose on its own, without the full editor around it.
 */
export function BackdropPicker({ onPick, onClose }: { onPick: (url: string) => void; onClose: () => void }) {
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let live = true;
    listMedia()
      .then((all) => live && setItems(all.filter((i) => PICTURE.test(i.url)).sort((a, b) => b.uploaded.localeCompare(a.uploaded))))
      .catch((e: Error) => live && (setProblem(e.message), setItems([])));
    return () => {
      live = false;
    };
  }, []);
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setProblem(null);
    try {
      onPick((await uploadFile(file)).url);
    } catch (e) {
      if (!isCancelled(e)) setProblem((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="Background picture" onClose={onClose} wide>
      <div className="pose-pick">
        <div className="pose-pick-top">
          <button type="button" className="lk-btn is-primary" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? "Uploading…" : "Upload a picture"}
          </button>
          <span className="lk-hint">Or pick one from the media library.</span>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" hidden onChange={(e) => void upload(e.target.files?.[0])} />
        </div>
        {problem ? <p className="shp-error">{problem}</p> : null}
        {items === null ? <p className="lk-hint">Loading the media library…</p> : null}
        {items && !items.length && !problem ? <p className="lk-hint">No pictures in the media library yet.</p> : null}
        {items?.length ? (
          <ul className="pose-pick-grid">
            {items.map((i) => (
              <li key={i.key}>
                <button type="button" onClick={() => onPick(i.url)} title={i.name} aria-label={`Use ${i.name}`}>
                  <img src={imageSources(i.url).src} alt="" loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Modal>
  );
}
