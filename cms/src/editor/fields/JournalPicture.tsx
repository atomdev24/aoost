import { useState, type CSSProperties } from "react";
import { itemAt } from "../../components/aoost/frames";
import { cropOf, frameRatio, imgStyle, isPlain, MAX_ZOOM, panBy, type JournalCrop } from "../../components/aoost/runtime/crop.js";
import { getComponent } from "../../components/registry";
import { updateNode } from "../../model/page-ops";
import { imageSources } from "../../render/media";
import type { Node } from "../../schema";
import { itemPathOfField, withItemValue, type SlotPath } from "../canvas/slots";
import { toStyle } from "../links/FrameAdjust";
import { currentPage, getState, updatePage, useEditor } from "../store";
import { MediaInput } from "./media";
import "./journal-picture.css";

type Page = { image?: string; photo?: string; crop?: JournalCrop; note?: string; date?: string; paper?: string; spread?: boolean };
type Mode = "page" | "photo";

/** The paper behind the preview, as the site draws it (AoostJournals.styles.ts), at the preview's scale. */
const PAPER: Record<string, string> = {
  dots: "#F5F2E9 radial-gradient(#CFCabd 1px,transparent 1.2px) 0 0/9px 9px",
  dark: "#1C1C1E radial-gradient(#323236 1px,transparent 1.2px) 0 0/9px 9px",
  lined: "#F5F2E9 repeating-linear-gradient(transparent 0 calc(6% - 1px),#C9D2D9 calc(6% - 1px) 6%)",
  graph: "#F5F2E9 linear-gradient(#D6D9D1 1px,transparent 1px) 0 0/5% 5%,linear-gradient(90deg,#D6D9D1 1px,transparent 1px) 0 0/5% 5%",
  blank: "#F5F2E9",
  kraft: "#B48A5C",
  black: "#1C1C1E radial-gradient(#3A3A3E 1px,transparent 1.2px) 0 0/9px 9px",
  tracing: "#F8F6F0",
};
const DARK_PAPER = new Set(["dark", "black", "kraft"]);

const SHAPE_NAMES = [
  ["photo", "Photo"],
  ["square", "Square"],
  ["tall", "Tall"],
  ["wide", "Wide"],
] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number) => Math.round(v * 100) / 100;

/** The selected block (the journals shelf) and this page's place in it. */
function usePage(name: string | undefined): { node: Node; path: SlotPath; page: Page; dark: boolean } | null {
  const id = useEditor((s) => s.selection[0]);
  const page = useEditor(currentPage);
  const path = itemPathOfField(name);
  if (!id || !path) return null;
  let node: Node | null = null;
  for (const s of page.sections) for (const n of s.children) if (n.id === id) node = n;
  if (!node) return null;
  const content = { ...(getComponent(node.type)?.defaults.content as object), ...node.content };
  const item = itemAt(content, path) as Page | undefined;
  const journal = itemAt(content, path.slice(0, -2)) as { dark?: boolean } | undefined;
  return item ? { node, path, page: item, dark: !!journal?.dark } : null;
}

/** Change several of the page's values as one undo step (or merged while dragging). */
function writePage(node: Node, path: SlotPath, patch: Partial<Page>, what: string, merge?: string) {
  updatePage(
    getState().pageId,
    (p) => updateNode(p, node.id, (n) => Object.entries(patch).reduce((m, [k, v]) => withItemValue(m, path, k, v), n)),
    what,
    { merge },
  );
}

/**
 * A journal page's picture: choose or drop it, then see the page as it will look in the journal.
 * "Fill the page" covers the page (both pages for a two-page spread); "Taped photo" tapes it to the
 * page above the note, in its own shape or cropped square, tall or wide. Drag the picture to choose
 * what shows and zoom in with the slider. The site draws it with the same rules (runtime/crop.js).
 */
