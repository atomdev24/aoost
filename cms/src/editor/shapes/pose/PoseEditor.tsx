import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { aspectRatio, ASPECTS } from "../../../model/shapes";
import {
  addObject,
  applyPatch,
  LIGHTS,
  LOOK_KEYS,
  lineUp,
  lookOf,
  mixedLooks,
  reorder,
  setLook,
  spaceEvenly,
  type OwnLook,
  defaultView,
  MAX_OBJECTS,
  objectNames,
  objectsOf,
  panBackdrop,
  removeObject,
  shadowOf,
  SHADOW_NAMES,
  SHADOWS,
  INKED,
  LOOKS,
  MODEL_NAMES,
  MODELS,
  newViewId,
  panBy,
  panLimit,
  STYLE_NAMES,
  STYLES,
  validatePoses,
  VIEWS,
  wrapAngle,
  type ModelId,
  type PoseView,
  type PosesDoc,
} from "../../../model/poses";
import { DEMO } from "../../demo";
import { Status } from "../../links/LinksEditor";
import { useSeparateDoc } from "../../links/use-doc";
import { docApi } from "../../links/links-api";
import { isCancelled, uploadFile } from "../../media";
import { Choice, ColorInput, Group, Slider } from "../ShapesEditor";
import { BackdropPicker } from "./BackdropPicker";

import { loadInto, loadPicture, PoseRenderer, sourcesOf } from "./renderer";
import "./pose.css";

/** Turntable, sticker sheet and SVG: loaded when the dialog opens. */
const MoreExports = lazy(() => import("./MoreExports").then((m) => ({ default: m.MoreExports })));

const posesApi = docApi<PosesDoc>("poses");

type Tab = "pose" | "look" | "scene" | "sticker";
const TAB_NAMES: Record<Tab, string> = { pose: "Pose", look: "Look", scene: "Scene", sticker: "Sticker" };

/** Lines over the preview to place things by; never in the picture. Remembered on this device. */
const GUIDES = ["thirds", "grid", "centre"] as const;
type Guides = (typeof GUIDES)[number];
const GUIDE_NAMES: Record<Guides, string> = { thirds: "Thirds", grid: "Grid", centre: "Centre" };
const GUIDES_KEY = "aoost.pose.guides";
function storedGuides(): { on: boolean; kind: Guides } {
  try {
    const raw = localStorage.getItem(GUIDES_KEY) ?? "";
    const [on, kind] = raw.split(":");
    return { on: on === "on", kind: (GUIDES as readonly string[]).includes(kind ?? "") ? (kind as Guides) : "thirds" };
  } catch {
    return { on: false, kind: "thirds" };
  }
}
const EXPORT_SIZES = [1600, 2400, 3600] as const;
/** Your own .glb, opened for this visit only (not saved with views). */
type OwnFile = { name: string; key: string; url: string };

