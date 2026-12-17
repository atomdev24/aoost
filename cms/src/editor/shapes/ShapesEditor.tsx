import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ASPECTS,
  aspectRatio,
  FINISH_NAMES,
  FINISHES,
  FORM_NAMES,
  FORMS,
  fromPreset,
  newShapeId,
  PALETTES,
  PRESETS,
  randomSeed,
  validateShapes,
  type ShapeColors,
  type ShapeEffects,
  type ShapeRecipe,
  type ShapesDoc,
} from "../../model/shapes";
import { DEMO } from "../demo";
import { Status } from "../links/LinksEditor";
import { useSeparateDoc } from "../links/use-doc";
import { docApi } from "../links/links-api";
import { isCancelled, uploadFile } from "../media";
import { ShapeRenderer } from "./renderer";
import "../links/links.css";
import "./shapes.css";

const shapesApi = docApi<ShapesDoc>("shapes");

type Tab = "shape" | "look" | "effects";
const EXPORT_SIZES = [1600, 2400, 3600] as const;
const VARIATIONS = 6;

/** Picture size for an export: the long side is `long` pixels. */
const exportSize = (r: ShapeRecipe, long: number) => {
  const ar = aspectRatio(r.aspect);
  return ar >= 1 ? { w: long, h: Math.round(long / ar) } : { w: Math.round(long * ar), h: long };
};
const fileName = (name: string) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "shape"}.png`;

/**
 * The shape studio (EDITOR-SHAPES.md): make an organic shape from a form and a seed, keep the ones
 * you like, then colour it and add effects. "Add to media" makes a picture any page can use. The
 * same screen in the CMS (rail "Shapes", ⌘K) and on its own at /admin/shapes.
 */
export function ShapesEditor({ onClose, aside, modes }: { onClose?: () => void; aside?: ReactNode; modes?: ReactNode }) {
  const lib = useSeparateDoc<ShapesDoc>(shapesApi, validateShapes, "the shapes");
  const { state } = lib;
  const [work, setWork] = useState<ShapeRecipe>(() => fromPreset(0, randomSeed()));
  /** The saved shape being edited (its changes save as you go), or null for a new one. */
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("shape");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [exportLong, setExportLong] = useState<(typeof EXPORT_SIZES)[number]>(2400);
  const [glError, setGlError] = useState<string | null>(null);
  const undo = useRef<ShapeRecipe[]>([]);
  const redo = useRef<ShapeRecipe[]>([]);

  // One renderer for thumbnails and exports (the preview has its own canvas).
  const side = useMemo(() => {
    try {
      return new ShapeRenderer();
    } catch {
      return null;
    }
  }, []);
  useEffect(() => () => side?.dispose(), [side]);

  /** Change the shape being worked on; saved shapes save themselves. */
  const edit = useCallback(
    (fn: (r: ShapeRecipe) => ShapeRecipe, opts: { history?: boolean } = {}) => {
      setWork((r) => {
        const next = fn(r);
        if (opts.history !== false) {
          undo.current = [...undo.current.slice(-60), r];
          redo.current = [];
        }
        return next;
      });
    },
    [],
  );
  // Write edits of a saved shape into the library (the hook saves a moment later).
  const lastWritten = useRef<string>("");
  useEffect(() => {
    if (!editingId || !state) return;
    const text = JSON.stringify(work);
    if (text === lastWritten.current) return;
    lastWritten.current = text;
    lib.change((d) => ({ ...d, shapes: d.shapes.map((s) => (s.id === editingId ? { ...work, id: s.id } : s)) }));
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

  const set = <K extends keyof ShapeRecipe>(k: K, v: ShapeRecipe[K]) => edit((r) => ({ ...r, [k]: v }));
  const setFx = (k: keyof ShapeEffects, v: number) => edit((r) => ({ ...r, effects: { ...r.effects, [k]: v } }));
  const setColor = (k: keyof ShapeColors, v: string) => edit((r) => ({ ...r, colors: { ...r.colors, [k]: v } }));

  const shuffle = () => set("seed", randomSeed());
  const startFrom = (i: number) => {
    setEditingId(null);
    edit(() => fromPreset(i, randomSeed()));
  };
  const save = () => {
    if (!state) return;
    const id = newShapeId(state.doc);
    const name = work.name === "Untitled" ? `${FORM_NAMES[work.form]} ${state.doc.shapes.length + 1}` : work.name;
    const kept = { ...work, id, name };
    lastWritten.current = JSON.stringify(kept);
    lib.change((d) => ({ ...d, shapes: [kept, ...d.shapes] }));
    setWork(kept);
    setEditingId(id);
    setNote(`Saved as "${name}". Changes to it now save as you go.`);
  };
  const saveCopy = () => {
    setEditingId(null);
    edit((r) => ({ ...r, name: `${r.name} copy` }), { history: false });
    setTimeout(() => setNote("A copy: press Save to keep it."), 0);
  };
  const open = (s: ShapeRecipe) => {
    lastWritten.current = JSON.stringify(s);
    undo.current = [];
    redo.current = [];
    setEditingId(s.id);
    setWork(s);
  };
  const remove = (s: ShapeRecipe) => {
    if (!confirm(`Delete "${s.name}"? Pictures already added to the media library stay.`)) return;
    lib.change((d) => ({ ...d, shapes: d.shapes.filter((x) => x.id !== s.id) }));
    if (editingId === s.id) setEditingId(null);
  };

  const download = async () => {
    if (!side) return;
    const { w, h } = exportSize(work, exportLong);
    setBusy("Drawing…");
    try {
      const blob = await side.png(work, w, h);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = fileName(work.name);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const toMedia = async () => {
    if (!side) return;
    const { w, h } = exportSize(work, exportLong);
    setBusy("Adding to media…");
    try {
      const blob = await side.png(work, w, h);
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
  if (!state) return <div className="lk lk-center">Loading shapes…</div>;
  const saved = state.doc.shapes;
  // Nothing saved and nothing published yet: nothing to publish either.
  const hasChanges = state.unpublished && (saved.length > 0 || !!state.live);

  return (
    <div className="lk shp">
      <header className="lk-top">
        <div className="lk-top-title">
          {onClose ? (
            <button type="button" className="lk-icon-btn" onClick={() => void lib.flush().then(onClose)} aria-label="Close shapes" title="Close (saves first)">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          ) : null}
          <div>
            <h1>Shapes</h1>
            <span className="lk-addr">{DEMO ? "Demo: publishing only pretends" : "Organic shapes for covers and art"}</span>
          </div>
          {modes}
        </div>
        <div className="lk-top-actions">
          <Status save={lib.save} publish={lib.publish} unpublished={hasChanges} />
          <button
            type="button"
            className="lk-btn is-quiet"
            title="Keeps the saved shapes in the site's history (content/shapes.json). Pictures in the media library don't need it."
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
          <Preview recipe={work} onError={setGlError} />
          {glError ? <p className="shp-error">{glError}</p> : null}
          <div className="shp-bar">
            <input className="shp-name" aria-label="Name" value={work.name} maxLength={80} onChange={(e) => edit((r) => ({ ...r, name: e.target.value || "Untitled" }), { history: false })} />
            <button type="button" className="lk-btn" onClick={shuffle} title="A new shape of the same kind">
              Shuffle
            </button>
            {editingId ? (
              <button type="button" className="lk-btn" onClick={saveCopy}>
                Make a copy
              </button>
            ) : (
              <button type="button" className="lk-btn is-primary" onClick={save}>
                Save
              </button>
            )}
            <span className="shp-bar-gap" />
            <button type="button" className="lk-icon-btn" onClick={back} aria-label="Undo" title="Undo (⌘Z)">
              ↶
            </button>
            <button type="button" className="lk-icon-btn" onClick={forward} aria-label="Redo" title="Redo (⇧⌘Z)">
              ↷
            </button>
          </div>
          <Variations recipe={work} renderer={side} onPick={(seed) => set("seed", seed)} />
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
              <input type="checkbox" checked={!!work.clear} onChange={(e) => set("clear", e.target.checked || undefined)} />
              <span>No background</span>
            </label>
            <span className="shp-bar-gap" />
            <button type="button" className="lk-btn" disabled={!!busy || !side} onClick={() => void download()}>
              Download
            </button>
            <button type="button" className="lk-btn is-primary" disabled={!!busy || !side || DEMO} onClick={() => void toMedia()} title={DEMO ? "Not in the demo" : "Make a PNG and put it in the media library"}>
              {busy ?? "Add to media"}
            </button>
          </div>
        </section>

        <aside className="shp-controls" aria-label="Controls">
          <div className="shp-tabs" role="tablist">
            {(["shape", "look", "effects"] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "is-on" : ""} onClick={() => setTab(t)}>
                {t === "shape" ? "Shape" : t === "look" ? "Colour" : "Effects"}
              </button>
            ))}
          </div>
          <div className="shp-panel">
            {tab === "shape" ? (
              <>
                <Group title="Start from">
                  <div className="shp-presets">
                    {PRESETS.map((p, i) => (
                      <PresetTile key={p.name} index={i} name={p.name} renderer={side} onPick={() => startFrom(i)} />
                    ))}
                  </div>
                </Group>
                <Group title="Form">
                  <Choice options={FORMS} names={FORM_NAMES} value={work.form} onChange={(v) => set("form", v)} />
                </Group>
                <Group title="Build">
                  <Slider label="Parts" value={work.parts} onChange={(v) => set("parts", v)} />
                  <Slider label="Spread" value={work.spread} onChange={(v) => set("spread", v)} />
                  <Slider label="Melt" value={work.melt} onChange={(v) => set("melt", v)} hint="How much the parts flow into each other" />
                  <Slider label="Thickness" value={work.thickness} onChange={(v) => set("thickness", v)} />
                  <Slider label="Holes" value={work.holes} onChange={(v) => set("holes", v)} />
                </Group>
                <Group title="Place">
                  <Slider label="Size" value={work.size} min={0.4} max={1.6} onChange={(v) => set("size", v)} format={(v) => `${Math.round(v * 100)}%`} />
                  <Slider label="Turn" value={work.rotate} min={-180} max={180} step={1} onChange={(v) => set("rotate", v)} format={(v) => `${Math.round(v)}°`} />
                  <label className="lk-field">
                    <span>Mirror copies</span>
                    <select value={work.symmetry} onChange={(e) => set("symmetry", Number(e.target.value))}>
                      <option value={0}>None</option>
                      {[2, 3, 4, 5, 6, 8].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="lk-field">
                    <span>Picture shape</span>
                    <select value={work.aspect} onChange={(e) => set("aspect", e.target.value as ShapeRecipe["aspect"])}>
                      {ASPECTS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </label>
                </Group>
              </>
            ) : null}

            {tab === "look" ? (
              <>
                <Group title="Finish">
                  <Choice options={FINISHES} names={FINISH_NAMES} value={work.finish} onChange={(v) => set("finish", v)} />
                  {work.finish === "stipple" || work.finish === "halftone" || work.finish === "contour" ? (
                    <Slider label={work.finish === "contour" ? "Line spacing" : "Dot size"} value={work.dot} onChange={(v) => set("dot", v)} />
                  ) : null}
                </Group>
                <Group title="Colours">
                  <div className="shp-palettes">
                    {PALETTES.map((p) => (
                      <button key={p.name} type="button" className="shp-palette" title={p.name} aria-label={`Colours: ${p.name}`} onClick={() => edit((r) => ({ ...r, colors: { ...p.colors } }))}>
                        {(["bg", "c", "a", "b", "accent"] as const).map((k) => (
                          <span key={k} style={{ background: p.colors[k] }} />
                        ))}
                      </button>
                    ))}
                  </div>
                  <div className="shp-colors">
                    <ColorInput label="Background" value={work.colors.bg} onChange={(v) => setColor("bg", v)} />
                    <ColorInput label={work.finish === "stipple" || work.finish === "halftone" || work.finish === "contour" ? "Ink" : "Main"} value={work.colors.a} onChange={(v) => setColor("a", v)} />
                    <ColorInput label={work.finish === "stipple" || work.finish === "halftone" || work.finish === "contour" ? "Paper" : "Light"} value={work.colors.b} onChange={(v) => setColor("b", v)} />
                    <ColorInput label="Shadow" value={work.colors.c} onChange={(v) => setColor("c", v)} />
                    <ColorInput label="Veins" value={work.colors.accent} onChange={(v) => setColor("accent", v)} />
                  </div>
                </Group>
                <Group title="Light">
                  <Slider label="Comes from" value={work.light} min={0} max={360} step={1} onChange={(v) => set("light", v)} format={(v) => `${Math.round(v)}°`} />
                  <Slider label="Depth" value={work.depth} onChange={(v) => set("depth", v)} />
                </Group>
              </>
            ) : null}

            {tab === "effects" ? (
              <>
                <Group title="Bend">
                  <Slider label="Warp" value={work.effects.warp} onChange={(v) => setFx("warp", v)} />
                  <Slider label="Warp size" value={work.effects.warpSize} onChange={(v) => setFx("warpSize", v)} hint="Small = fine ripples, large = slow bends" />
                  <Slider label="Twirl" value={work.effects.twirl} onChange={(v) => setFx("twirl", v)} />
                  <Slider label="Ripple" value={work.effects.ripple} onChange={(v) => setFx("ripple", v)} />
                </Group>
                <Group title="Surface">
                  <Slider label="Veins" value={work.effects.veins} onChange={(v) => setFx("veins", v)} />
                  {work.effects.veins > 0 ? <Slider label="Vein size" value={work.effects.veinSize} onChange={(v) => setFx("veinSize", v)} /> : null}
                  <Slider label="Shadow" value={work.effects.shadow} onChange={(v) => setFx("shadow", v)} />
                  <Slider label="Soften" value={work.effects.soften} onChange={(v) => setFx("soften", v)} />
                </Group>
                <Group title="Print">
                  <Slider label="Grain" value={work.effects.grain} onChange={(v) => setFx("grain", v)} />
                  <Slider label="Paper" value={work.effects.paper} onChange={(v) => setFx("paper", v)} />
                  <Slider label="Colour split" value={work.effects.split} onChange={(v) => setFx("split", v)} />
                </Group>
              </>
            ) : null}
          </div>
        </aside>

        <section className="shp-library" aria-label="Saved shapes">
          <h2>Saved {saved.length ? <span>{saved.length}</span> : null}</h2>
          {saved.length === 0 ? (
            <p className="lk-hint">Shapes you save show here. Open one to change its colours and effects; it saves as you go.</p>
          ) : (
            <ul>
              {saved.map((s) => (
                <li key={s.id} className={editingId === s.id ? "is-open" : ""}>
                  <button type="button" className="shp-saved" onClick={() => open(s)} aria-label={`Open ${s.name}`}>
                    <Thumb recipe={s} renderer={side} height={96} />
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
    </div>
  );
}

/** The big preview: its own canvas, redrawn on the next frame after a change, sharp on retina. */
function Preview({ recipe, onError }: { recipe: ShapeRecipe; onError: (m: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ShapeRenderer | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const ar = aspectRatio(recipe.aspect);

  useEffect(() => {
    if (!canvas.current) return;
    try {
      renderer.current = new ShapeRenderer(canvas.current);
      onError(null);
    } catch (e) {
      onError((e as Error).message);
    }
    return () => renderer.current?.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    if (!renderer.current || !size.w) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const id = requestAnimationFrame(() => {
      try {
        renderer.current?.draw(recipe, Math.round(size.w * dpr), Math.round(size.h * dpr));
      } catch (e) {
        onError((e as Error).message);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [recipe, size, onError]);

  return (
    <div ref={box} className="shp-preview">
      <canvas ref={canvas} className={recipe.clear ? "is-clear" : ""} style={{ width: size.w, height: size.h }} role="img" aria-label={`${recipe.name}: ${FORM_NAMES[recipe.form]}, ${FINISH_NAMES[recipe.finish]}`} />
    </div>
  );
}

/** A small picture of a recipe, drawn by the shared renderer once the recipe settles. */
function Thumb({ recipe, renderer, height }: { recipe: ShapeRecipe; renderer: ShapeRenderer | null; height: number }) {
  const [src, setSrc] = useState<string | null>(null);
  const key = JSON.stringify({ ...recipe, id: "", name: "", image: "", clear: false });
  const ar = aspectRatio(recipe.aspect);
  useEffect(() => {
    if (!renderer) return;
    const t = setTimeout(() => {
      const h = height * 2;
      setSrc(renderer.thumb({ ...recipe, clear: false }, Math.round(h * ar), h));
    }, 120);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, renderer, height]);
  return <span className="shp-thumb" style={{ height, aspectRatio: String(ar) }}>{src ? <img src={src} alt="" /> : null}</span>;
}

/** Neighbouring seeds of the same recipe: tap one to take it. */
function Variations({ recipe, renderer, onPick }: { recipe: ShapeRecipe; renderer: ShapeRenderer | null; onPick: (seed: number) => void }) {
  const seeds = useMemo(() => Array.from({ length: VARIATIONS }, (_, i) => (recipe.seed * 31 + (i + 1) * 7777) % 2 ** 31), [recipe.seed]);
  return (
    <div className="shp-vars">
      <span className="shp-vars-label">Try</span>
      <div className="shp-vars-row">
        {seeds.map((s) => (
          <button key={s} type="button" className="shp-var" onClick={() => onPick(s)} aria-label="Use this variation">
            <Thumb recipe={{ ...recipe, seed: s }} renderer={renderer} height={64} />
          </button>
        ))}
      </div>
    </div>
  );
}

function PresetTile({ index, name, renderer, onPick }: { index: number; name: string; renderer: ShapeRenderer | null; onPick: () => void }) {
  const recipe = useMemo(() => fromPreset(index, 7 + index * 13), [index]);
  return (
    <button type="button" className="shp-preset" onClick={onPick}>
      <Thumb recipe={{ ...recipe, aspect: "1:1" }} renderer={renderer} height={56} />
      <span>{name}</span>
    </button>
  );
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="shp-group">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

export function Choice<T extends string>({ options, names, value, onChange }: { options: readonly T[]; names: Record<T, string>; value: T; onChange: (v: T) => void }) {
  return (
    <div className="shp-choice" role="radiogroup">
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={value === o} className={value === o ? "is-on" : ""} onClick={() => onChange(o)}>
          {names[o]}
        </button>
      ))}
    </div>
  );
}

export function Slider({ label, value, onChange, min = 0, max = 1, step = 0.01, hint, format }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; hint?: string; format?: (v: number) => string }) {
  const shown = format ? format(value) : String(Math.round(((value - min) / (max - min)) * 100));
  return (
    <label className="shp-slider" title={hint}>
      <span className="shp-slider-top">
        <span>{label}</span>
        <output>{shown}</output>
      </span>
      <input type="range" aria-label={label} aria-valuetext={shown} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ ["--p" as string]: `${((value - min) / (max - min)) * 100}%` }} />
    </label>
  );
}

export function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="shp-color">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
      <span>{label}</span>
    </label>
  );
}