export function JournalPicture({ name, label }: { name: string; label: string }) {
  const at = usePage(name);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [wanted, setWanted] = useState<Mode>("photo");
  if (!at) return null;
  const { node, path, page } = at;
  const src = page.image || page.photo || "";
  const mode: Mode = page.image ? "page" : page.photo ? "photo" : wanted;
  const crop = cropOf(page.crop);
  const key = `jpic:${node.id}:${path.join(".")}`;

  const setCrop = (patch: Partial<JournalCrop>, what = "Picture on the page", merge?: string) => {
    const next: JournalCrop = { ...crop, ...patch };
    // its own shape needs its size to be zoomed (the site can't know it before the picture loads)
    if ((next.shape ?? "photo") === "photo" && natural) next.ar = round(natural.w / natural.h);
    else delete next.ar;
    writePage(node, path, { crop: isPlain(next) ? undefined : next }, what, merge);
  };
  const choose = (v: string) => {
    setNatural(null);
    if (!v) return writePage(node, path, { image: undefined, photo: undefined, crop: undefined }, "Remove picture");
    writePage(node, path, mode === "page" ? { image: v, photo: undefined, crop: undefined } : { photo: v, image: undefined, crop: undefined }, "Picture on the page");
  };
  const switchMode = (m: Mode) => {
    setWanted(m);
    if (!src || m === mode) return;
    writePage(node, path, m === "page" ? { image: src, photo: undefined } : { photo: src, image: undefined }, m === "page" ? "Fill the page" : "Taped photo");
  };

  const ratio = mode === "photo" ? frameRatio(crop) : 0;
  const canMove = mode === "page" || ratio > 0;
  const drag = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !natural || !canMove) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    const start = { px: e.clientX, py: e.clientY, crop };
    const move = (m: PointerEvent) => setCrop(panBy(start.crop, m.clientX - start.px, m.clientY - start.py, { w: r.width, h: r.height }, natural), "Move picture", key);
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
    if (d && canMove) {
      e.preventDefault();
      setCrop({ x: clamp(crop.x + d[0]!, 0, 100), y: clamp(crop.y + d[1]!, 0, 100) }, "Move picture", key);
    } else if (e.key === "+" || e.key === "=") setCrop({ zoom: clamp(round(crop.zoom + 0.1), 1, MAX_ZOOM) }, "Zoom picture", key);
    else if (e.key === "-") setCrop({ zoom: clamp(round(crop.zoom - 0.1), 1, MAX_ZOOM) }, "Zoom picture", key);
  };

  const paper = page.paper && PAPER[page.paper] ? page.paper : at.dark ? "dark" : "dots";
  const ink = DARK_PAPER.has(paper) ? "#EDEBE4" : "#2A2A2C";
  const img = src ? imageSources(src).src : "";
  const onLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const i = e.currentTarget;
    if (i.naturalWidth && (natural?.w !== i.naturalWidth || natural?.h !== i.naturalHeight)) setNatural({ w: i.naturalWidth, h: i.naturalHeight });
  };
  const picStyle = toStyle(imgStyle(crop));
  const position = {
    role: "slider",
    tabIndex: 0,
    "aria-label": "Picture on the page: drag, or use the arrow keys; + and − zoom",
    "aria-valuetext": `${Math.round(crop.x)}% across, ${Math.round(crop.y)}% down, zoom ${Math.round(crop.zoom * 100)}%`,
    onPointerDown: drag,
    onKeyDown: keys,
  } as const;

  return (
    <div className="ed-field is-long ed-jp-field">
      <span className="ed-field-label">{label}</span>
      <div className="ed-seg ed-seg-fill" role="group" aria-label="How the picture sits on the page">
        <button type="button" aria-pressed={mode === "photo"} title="Tape it to the page, above the note" onClick={() => switchMode("photo")}>
          Taped photo
        </button>
        <button type="button" aria-pressed={mode === "page"} title={page.spread ? "Cover both pages of the spread" : "Cover the whole page"} onClick={() => switchMode("page")}>
          Fill the page
        </button>
      </div>
      <MediaInput value={src} onChange={choose} kind="image" label={label} />
      {src ? (
        <>
          <div className={`ed-jp${page.spread && mode === "page" ? " is-spread" : ""}`} style={{ background: PAPER[paper], color: ink } as CSSProperties}>
            {mode === "page" ? (
              <div className={`ed-jp-full${canMove ? " can-move" : ""}`} {...position}>
                <img src={img} alt="" draggable={false} onLoad={onLoad} style={picStyle} />
              </div>
            ) : (
              <div className="ed-jp-in">
                {page.date ? <span className="ed-jp-date">{page.date}</span> : null}
                <div className="ed-jp-pic">
                  {ratio ? (
                    <span className="ed-jp-fr can-move" style={{ "--ar": ratio, boxShadow: "0 2px 5px rgba(0,0,0,.22)", background: "#fff" } as CSSProperties} {...position}>
                      <img src={img} alt="" draggable={false} onLoad={onLoad} style={picStyle} />
                    </span>
                  ) : (
                    <img className="ed-jp-own" src={img} alt="" draggable={false} onLoad={onLoad} style={{ boxShadow: "0 2px 5px rgba(0,0,0,.22)", background: "#fff" }} {...position} />
                  )}
                  <i className="ed-jp-tape" style={{ background: "rgba(232,226,200,.72)" }} aria-hidden="true" />
                </div>
                {page.note ? <span className="ed-jp-note">{page.note}</span> : null}
              </div>
            )}
          </div>
          {mode === "photo" ? (
            <div className="ed-seg ed-seg-fill" role="group" aria-label="Photo shape">
              {SHAPE_NAMES.map(([v, name]) => (
                <button key={v} type="button" aria-pressed={crop.shape === v} title={v === "photo" ? "Its own shape" : `Crop it ${name.toLowerCase()}`} onClick={() => setCrop({ shape: v }, "Photo shape")}>
                  {name}
                </button>
              ))}
            </div>
          ) : null}
          <div className="ed-control ed-jp-zoom">
            <span className="ed-label">Zoom</span>
            <input className="ed-range" type="range" min={1} max={MAX_ZOOM} step={0.05} value={crop.zoom} aria-label="Zoom" onChange={(e) => setCrop({ zoom: Number(e.target.value) }, "Zoom picture", key)} />
            <span className="ed-range-value">{Math.round(crop.zoom * 100)}%</span>
          </div>
          <div className="ed-jp-foot">
            <p className="ed-hint">{canMove ? "Drag the picture to choose what shows." : "Zoom in or pick a shape to crop it."}</p>
            <button type="button" className="ed-btn ed-btn-sm" disabled={!page.crop} onClick={() => writePage(node, path, { crop: undefined }, "Reset picture")}>
              Reset
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