const exportSize = (v: PoseView, long: number) => {
  const ar = aspectRatio(v.aspect);
  return ar >= 1 ? { w: long, h: Math.round(long / ar) } : { w: Math.round(long * ar), h: long };
};
const fileName = (name: string) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "view"}.png`;
/** The parts of a view that move the model (locked by Lock). */
const POSE_KEYS = ["turn", "tip", "roll", "zoom", "x", "y", "lens"] as const;

type Tool = "turn" | "move" | "picture";
const TOOLS: readonly { id: Tool; label: string; title: string }[] = [
  { id: "turn", label: "Turn", title: "Drag turns the model (shift-drag moves it)" },
  { id: "move", label: "Move", title: "Drag moves the model in the picture (shift-drag turns it)" },
  { id: "picture", label: "Background", title: "Drag moves the background picture; scroll zooms it" },
];
/** A move slider's value as a share of the frame: 0 is centred. */
const place = (v: number) => (Math.abs(v) < 0.005 ? "Centre" : `${v > 0 ? "+" : "−"}${Math.round(Math.abs(v) * 50)}%`);

/**
 * 3D pose (EDITOR-POSE.md): turn the skull or the clover to the view you want, lock it, keep the
 * view, and make a picture of it: shaded, line art, a pencil sketch or a flat sticker, with no
 * background if you like. Lives beside Shapes (the "3D" switch in its top bar).
 */
export function PoseEditor({ onClose, aside, modes }: { onClose?: () => void; aside?: ReactNode; modes?: ReactNode }) {
  const lib = useSeparateDoc<PosesDoc>(posesApi, validatePoses, "the 3D views");
  const { state } = lib;
  const [work, setWork] = useState<PoseView>(() => defaultView("skull"));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  /** What a plain drag on the preview does: turn the model, or move it in the frame. */
  const [tool, setTool] = useState<Tool>("turn");
  /** Which model in the picture the Pose controls and drags act on. */
  const [sel, setSelState] = useState(0);
  const selRef = useRef(0);
  const setSel = useCallback((i: number) => {
    selRef.current = i;
    setSelState(i);
  }, []);
  const [guides, setGuidesState] = useState(storedGuides);
  const setGuides = (g: { on: boolean; kind: Guides }) => {
    setGuidesState(g);
    try {
      localStorage.setItem(GUIDES_KEY, `${g.on ? "on" : "off"}:${g.kind}`);
    } catch {
      /* private mode: just this visit */
    }
  };
  const [choosing, setChoosing] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  /** With several models: does the Look tab change all of them, or only the picked one? */
  const [lookScope, setLookScope] = useState<"all" | "one">("all");
  const [own, setOwn] = useState<OwnFile | null>(null);
  const [tab, setTab] = useState<Tab>("pose");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [exportLong, setExportLong] = useState<(typeof EXPORT_SIZES)[number]>(2400);
  const undo = useRef<PoseView[]>([]);
  const redo = useRef<PoseView[]>([]);

  const side = useMemo(() => {
    try {
      return new PoseRenderer();
    } catch {
      return null;
    }
  }, []);
  useEffect(() => () => side?.dispose(), [side]);

  const edit = useCallback((fn: (v: PoseView) => PoseView, opts: { history?: boolean } = {}) => {
    setWork((v) => {
      const next = fn(v);
      if (opts.history !== false) {
        undo.current = [...undo.current.slice(-80), v];
        redo.current = [];
      }
      return next;
    });
  }, []);
  /** Before a drag: one undo step for the whole drag. */
  const mark = useCallback(() => {
    setWork((v) => {
      undo.current = [...undo.current.slice(-80), v];
      redo.current = [];
      return v;
    });
  }, []);

  // A saved view writes its changes into the library as you go.
  const lastWritten = useRef("");
  useEffect(() => {
    if (!editingId || !state) return;
    const text = JSON.stringify(work);
    if (text === lastWritten.current) return;
    lastWritten.current = text;
    lib.change((d) => ({ ...d, views: d.views.map((s) => (s.id === editingId ? { ...work, id: s.id } : s)) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work, editingId]);

  const back = () => {
    const prev = undo.current.pop();
    if (!prev) return;
    redo.current.push(work);
    setWork(prev);
  };
  const forward = () => {
    const next = redo.current.pop();
    if (!next) return;
    undo.current.push(work);
    setWork(next);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      if ((e.target as HTMLElement | null)?.closest("input[type=text], input:not([type]), textarea")) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.shiftKey) forward();
      else back();
    };
    addEventListener("keydown", key, true);
    return () => removeEventListener("keydown", key, true);
  });

  const set = <K extends keyof PoseView>(k: K, v: PoseView[K]) => edit((r) => ({ ...r, [k]: v }));
  const objects = objectsOf(work);
  const names = objectNames(work);
  const at = Math.min(sel, objects.length - 1);
  if (at !== selRef.current) selRef.current = at;
  const cur = objects[at]!;
  const setPose = (patch: Partial<PoseView>) => {
    if (locked) return;
    edit((r) => applyPatch(r, at, patch));
  };
  const addModel = () => {
    if (locked) return;
    const { view, index } = addObject(work, at);
    edit(() => view);
    setSel(index);
  };
  const removeModel = () => {
    if (locked || objects.length < 2) return;
    if (at === 0 && own) setOwn(null);
    edit((r) => removeObject(r, at));
    setSel(Math.max(0, at - 1));
  };
  // The move sliders reach further when zoomed in (and never hide where the model already is).
  const xyLim = Math.max(panLimit(work.zoom), Math.abs(cur.x), Math.abs(cur.y));
  const shadow = shadowOf(work);
  const several = objects.length > 1;
  const oneLook = several && lookScope === "one";
  /** The look the Look tab shows and changes: the picked model's own, or everyone's. */
  const look = oneLook ? lookOf(work, cur) : { style: work.style, color: work.color, ink: work.ink, outline: work.outline };
  const setLookPart = (patch: OwnLook) => edit((r) => setLook(r, oneLook ? at : -1, patch));
  /** A starting look: style and colours go to the scope, the rest (lines, background) to the view. */
  const applyLook = (patch: Partial<PoseView>) =>
    edit((r) => {
      const own = Object.fromEntries(Object.entries(patch).filter(([k]) => (LOOK_KEYS as readonly string[]).includes(k))) as OwnLook;
      const rest = Object.fromEntries(Object.entries(patch).filter(([k]) => !(LOOK_KEYS as readonly string[]).includes(k)));
      return setLook(oneLook ? { ...r, ...pickLineKeys(rest) } : { ...r, ...rest }, oneLook ? at : -1, own);
    });
  const arrange = (fn: (v: PoseView) => PoseView) => !locked && edit(fn);
  const step = (dir: 1 | -1) => {
    if (locked) return;
    const r = reorder(work, at, dir);
    edit(() => r.view);
    setSel(r.index);
  };
  const setBackdrop = (patch: Partial<NonNullable<PoseView["backdrop"]>>) => edit((r) => (r.backdrop ? { ...r, backdrop: { ...r.backdrop, ...patch } } : r));

  /** Swap the picked model for another, turned to that model's usual start. */
  const pickModel = (m: ModelId) => {
    const ownHere = !!own && at === 0;
    if (ownHere) setOwn(null);
    if (m === cur.model && !ownHere) return;
    const d = defaultView(m);
    edit((r) => applyPatch(r, at, { model: m, turn: d.turn, tip: d.tip, roll: d.roll }));
  };
  const openFile = (f: File) => {
    if (!/\.glb$/i.test(f.name)) {
      setNote("Pick a .glb file (Blender: File → Export → glTF 2.0, format glb).");
      return;
    }
    if (own) URL.revokeObjectURL(own.url);
    const url = URL.createObjectURL(f);
    const key = `file:${f.name}:${f.size}:${f.lastModified}`;
    setOwn({ name: f.name.replace(/\.glb$/i, ""), key, url });
    setSel(0);
    setEditingId(null);
    setLocked(false);
    setNote("Your file is open for this visit. Views of it can't be saved yet: download the picture instead.");
  };

  const save = () => {
    if (!state || own) return;
    const id = newViewId(state.doc);
    const name = work.name === "Untitled" ? `${MODEL_NAMES[work.model]} ${state.doc.views.length + 1}` : work.name;
    const kept = { ...work, id, name };
    lastWritten.current = JSON.stringify(kept);
    lib.change((d) => ({ ...d, views: [kept, ...d.views] }));
    setWork(kept);
    setEditingId(id);
    setLocked(true);
    setNote(`Saved as "${name}" and locked. Changes to its look save as you go.`);
  };
  const saveCopy = () => {
    setEditingId(null);
    edit((r) => ({ ...r, name: `${r.name} copy` }), { history: false });
    setTimeout(() => setNote("A copy: press Save to keep it."), 0);
  };
  const open = (v: PoseView) => {
    lastWritten.current = JSON.stringify(v);
    undo.current = [];
    redo.current = [];
    setOwn(null);
    setEditingId(v.id);
    setLocked(true);
    setSel(0);
    setWork(v);
  };
  const remove = (v: PoseView) => {
    if (!confirm(`Delete "${v.name}"? Pictures already added to the media library stay.`)) return;
    lib.change((d) => ({ ...d, views: d.views.filter((x) => x.id !== v.id) }));
    if (editingId === v.id) setEditingId(null);
  };

  const render = async (long: number) => {
    if (!side) throw new Error("3D needs WebGL 2, which this browser doesn't offer.");
    const list = sourcesOf(work, own);
    await loadInto(side, list);
    const picture = work.backdrop && !work.clear ? await loadPicture(work.backdrop.url) : null;
    const { w, h } = exportSize(work, long);
    return side.png(work, w, h, list.map((l) => l.key), picture);
  };
  const download = async () => {
    setBusy("Drawing…");
    try {
      const blob = await render(exportLong);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = fileName(own ? `${own.name} ${work.name}` : work.name);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const toMedia = async () => {
    setBusy("Adding to media…");
    try {
      const blob = await render(exportLong);
      const item = await uploadFile(new File([blob], fileName(work.name), { type: "image/png" }));
      if (editingId) edit((r) => ({ ...r, image: item.url }), { history: false });
      setNote(`In the media library as ${item.name}. Pick it in any picture block.`);
    } catch (e) {
      if (!isCancelled(e)) setNote((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (lib.loadError) {
    return (
      <div className="lk lk-center">
        <p>{lib.loadError}</p>
        <button type="button" className="lk-btn" onClick={() => void lib.reload()}>
          Try again
        </button>
      </div>
    );
  }
  if (!state) return <div className="lk lk-center">Loading 3D views…</div>;
  const saved = state.doc.views;
  const hasChanges = state.unpublished && (saved.length > 0 || !!state.live);
  const inked = INKED.includes(look.style) || look.outline || objects.some((o) => { const l = lookOf(work, o); return INKED.includes(l.style) || l.outline; });

  return (
    <div className="lk shp pose">
      <header className="lk-top">
        <div className="lk-top-title">
          {onClose ? (
            <button type="button" className="lk-icon-btn" onClick={() => void lib.flush().then(onClose)} aria-label="Close 3D pose" title="Close (saves first)">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          ) : null}
          <div>
            <h1>3D pose</h1>
            <span className="lk-addr">{DEMO ? "Demo: publishing only pretends" : "Turn a model, keep the view, make a picture"}</span>
          </div>
          {modes}
        </div>
        <div className="lk-top-actions">
          <Status save={lib.save} publish={lib.publish} unpublished={hasChanges} />
          <button
            type="button"
            className="lk-btn is-quiet"
            title="Keeps the saved views in the site's history (content/poses.json). Pictures in the media library don't need it."
            disabled={!hasChanges || lib.publish.kind === "publishing" || lib.save.kind === "invalid"}
            onClick={() => void lib.doPublish()}
          >
            {lib.publish.kind === "publishing" ? "Publishing…" : "Publish"}
          </button>
          {aside}
        </div>
      </header>

      {lib.notice || note ? (
        <div className="lk-notice" role="status">
          <span>{lib.notice ?? note}</span>
          <button type="button" className="lk-link-btn" onClick={() => (lib.notice ? lib.clearNotice() : setNote(null))}>
            OK
          </button>
        </div>
      ) : null}

      <div className="shp-body">
        <section className="shp-stage" aria-label="Preview">
          <Stage
            view={work}
            own={own}
            locked={locked}
            tool={tool === "picture" && !work.backdrop ? "turn" : tool}
            selected={at}
            names={names}
            guides={guides.on ? guides.kind : null}
            onSelect={setSel}
            onStart={mark}
            onMove={(patch) => setWork((v) => applyPatch(v, selRef.current, patch))}
          />
          <div className="shp-bar">
            <input className="shp-name" aria-label="Name" value={work.name} maxLength={80} onChange={(e) => edit((r) => ({ ...r, name: e.target.value || "Untitled" }), { history: false })} />
            <div className="shp-choice pose-tool" role="radiogroup" aria-label="Dragging the preview">
              {TOOLS.filter((t) => t.id !== "picture" || (work.backdrop && !work.clear)).map((t) => (
                <button key={t.id} type="button" role="radio" aria-checked={tool === t.id} className={tool === t.id ? "is-on" : ""} disabled={locked} onClick={() => setTool(t.id)} title={t.title}>
                  {t.label}
                </button>
              ))}
            </div>
            <button type="button" className={`lk-btn pose-lock${locked ? " is-on" : ""}`} aria-pressed={locked} onClick={() => setLocked((l) => !l)} title={locked ? "Unlock to turn the model again" : "Lock the view so it can't be moved by accident"}>
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <rect x="3" y="7" width="10" height="7" rx="1.5" />
                <path d={locked ? "M5.5 7V5a2.5 2.5 0 015 0v2" : "M5.5 7V5a2.5 2.5 0 014.8-1"} />
              </svg>
              {locked ? "Locked" : "Lock"}
            </button>
            {editingId ? (
              <button type="button" className="lk-btn" onClick={saveCopy}>
                Make a copy
              </button>
            ) : (
              <button type="button" className="lk-btn is-primary" onClick={save} disabled={!!own} title={own ? "Views of your own file can't be saved yet" : "Keep this view"}>
                Save view
              </button>
            )}
            <span className="shp-bar-gap" />
            <button type="button" className={`lk-btn pose-guides-btn${guides.on ? " is-on" : ""}`} aria-pressed={guides.on} onClick={() => setGuides({ ...guides, on: !guides.on })} title="Guide lines over the preview (never in the picture)">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
                <rect x="1.5" y="1.5" width="13" height="13" rx="1.5" />
                <path d="M6 1.5v13M10 1.5v13M1.5 6h13M1.5 10h13" />
              </svg>
              Guides
            </button>
            <button type="button" className="lk-icon-btn" onClick={back} aria-label="Undo" title="Undo (⌘Z)">
              ↶
            </button>
            <button type="button" className="lk-icon-btn" onClick={forward} aria-label="Redo" title="Redo (⇧⌘Z)">
              ↷
            </button>
          </div>
          <p className="pose-help">{locked ? "Locked: the look can still change." : tool === "picture" && work.backdrop ? "Drag to move the background picture. Scroll to zoom it." : tool === "move" ? "Drag to move. Shift-drag to turn. Scroll or pinch to zoom. Arrow keys nudge." : "Drag to turn. Shift-drag, right-drag or two fingers to move. Scroll or pinch to zoom. Arrow keys nudge."}</p>
          <div className="shp-export">
            <label className="shp-inline">
              <span>Size</span>
              <select value={exportLong} onChange={(e) => setExportLong(Number(e.target.value) as (typeof EXPORT_SIZES)[number])}>
                {EXPORT_SIZES.map((s) => {
                  const { w, h } = exportSize(work, s);
                  return (
                    <option key={s} value={s}>
                      {w} × {h}
                    </option>
                  );
                })}
              </select>
            </label>
            <label className="lk-check shp-inline">
              <input type="checkbox" checked={work.clear} onChange={(e) => set("clear", e.target.checked)} />
              <span>No background</span>
            </label>
            <span className="shp-bar-gap" />
            <button type="button" className="lk-btn" disabled={!side} onClick={() => setMoreOpen(true)} title="Turntable video or GIF, sticker sheet, line art as SVG">
              More…
            </button>
            <button type="button" className="lk-btn" disabled={!!busy || !side} onClick={() => void download()}>
              Download PNG
            </button>
            <button type="button" className="lk-btn is-primary" disabled={!!busy || !side || DEMO} onClick={() => void toMedia()} title={DEMO ? "Not in the demo" : "Make a PNG and put it in the media library"}>
              {busy ?? "Add to media"}
            </button>
          </div>
        </section>

        <aside className="shp-controls" aria-label="Controls">
          <div className="shp-tabs" role="tablist">
            {(["pose", "look", "scene", "sticker"] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "is-on" : ""} onClick={() => setTab(t)}>
                {TAB_NAMES[t]}
              </button>
            ))}
          </div>
          <div className="shp-panel">
            {tab === "pose" ? (
              <>
                <Group title="In the picture">
                  <div className="pose-objects" role="radiogroup" aria-label="Pick a model to pose">
                    {names.map((n, i) => (
                      <button key={i} type="button" role="radio" aria-checked={i === at} className={`pose-object${i === at ? " is-on" : ""}`} onClick={() => setSel(i)}>
                        {i === 0 && own ? own.name : n}
                      </button>
                    ))}
                    <button type="button" className="pose-object pose-add" disabled={locked || objects.length >= MAX_OBJECTS} onClick={addModel} title={objects.length >= MAX_OBJECTS ? `Up to ${MAX_OBJECTS} models` : "Add a copy of the picked model, to pose on its own"}>
                      + Add
                    </button>
                  </div>
                  {objects.length > 1 ? (
                    <div className="pose-arrange">
                      <button type="button" className="lk-btn" disabled={locked || at === objects.length - 1} onClick={() => step(1)} title="Draw it in front of the next one">
                        Bring forward
                      </button>
                      <button type="button" className="lk-btn" disabled={locked || at === 0} onClick={() => step(-1)} title="Draw it behind the one before">
                        Send back
                      </button>
                      <button type="button" className="lk-btn" disabled={locked} onClick={() => arrange((v) => lineUp(v, at))} title="Every model at this one's height">
                        Line up
                      </button>
                      <button type="button" className="lk-btn" disabled={locked} onClick={() => arrange(spaceEvenly)} title="Even gaps from left to right">
                        Space evenly
                      </button>
                    </div>
                  ) : null}
                  {objects.length > 1 ? (
                    <p className="lk-hint pose-objects-hint">
                      Tap a model in the preview or here to pose it.{" "}
                      <button type="button" className="lk-link-btn" disabled={locked} onClick={removeModel}>
                        Remove {at === 0 && own ? own.name : names[at]}
                      </button>
                    </p>
                  ) : null}
                </Group>
                <Group title={objects.length > 1 ? `Model (${at === 0 && own ? own.name : names[at]})` : "Model"}>
                  <div className="shp-choice pose-models" role="radiogroup">
                    {MODELS.map((m) => (
                      <button key={m} type="button" role="radio" aria-checked={!(own && at === 0) && cur.model === m} className={!(own && at === 0) && cur.model === m ? "is-on" : ""} onClick={() => pickModel(m)}>
                        {MODEL_NAMES[m]}
                      </button>
                    ))}
                    <label className={`pose-file${own && at === 0 ? " is-on" : ""}`} title="Open a .glb from your computer, for this visit (it takes the first model's place)">
                      <input type="file" accept=".glb,model/gltf-binary" onChange={(e) => (e.target.files?.[0] ? openFile(e.target.files[0]) : undefined, (e.target.value = ""))} />
                      {own ? own.name : "Your file…"}
                    </label>
                  </div>
                </Group>
                <Group title="Quick views">
                  <div className="pose-views">
                    {VIEWS.map((q) => (
                      <button key={q.name} type="button" className="lk-btn" disabled={locked} onClick={() => setPose({ turn: q.turn, tip: q.tip, roll: q.roll })}>
                        {q.name}
                      </button>
                    ))}
                  </div>
                </Group>
                <fieldset className="pose-fields" disabled={locked}>
                  <Group title="Turn">
                    <Slider label="Turn" value={cur.turn} min={-180} max={180} step={1} onChange={(v) => setPose({ turn: v })} format={deg} hint="Round, as on a turntable" />
                    <Slider label="Tip" value={cur.tip} min={-180} max={180} step={1} onChange={(v) => setPose({ tip: v })} format={deg} hint="Towards you or away" />
                    <Slider label="Roll" value={cur.roll} min={-180} max={180} step={1} onChange={(v) => setPose({ roll: v })} format={deg} hint="Tilted in the picture" />
                  </Group>
                  <Group title="Frame">
                    <Slider label="Zoom" value={work.zoom} min={0.3} max={4} step={0.01} onChange={(v) => setPose({ zoom: v })} format={(v) => `${Math.round(v * 100)}%`} />
                    <Slider label="Lens" value={work.lens} onChange={(v) => setPose({ lens: v })} hint="Flat like a technical drawing, or wide with strong perspective" format={(v) => (v < 0.08 ? "Flat" : v > 0.75 ? "Wide" : String(Math.round(v * 100)))} />
                    <Slider label="Size" value={cur.size} min={0.2} max={3} step={0.01} onChange={(v) => setPose({ size: v })} format={(v) => `${Math.round(v * 100)}%`} hint="This model's size, next to the others" />
                    <Slider label="Left / right" value={cur.x} min={-xyLim} max={xyLim} step={0.01} onChange={(v) => setPose({ x: v })} format={place} hint="Move the model across the picture" />
                    <Slider label="Up / down" value={cur.y} min={-xyLim} max={xyLim} step={0.01} onChange={(v) => setPose({ y: v })} format={place} hint="Move the model up or down the picture" />
                    <button type="button" className="lk-link-btn pose-centre" onClick={() => setPose(objects.length > 1 ? { x: 0, y: 0 } : { x: 0, y: 0, zoom: 1 })}>
                      {objects.length > 1 ? "Centre this model" : "Centre and fit"}
                    </button>
                  </Group>
                </fieldset>
                <Group title="Guides">
                  <div className="shp-choice pose-guide-kinds" role="radiogroup" aria-label="Guides">
                    <button type="button" role="radio" aria-checked={!guides.on} className={!guides.on ? "is-on" : ""} onClick={() => setGuides({ ...guides, on: false })}>
                      Off
                    </button>
                    {GUIDES.map((g) => (
                      <button key={g} type="button" role="radio" aria-checked={guides.on && guides.kind === g} className={guides.on && guides.kind === g ? "is-on" : ""} onClick={() => setGuides({ on: true, kind: g })}>
                        {GUIDE_NAMES[g]}
                      </button>
                    ))}
                  </div>
                  <p className="lk-hint">Only on screen: pictures never show them.</p>
                </Group>
                <Group title="Picture shape">
                  <div className="shp-choice">
                    {ASPECTS.map((a) => (
                      <button key={a} type="button" role="radio" aria-checked={work.aspect === a} className={work.aspect === a ? "is-on" : ""} onClick={() => set("aspect", a)}>
                        {a}
                      </button>
                    ))}
                  </div>
                </Group>
              </>
            ) : null}

            {tab === "look" ? (
              <>
                {several ? (
                  <Group title="Change the look of">
                    <div className="shp-choice pose-scope" role="radiogroup" aria-label="Change the look of">
                      <button type="button" role="radio" aria-checked={!oneLook} className={!oneLook ? "is-on" : ""} onClick={() => setLookScope("all")}>
                        All models
                      </button>
                      <button type="button" role="radio" aria-checked={oneLook} className={oneLook ? "is-on" : ""} onClick={() => setLookScope("one")}>
                        {at === 0 && own ? own.name : names[at]} only
                      </button>
                    </div>
                    {!oneLook && mixedLooks(work) ? <p className="lk-hint">Some models have a look of their own; what you change here goes to all of them.</p> : null}
                  </Group>
                ) : null}
                <Group title="Start from">
                  <div className="pose-looks">
                    {LOOKS.map((l) => (
                      <button key={l.name} type="button" className="lk-btn" onClick={() => applyLook(l.patch)}>
                        {l.name}
                      </button>
                    ))}
                  </div>
                </Group>
                <Group title="Style">
                  <Choice options={STYLES} names={STYLE_NAMES} value={look.style} onChange={(v) => setLookPart({ style: v })} />
                  {!INKED.includes(look.style) ? (
                    <label className="lk-check">
                      <input type="checkbox" checked={look.outline} onChange={(e) => setLookPart({ outline: e.target.checked })} />
                      <span>Ink outline</span>
                    </label>
                  ) : null}
                </Group>
                {inked ? (
                  <Group title="Lines">
                    <Slider label="Thickness" value={work.line} min={0.5} max={8} step={0.1} onChange={(v) => set("line", v)} format={(v) => v.toFixed(1)} />
                    <Slider label="Detail" value={work.detail} onChange={(v) => set("detail", v)} hint="Low: the outline only. High: folds, petals and creases too" />
                    {objects.some((o) => lookOf(work, o).style === "sketch") ? <Slider label="Shading" value={work.gloss} onChange={(v) => set("gloss", v)} hint="How much pencil hatching" /> : null}
                  </Group>
                ) : null}
                <Group title="Colours">
                  <div className="shp-colors">
                    {look.style === "metal" || look.style === "clay" || look.style === "flat" ? <ColorInput label="Model" value={look.color} onChange={(v) => setLookPart({ color: v })} /> : null}
                    {inked ? <ColorInput label="Ink" value={look.ink} onChange={(v) => setLookPart({ ink: v })} /> : null}
                    <ColorInput label={work.style === "sketch" ? "Paper" : "Background"} value={work.bg} onChange={(v) => set("bg", v)} />
                  </div>
                </Group>
                {objects.some((o) => { const st = lookOf(work, o).style; return st !== "line" && st !== "flat"; }) ? (
                  <Group title="Light">
                    <div className="pose-lights">
                      {LIGHTS.map((l) => (
                        <button key={l.name} type="button" className="lk-btn" onClick={() => edit((r) => ({ ...r, ...l.patch }))}>
                          {l.name}
                        </button>
                      ))}
                    </div>
                    <Slider label="Comes from" value={work.light} min={0} max={360} step={1} onChange={(v) => set("light", v)} format={deg} />
                    <Slider label="Height" value={work.height} onChange={(v) => set("height", v)} hint="Low: long shadows from the side. High: light from the front" />
                    <Slider label="Rim light" value={work.rim ?? 0} onChange={(v) => set("rim", v)} hint="A light from behind that traces the edges" />
                    <Slider label="Soft light" value={work.fill ?? 0.5} onChange={(v) => set("fill", v)} hint="How much soft light fills the shadows" />
                    {objects.some((o) => lookOf(work, o).style === "metal") ? <Slider label="Gloss" value={work.gloss} onChange={(v) => set("gloss", v)} /> : null}
                  </Group>
                ) : null}
              </>
            ) : null}

            {tab === "scene" ? (
              <>
                <Group title="Background">
                  <div className="shp-colors">
                    <ColorInput label={work.style === "sketch" ? "Paper" : "Colour"} value={work.bg} onChange={(v) => set("bg", v)} />
                  </div>
                  {work.backdrop ? (
                    <>
                      <div className="pose-backdrop">
                        <img src={work.backdrop.url} alt="" />
                        <div>
                          <button type="button" className="lk-btn" onClick={() => setChoosing(true)} disabled={DEMO}>
                            Change picture
                          </button>
                          <button type="button" className="lk-link-btn" onClick={() => edit((r) => ({ ...r, backdrop: undefined }))}>
                            Remove
                          </button>
                        </div>
                      </div>
                      <Slider label="Picture zoom" value={work.backdrop.zoom} min={1} max={4} step={0.01} onChange={(v) => setBackdrop({ zoom: v })} format={(v) => `${Math.round(v * 100)}%`} />
                      <Slider label="Picture left / right" value={work.backdrop.x} min={0} max={100} step={0.5} onChange={(v) => setBackdrop({ x: v })} format={(v) => `${Math.round(v)}%`} hint="Which part of the picture shows, across" />
                      <Slider label="Picture up / down" value={work.backdrop.y} min={0} max={100} step={0.5} onChange={(v) => setBackdrop({ y: v })} format={(v) => `${Math.round(v)}%`} hint="Which part of the picture shows, up and down" />
                      <p className="lk-hint">Or pick Background by the preview and drag the picture; scroll to zoom it.</p>
                    </>
                  ) : (
                    <button type="button" className="lk-btn" onClick={() => setChoosing(true)} disabled={DEMO} title={DEMO ? "Not in the demo" : "A picture from the media library, behind the models"}>
                      Add a background picture
                    </button>
                  )}
                  {work.clear ? <p className="lk-hint">No background is on (Sticker), so the PNG is see-through and skips the background.</p> : null}
                </Group>
                <Group title="Shadow">
                  <Choice options={SHADOWS} names={SHADOW_NAMES} value={shadow.kind} onChange={(v) => set("shadow", v)} />
                  {shadow.kind !== "none" ? (
                    <>
                      <Slider label="Strength" value={shadow.strength} onChange={(v) => set("shadowStrength", v)} hint="How dark the shadow is" />
                      <Slider label="Softness" value={shadow.soft} onChange={(v) => set("shadowSoft", v)} hint="Crisp or blurred edges" />
                      {shadow.kind === "drop" ? <Slider label="Distance" value={shadow.distance} onChange={(v) => set("shadowDistance", v)} hint="How far it falls from the model" /> : null}
                      <p className="lk-hint">It falls away from the light: change where the light comes from under Look.</p>
                    </>
                  ) : null}
                </Group>
              </>
            ) : null}

            {tab === "sticker" ? (
              <>
                <Group title="Border">
                  <Slider label="Border" value={work.border} min={0} max={80} step={1} onChange={(v) => set("border", v)} format={(v) => (v === 0 ? "None" : String(Math.round(v)))} hint="A die-cut edge round the model, like a sticker" />
                  {work.border > 0 ? <ColorInput label="Border colour" value={work.borderColor} onChange={(v) => set("borderColor", v)} /> : null}
                </Group>
                <Group title="Background">
                  <label className="lk-check">
                    <input type="checkbox" checked={work.clear} onChange={(e) => set("clear", e.target.checked)} />
                    <span>No background (transparent PNG)</span>
                  </label>
                  <button type="button" className="lk-btn" onClick={() => edit((r) => ({ ...r, ...LOOKS.find((l) => l.name === "Sticker")!.patch }))}>
                    Make it a sticker
                  </button>
                </Group>
              </>
            ) : null}
          </div>
        </aside>

        <section className="shp-library" aria-label="Saved views">
          <h2>Saved views {saved.length ? <span>{saved.length}</span> : null}</h2>
          {saved.length === 0 ? (
            <p className="lk-hint">Views you save show here, locked. Open one to change its look or make another picture.</p>
          ) : (
            <ul>
              {saved.map((s) => (
                <li key={s.id} className={editingId === s.id ? "is-open" : ""}>
                  <button type="button" className="shp-saved" onClick={() => open(s)} aria-label={`Open ${s.name}`}>
                    <Thumb view={s} renderer={side} height={96} />
                    <span>{s.name}</span>
                  </button>
                  <button type="button" className="shp-del" aria-label={`Delete ${s.name}`} title="Delete" onClick={() => remove(s)}>
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {moreOpen ? (
        <Suspense fallback={null}>
          <MoreExports renderer={side} view={work} own={own} names={names} selected={at} baseName={own ? `${own.name} ${work.name}` : work.name} onClose={() => setMoreOpen(false)} />
        </Suspense>
      ) : null}
      {choosing ? (
        <BackdropPicker
          onClose={() => setChoosing(false)}
          onPick={(url) => {
            setChoosing(false);
            setTool("picture");
            edit((r) => ({ ...r, clear: false, backdrop: { url, x: r.backdrop?.x ?? 50, y: r.backdrop?.y ?? 50, zoom: r.backdrop?.zoom ?? 1 } }));
          }}
        />
      ) : null}
    </div>
  );
}

const deg = (v: number) => `${Math.round(v)}°`;
/** The line settings a starting look brings along when it's applied to one model. */
const pickLineKeys = (p: Partial<PoseView>): Partial<PoseView> => {
  const out: Partial<PoseView> = {};
  for (const k of ["line", "detail"] as const) if (p[k] !== undefined) (out as Record<string, unknown>)[k] = p[k];
  return out;
};

/**
 * The big preview: drag to turn or move the picked model (the Turn | Move switch; shift, right-drag
 * or two fingers for moving too), tap a model to pick it, arrow keys to nudge, wheel or pinch to
 * zoom. With Background on, dragging and the wheel move and zoom the background picture.
 * Redrawn on the next frame after a change, sharp on retina. Guides sit over it, never in it.
 */
function Stage({
  view,
  own,
  locked,
  tool,
  selected,
  names,
  guides,
  onSelect,
  onStart,
  onMove,
}: {
  view: PoseView;
  own: OwnFile | null;
  locked: boolean;
  tool: Tool;
  selected: number;
  names: string[];
  guides: Guides | null;
  onSelect: (i: number) => void;
  onStart: () => void;
  onMove: (patch: Partial<PoseView>) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<PoseRenderer | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState<string | null>(null);
  const [picture, setPicture] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ar = aspectRatio(view.aspect);
  const latest = useRef(view);
  latest.current = view;
  const picked = useRef(selected);
  picked.current = selected;
  const list = sourcesOf(view, own);
  const keys = list.map((l) => l.key);
  const want = [...new Set(keys)].join("|");

  useEffect(() => {
    if (!canvas.current) return;
    try {
      renderer.current = new PoseRenderer(canvas.current);
    } catch (e) {
      setError((e as Error).message);
    }
    return () => renderer.current?.dispose();
  }, []);

  useEffect(() => {
    let live = true;
    const r = renderer.current;
    if (!r) return;
    if (list.every((l) => r.has(l.key))) {
      setReady(want);
      return;
    }
    setReady(null);
    loadInto(r, list)
      .then(() => {
        if (!live) return;
        setReady(want);
        setError(null);
      })
      .catch(() => live && setError("The model couldn't be loaded. Check the connection and try again."));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want]);

  const pictureUrl = view.backdrop?.url;
  useEffect(() => {
    let live = true;
    if (!pictureUrl) {
      setPicture(null);
      return;
    }
    loadPicture(pictureUrl)
      .then((img) => live && setPicture(img))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [pictureUrl]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const { width, height } = el.getBoundingClientRect();
      const w = Math.min(width, height * ar);
      setSize({ w: Math.floor(w), h: Math.floor(w / ar) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ar]);

  useEffect(() => {
    if (!renderer.current || !size.w || ready !== want) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const id = requestAnimationFrame(() => {
      try {
        renderer.current?.draw(view, Math.round(size.w * dpr), Math.round(size.h * dpr), keys, view.backdrop && picture?.src === new URL(view.backdrop.url, location.href).href ? picture : null);
      } catch (e) {
        setError((e as Error).message);
      }
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, size, ready, want, picture]);

  const objectNow = () => objectsOf(latest.current)[picked.current] ?? objectsOf(latest.current)[0]!;

  // Pointers: one drags to turn or move (by the tool; shift, right or middle button for the other), two move and pinch.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; zoom: number; cx: number; cy: number; x: number; y: number } | null>(null);
  const down = (e: React.PointerEvent) => {
    if (locked) return;
    if (e.button === 1) e.preventDefault(); // no autoscroll: the middle button moves the model
    (e.target as Element).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      // Tap a model to pick it: the drag then acts on that one.
      if (tool !== "picture" && renderer.current && latest.current.more?.length) {
        const r = (e.target as Element).getBoundingClientRect();
        const hit = renderer.current.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
        if (hit >= 0 && hit !== picked.current) {
          picked.current = hit;
          onSelect(hit);
        }
      }
      onStart();
    }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const v = latest.current;
      const o = objectNow();
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: v.zoom, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, x: o.x, y: o.y };
    }
  };
  const move = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || locked) return;
    const now = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, now);
    const v = latest.current;
    const o = objectNow();
    const half = size.h / 2 || 1;
    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const p = pinch.current;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2;
      const zoom = clamp(p.zoom * (d / (p.d || 1)), 0.3, 4);
      onMove({ zoom, ...panBy({ x: p.x, y: p.y, zoom }, (cx - p.cx) / (half * ar), -(cy - p.cy) / half) });
      return;
    }
    const dx = now.x - prev.x;
    const dy = now.y - prev.y;
    if (tool === "picture" && v.backdrop && picture?.naturalWidth) {
      onMove({ backdrop: { ...v.backdrop, ...panBackdrop(v.backdrop, dx, dy, picture.naturalWidth, picture.naturalHeight, size.w, size.h) } });
      return;
    }
    // Right or middle button always moves; shift swaps the tool.
    const moving = e.buttons === 2 || e.buttons === 4 || (tool === "move") !== e.shiftKey;
    if (moving) onMove(panBy({ ...o, zoom: v.zoom }, dx / (half * ar), -dy / half));
    else onMove({ turn: wrapAngle(o.turn + dx * 0.45), tip: wrapAngle(o.tip + dy * 0.45) });
  };
  const up = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };
  // Arrow keys on the focused preview nudge the picked model (shift: further). One undo step per run of presses.
  const nudging = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const key = (e: React.KeyboardEvent) => {
    const dir = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[e.key];
    if (!dir || locked || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (!nudging.current) onStart();
    clearTimeout(nudging.current);
    nudging.current = setTimeout(() => (nudging.current = undefined), 600);
    const step = e.shiftKey ? 0.1 : 0.02;
    onMove(panBy({ ...objectNow(), zoom: latest.current.zoom }, dir[0] * step, dir[1] * step));
  };
  // Wheel zoom: a native listener, so the page doesn't scroll instead.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const wheel = (e: WheelEvent) => {
      if (locked) return;
      e.preventDefault();
      if (!t) onStart();
      clearTimeout(t);
      t = setTimeout(() => (t = undefined), 400);
      const v = latest.current;
      const f = Math.exp(-e.deltaY * 0.0015);
      if (tool === "picture" && v.backdrop) onMove({ backdrop: { ...v.backdrop, zoom: Math.round(clamp(v.backdrop.zoom * f, 1, 4) * 100) / 100 } });
      else onMove({ zoom: clamp(v.zoom * f, 0.3, 4) });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [locked, tool, onStart, onMove]);

  const several = names.length > 1;
  return (
    <div ref={box} className="shp-preview pose-preview">
      <canvas
        ref={canvas}
        className={`${view.clear ? "is-clear" : ""}${locked ? " is-locked" : tool === "turn" ? "" : " is-move"}`}
        style={{ width: size.w, height: size.h }}
        role="img"
        aria-label={`${view.name}: ${STYLE_NAMES[view.style]}, ${several ? `${names.length} models, ${names[selected]} picked` : `turned ${Math.round(view.turn)}°, tipped ${Math.round(view.tip)}°`}`}
        tabIndex={locked ? -1 : 0}
        onKeyDown={key}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
      />
      {guides && size.w ? <GuideLines kind={guides} w={size.w} h={size.h} /> : null}
      {several && size.w ? (
        <span className="pose-picked" style={{ left: `calc(50% - ${size.w / 2}px + 10px)`, top: `calc(50% - ${size.h / 2}px + 10px)` }}>
          {names[selected]}
        </span>
      ) : null}
      {ready !== want && !error ? <p className="pose-loading">Loading the model…</p> : null}
      {error ? <p className="shp-error pose-loading">{error}</p> : null}
    </div>
  );
}

/** Thirds, a square grid, or centre lines over the preview. Drawn in difference, so they show on any background. */
function GuideLines({ kind, w, h }: { kind: Guides; w: number; h: number }) {
  const lines: [number, number, number, number][] = [];
  if (kind === "thirds") {
    for (const f of [1 / 3, 2 / 3]) lines.push([w * f, 0, w * f, h], [0, h * f, w, h * f]);
  } else if (kind === "grid") {
    const cell = Math.min(w, h) / 8;
    for (let x = w / 2 % cell; x < w; x += cell) lines.push([x, 0, x, h]);
    for (let y = h / 2 % cell; y < h; y += cell) lines.push([0, y, w, y]);
  } else {
    lines.push([w / 2, 0, w / 2, h], [0, h / 2, w, h / 2]);
  }
  return (
    <svg className="pose-guides" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {lines.map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
      ))}
      {kind === "centre" ? <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * 0.02} /> : null}
    </svg>
  );
}
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A small picture of a saved view, drawn by the shared renderer. */
function Thumb({ view, renderer, height }: { view: PoseView; renderer: PoseRenderer | null; height: number }) {
  const [src, setSrc] = useState<string | null>(null);
  const key = JSON.stringify({ ...view, id: "", name: "", image: "" });
  const ar = aspectRatio(view.aspect);
  useEffect(() => {
    if (!renderer) return;
    let live = true;
    const t = setTimeout(() => {
      const list = sourcesOf(view);
      void Promise.all([loadInto(renderer, list), view.backdrop && !view.clear ? loadPicture(view.backdrop.url).catch(() => null) : null]).then(([, picture]) => {
        if (!live) return;
        const h = height * 2;
        setSrc(renderer.thumb(view, Math.round(h * ar), h, list.map((l) => l.key), picture));
      });
    }, 150);
    return () => {
      live = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, renderer, height]);
  return <span className={`shp-thumb${view.clear ? " is-clear" : ""}`} style={{ height, aspectRatio: String(ar) }}>{src ? <img src={src} alt="" /> : null}</span>;
}
