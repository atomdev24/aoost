import { useRef, useState } from "react";
import { frameStyle, type PictureFrame } from "../../model/links";
import { FrameAdjust, toStyle, type FrameShape } from "./FrameAdjust";
import { imageSources } from "../../render/media";
import { uploadFile } from "../media-upload";
import { UploadCancelled } from "../uploads";

/** A picture for the link-in-bio page: upload one (from the phone's photos too), or take it off. */
export function PictureInput({
  value,
  onChange,
  label,
  shape = "square",
  frame,
  onFrame,
}: {
  value?: string;
  onChange: (url: string | undefined) => void;
  label: string;
  shape?: FrameShape;
  /** How the picture sits in its frame (zoom, position, fill or whole), and its setter. */
  frame?: PictureFrame;
  onFrame?: (f: PictureFrame | undefined) => void;
}) {
  const round = shape === "round";
  const [adjusting, setAdjusting] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setProblem(null);
    try {
      const item = await uploadFile(file);
      onChange(item.url);
      onFrame?.(undefined);
    } catch (e) {
      if (!(e instanceof UploadCancelled)) setProblem(e instanceof Error ? e.message : "That picture didn't upload.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  return (
    <div className={`lk-pic${round ? " is-round" : ""}${adjusting ? " is-adjusting" : ""}`}>
      <button type="button" className="lk-pic-well" onClick={() => input.current?.click()} aria-label={value ? `Change ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`} disabled={busy}>
        {value ? <img src={imageSources(value).src} alt="" style={toStyle(frameStyle(frame))} /> : <PlusIcon />}
        {busy ? <span className="lk-pic-busy" aria-hidden="true" /> : null}
      </button>
      <div className="lk-pic-side">
        <span className="lk-pic-label">{label}</span>
        <span className="lk-pic-actions">
          <button type="button" className="lk-link-btn" onClick={() => input.current?.click()} disabled={busy}>
            {busy ? "Uploading…" : value ? "Replace" : "Upload"}
          </button>
          {value && !busy && onFrame ? (
            <button type="button" className="lk-link-btn" aria-expanded={adjusting} onClick={() => setAdjusting(!adjusting)}>
              {adjusting ? "Done" : "Adjust"}
            </button>
          ) : null}
          {value && !busy ? (
            <button
              type="button"
              className="lk-link-btn is-quiet"
              onClick={() => {
                onChange(undefined);
                onFrame?.(undefined);
                setAdjusting(false);
              }}
            >
              Remove
            </button>
          ) : null}
        </span>
        {problem ? <span className="lk-err" role="alert">{problem}</span> : null}
      </div>
      {adjusting && value && onFrame ? <FrameAdjust src={value} frame={frame} shape={shape} onChange={onFrame} /> : null}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" hidden onChange={(e) => void pick(e.target.files?.[0])} />
    </div>
  );
}

const PlusIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="M9 4v10M4 9h10" />
  </svg>
);
