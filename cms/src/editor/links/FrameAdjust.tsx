import { useRef } from "react";
import { FRAME_DEFAULT, frameStyle, type PictureFrame } from "../../model/links";
import { imageSources } from "../../render/media";

export type FrameShape = "round" | "square" | "card";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number) => Math.round(v * 100) / 100;

/** "transform:scale(2);…" → { transform: "scale(2)", … }, for React's style prop. */
export function toStyle(css: string): React.CSSProperties {
  const out: Record<string, string> = {};
  for (const part of css.split(";").filter(Boolean)) {
    const [k, v] = part.split(/:(.*)/s) as [string, string];
    out[k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] = v;
  }
  return out;
}

/**
 * Place a picture in its frame: drag it (or use the arrow keys) to choose what stays in view,
 * zoom in or out, and choose between filling the frame and showing all of it (for logos).
 * The page draws it with the same CSS (frameStyle), so what you see here is what visitors see.
 */
export function FrameAdjust({ src, frame, shape, onChange }: { src: string; frame?: PictureFrame; shape: FrameShape; onChange: (f: PictureFrame | undefined) => void }) {
  const f = frame ?? FRAME_DEFAULT;
  const box = useRef<HTMLDivElement>(null);
  const set = (patch: Partial<PictureFrame>) => {
    const next = { ...f, ...patch };
    const plain = next.zoom === 1 && next.x === 50 && next.y === 50 && (next.fit ?? "fill") === "fill";
    onChange(plain ? undefined : { ...next, fit: next.fit === "whole" ? "whole" : undefined });
  };

  const drag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    const start = { px: e.clientX, py: e.clientY, x: f.x, y: f.y };
    // Dragging the picture right shows more of its left side: the kept point moves left.
    const move = (m: PointerEvent) => {
      const k = 100 / Math.max(f.zoom, 1);
      set({ x: round(clamp(start.x - ((m.clientX - start.px) / rect.width) * k, 0, 100)), y: round(clamp(start.y - ((m.clientY - start.py) / rect.height) * k, 0, 100)) });
    };
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };
  const keys = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 2;
    const d = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (d) {
      e.preventDefault();
      set({ x: clamp(f.x + d[0]!, 0, 100), y: clamp(f.y + d[1]!, 0, 100) });
    } else if (e.key === "+" || e.key === "=") set({ zoom: clamp(round(f.zoom + 0.1), 0.5, 4) });
    else if (e.key === "-") set({ zoom: clamp(round(f.zoom - 0.1), 0.5, 4) });
  };

  return (
    <div className="lk-frame">
      <div
        ref={box}
        className={`lk-frame-box is-${shape}`}
        role="slider"
        tabIndex={0}
        aria-label="Picture position: drag, or use the arrow keys; + and − zoom"
        aria-valuetext={`${Math.round(f.x)}% across, ${Math.round(f.y)}% down, zoom ${Math.round(f.zoom * 100)}%`}
        onPointerDown={drag}
        onKeyDown={keys}
      >
        <img src={imageSources(src).src} alt="" draggable={false} style={toStyle(frameStyle(f))} />
      </div>
      <div className="lk-frame-controls">
        <div className="lk-seg" role="radiogroup" aria-label="Fit">
          {(
            [
              ["fill", "Fill the frame"],
              ["whole", "Show all of it"],
            ] as const
          ).map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={(f.fit ?? "fill") === v} onClick={() => set({ fit: v })}>
              {label}
            </button>
          ))}
        </div>
        <div className="lk-zoom">
          <span>Zoom</span>
          <button type="button" className="lk-icon-btn" aria-label="Zoom out" onClick={() => set({ zoom: clamp(round(f.zoom - 0.1), 0.5, 4) })}>
            −
          </button>
          <input type="range" min={0.5} max={4} step={0.05} value={f.zoom} onChange={(e) => set({ zoom: Number(e.target.value) })} aria-label="Zoom" />
          <button type="button" className="lk-icon-btn" aria-label="Zoom in" onClick={() => set({ zoom: clamp(round(f.zoom + 0.1), 0.5, 4) })}>
            +
          </button>
          <output>{Math.round(f.zoom * 100)}%</output>
        </div>
        <p className="lk-hint lk-frame-hint">Drag the picture to choose what shows.</p>
        <button type="button" className="lk-link-btn is-quiet" disabled={!frame} onClick={() => onChange(undefined)}>
          Reset
        </button>
      </div>
    </div>
  );
}
