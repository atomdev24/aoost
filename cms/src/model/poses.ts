import { z } from "zod";
import { ASPECTS } from "./shapes";

/**
 * 3D pose (EDITOR-POSE.md): turn a 3D model (the skull, the clover) to the view you want, lock it,
 * keep the view, and export it as a picture: shaded, line art, a pencil-style sketch or a flat
 * silhouette, with no background and an optional sticker border. A saved view is a small recipe,
 * never a picture, kept in its own file, content/poses.json, saved and published apart from the site.
 */
export const POSES_FILE = "content/poses.json";

/** The models the studio ships with (cms/public/pose/<id>.glb, behind the editor sign-in). */
export const MODELS = ["skull", "clover"] as const;
export type ModelId = (typeof MODELS)[number];
export const MODEL_NAMES: Record<ModelId, string> = { skull: "Skull", clover: "Clover" };

export const STYLES = ["metal", "clay", "line", "sketch", "flat"] as const;
export type PoseStyle = (typeof STYLES)[number];
export const STYLE_NAMES: Record<PoseStyle, string> = { metal: "Metal", clay: "Clay", line: "Line art", sketch: "Sketch", flat: "Silhouette" };
/** Styles drawn with ink lines (their line settings always show). */
export const INKED: readonly PoseStyle[] = ["line", "sketch"];

const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "A colour like #1a2b3c");
const Unit = z.number().min(0).max(1);

/** Most models one view can hold (the first lives in the view's own fields, the rest in `more`). */
export const MAX_OBJECTS = 8;
const Size = z.number().min(0.2).max(3);

/** Another model in the same picture, posed on its own. */
export const PoseObject = z.object({
  model: z.enum(MODELS),
  turn: z.number().min(-180).max(180),
  tip: z.number().min(-180).max(180),
  roll: z.number().min(-180).max(180),
  x: z.number().min(-4).max(4),
  y: z.number().min(-4).max(4),
  /** 1 = as big as the first model at its normal size. */
  size: Size,
});
export type PoseObject = z.infer<typeof PoseObject>;

export const SHADOWS = ["none", "drop", "ground"] as const;
export type PoseShadow = (typeof SHADOWS)[number];
export const SHADOW_NAMES: Record<PoseShadow, string> = { none: "None", drop: "Drop", ground: "Ground" };

/** A picture behind the models, filling the frame: x, y (0..100) is the point kept in view, zoom 1..4. */
export const Backdrop = z.object({
  url: z.string().min(1).max(2000),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  zoom: z.number().min(1).max(4),
});
export type Backdrop = z.infer<typeof Backdrop>;

export const PoseView = z.object({
  id: z.string().regex(/^[\w-]{1,40}$/),
  name: z.string().min(1, "A name").max(80),
  model: z.enum(MODELS),
  /** Turn (around the up axis), tip (towards you) and roll (in the picture), degrees. */
  turn: z.number().min(-180).max(180),
  tip: z.number().min(-180).max(180),
  roll: z.number().min(-180).max(180),
  /** 1 = the model fills the frame; bigger is closer. */
  zoom: z.number().min(0.3).max(4),
  /** Where the model sits in the frame, in halves of the frame (0 = centred). Up to ±1, or ±zoom when zoomed in. */
  x: z.number().min(-4).max(4),
  y: z.number().min(-4).max(4),
  /** The first model's size (1 when missing). */
  size: Size.optional(),
  /** More models in the same picture, each posed on its own. */
  more: z.array(PoseObject).max(MAX_OBJECTS - 1).optional(),
  /** Lens: 0 = flat (no perspective, like a technical drawing), 1 = wide. */
  lens: Unit,
  style: z.enum(STYLES),
  /** The model's colour (metal, clay, silhouette) and the ink's. */
  color: Hex,
  ink: Hex,
  /** Ink line thickness, px per 1000 px of picture height. */
  line: z.number().min(0.5).max(8),
  /** Draw the inner creases too (folds, petals), not just the outline. */
  detail: Unit,
  /** Ink outline over the shaded styles. */
  outline: z.boolean(),
  /** Light: where it comes from (degrees round the picture, 0 = above), and how high. */
  light: z.number().min(0).max(360),
  height: Unit,
  /** Metal: how glossy. Sketch: how much shading. */
  gloss: Unit,
  bg: Hex,
  clear: z.boolean(),
  /** A picture instead of the background colour. */
  backdrop: Backdrop.optional(),
  /** Shadow under the models: a soft copy offset away from the light, or a pool on the ground. */
  shadow: z.enum(SHADOWS).optional(),
  /** How dark (0..1), how soft (0..1) and, for a drop shadow, how far (0..1). */
  shadowStrength: Unit.optional(),
  shadowSoft: Unit.optional(),
  shadowDistance: Unit.optional(),
  /** Sticker border (0 = none), px per 1000 px of picture height, and its colour. */
  border: z.number().min(0).max(80),
  borderColor: Hex,
  aspect: z.enum(ASPECTS),
  /** The last picture made from this view and added to the media library. */
  image: z.string().max(2000).optional(),
});
export type PoseView = z.infer<typeof PoseView>;

export const PosesDoc = z.object({ views: z.array(PoseView).max(300) });
export type PosesDoc = z.infer<typeof PosesDoc>;

export type PosesIssue = { path: string; message: string };

export function validatePoses(input: unknown): { ok: true; doc: PosesDoc } | { ok: false; issues: PosesIssue[] } {
  const parsed = PosesDoc.safeParse(input);
  if (!parsed.success) return { ok: false, issues: parsed.error.issues.slice(0, 20).map((i) => ({ path: i.path.join("."), message: i.message })) };
  const ids = new Set<string>();
  for (const v of parsed.data.views) {
    if (ids.has(v.id)) return { ok: false, issues: [{ path: "views", message: `Two views share the id ${v.id}.` }] };
    ids.add(v.id);
  }
  return { ok: true, doc: parsed.data };
}

export const posesToFile = (doc: PosesDoc) => JSON.stringify(doc, null, 2) + "\n";
export const starterPoses = (): PosesDoc => ({ views: [] });

export function newViewId(doc: PosesDoc): string {
  const taken = new Set(doc.views.map((v) => v.id));
  for (let i = doc.views.length + 1; ; i++) if (!taken.has(`view-${i}`)) return `view-${i}`;
}

/** A fresh view of a model: three-quarter turn, shaded, on the editor's dark ground. */
export function defaultView(model: ModelId = "skull"): PoseView {
  return {
    id: "new",
    name: "Untitled",
    model,
    turn: -30,
    tip: model === "clover" ? 55 : 8,
    roll: 0,
    zoom: 1,
    x: 0,
    y: 0,
    lens: 0.35,
    style: "metal",
    color: "#b9bcc2",
    ink: "#141516",
    line: 2.5,
    detail: 0.5,
    outline: false,
    light: 320,
    height: 0.6,
    gloss: 0.6,
    bg: "#141516",
    clear: false,
    border: 0,
    borderColor: "#ffffff",
    aspect: "1:1",
  };
}

/** Quick views: the same turns a drawing class would ask for. */
export const VIEWS: readonly { name: string; turn: number; tip: number; roll: number }[] = [
  { name: "Front", turn: 0, tip: 0, roll: 0 },
  { name: "¾", turn: -35, tip: 10, roll: 0 },
  { name: "Side", turn: -90, tip: 0, roll: 0 },
  { name: "Back", turn: 180, tip: 0, roll: 0 },
  { name: "Top", turn: 0, tip: 90, roll: 0 },
  { name: "Below", turn: 0, tip: -70, roll: 0 },
];

/** Starting looks: a style with the colours that suit it. */
export const LOOKS: readonly { name: string; patch: Partial<PoseView> }[] = [
  { name: "Chrome", patch: { style: "metal", color: "#b9bcc2", gloss: 0.75, bg: "#141516", outline: false, clear: false } },
  { name: "Clay", patch: { style: "clay", color: "#d9d4ca", bg: "#efece6", outline: false, clear: false } },
  { name: "Ink", patch: { style: "line", ink: "#141516", bg: "#f4f1ea", line: 3, detail: 0.55 } },
  { name: "Pencil", patch: { style: "sketch", ink: "#2a2a2a", bg: "#f4f1ea", line: 1.8, detail: 0.6, gloss: 0.6 } },
  { name: "Sticker", patch: { style: "flat", color: "#2236f2", ink: "#141516", outline: true, line: 3, detail: 0.3, border: 28, borderColor: "#ffffff", clear: true } },
  { name: "Neon", patch: { style: "line", ink: "#ff2d95", bg: "#141516", line: 3, detail: 0.45 } },
];

/** How far the model can move off centre (halves of the frame): further when zoomed in, so any part can be brought to the middle. */
export const panLimit = (zoom: number) => Math.min(4, Math.max(1, zoom));

/** Move a view by dx, dy halves of the frame, kept within reach. */
export function panBy(v: Pick<PoseView, "x" | "y" | "zoom">, dx: number, dy: number): { x: number; y: number } {
  const lim = panLimit(v.zoom);
  const c = (n: number) => Math.round(Math.min(lim, Math.max(-lim, n)) * 1000) / 1000;
  return { x: c(v.x + dx), y: c(v.y + dy) };
}

/** The fields that belong to one model in the picture (the rest are the camera and the look). */
export const OBJECT_KEYS = ["model", "turn", "tip", "roll", "x", "y", "size"] as const;

/** Every model in the picture, the first one made from the view's own fields. */
export function objectsOf(v: PoseView): PoseObject[] {
  return [{ model: v.model, turn: v.turn, tip: v.tip, roll: v.roll, x: v.x, y: v.y, size: v.size ?? 1 }, ...(v.more ?? [])];
}

/** Change the view: model fields go to model i, the rest (zoom, lens, look) to the view. */
export function applyPatch(v: PoseView, i: number, patch: Partial<PoseView>): PoseView {
  const own: Partial<PoseObject> = {};
  const rest: Partial<PoseView> = {};
  for (const [k, val] of Object.entries(patch)) {
    if ((OBJECT_KEYS as readonly string[]).includes(k)) (own as Record<string, unknown>)[k] = val;
    else (rest as Record<string, unknown>)[k] = val;
  }
  const next = { ...v, ...rest };
  if (!Object.keys(own).length) return next;
  if (i <= 0 || !v.more?.[i - 1]) return { ...next, ...own };
  return { ...next, more: v.more.map((o, j) => (j === i - 1 ? { ...o, ...own } : o)) };
}

/** Names for the chips: "Skull", or "Skull 1", "Skull 2" when there are several. */
export function objectNames(v: PoseView): string[] {
  const all = objectsOf(v);
  const seen: Record<string, number> = {};
  return all.map((o) => {
    const n = (seen[o.model] = (seen[o.model] ?? 0) + 1);
    return all.filter((x) => x.model === o.model).length > 1 ? `${MODEL_NAMES[o.model]} ${n}` : MODEL_NAMES[o.model];
  });
}

/**
 * Add a copy of model i, posed the same, in the emptiest spot of the frame. With more models the
 * camera steps back (zoom) so they fit side by side. Returns the new view and the new model's index.
 */
export function addObject(v: PoseView, i: number): { view: PoseView; index: number } {
  const all = objectsOf(v);
  if (all.length >= MAX_OBJECTS) return { view: v, index: i };
  const from = all[Math.min(Math.max(i, 0), all.length - 1)]!;
  // Side by side on the middle row first; a row above or below once that one is full.
  let best: [number, number] = [0.66, 0];
  for (const y of [0, 0.5, -0.5]) {
    let gap = -1;
    for (const x of [0.66, -0.66, 0, 0.33, -0.33]) {
      const g = Math.min(...all.map((o) => Math.hypot(o.x - x, o.y - y)));
      if (g > gap + 1e-6) [best, gap] = [[x, y], g];
    }
    if (gap >= 0.5) break;
  }
  const added: PoseObject = { ...from, x: best[0], y: best[1] };
  const zoom = Math.min(v.zoom, all.length + 1 >= 3 ? 0.35 : 0.5);
  return { view: { ...v, zoom, more: [...(v.more ?? []), added] }, index: all.length };
}

/** Take model i out of the picture (the last one stays). */
export function removeObject(v: PoseView, i: number): PoseView {
  const more = v.more ?? [];
  if (!more.length) return v;
  if (i > 0) return { ...v, more: more.filter((_, j) => j !== i - 1) };
  const [next, ...rest] = more as [PoseObject, ...PoseObject[]];
  return { ...v, ...next, more: rest };
}

/** Shadow settings with every value filled in. */
export const shadowOf = (v: PoseView) => ({
  kind: v.shadow ?? "none",
  strength: v.shadowStrength ?? 0.45,
  soft: v.shadowSoft ?? 0.5,
  distance: v.shadowDistance ?? 0.35,
});

/**
 * Where a backdrop picture of natural size nw × nh sits in a w × h frame: it covers the frame,
 * zoomed, with the point (x%, y%) placed as CSS object-position would.
 */
export function backdropRect(b: Backdrop, nw: number, nh: number, w: number, h: number) {
  const s = Math.max(w / nw, h / nh) * b.zoom;
  const dw = nw * s;
  const dh = nh * s;
  return { x: (w - dw) * (b.x / 100), y: (h - dh) * (b.y / 100), w: dw, h: dh };
}

/** The backdrop's new focal point after dragging it dx, dy px inside a w × h frame (stops at its edges). */
export function panBackdrop(b: Backdrop, dx: number, dy: number, nw: number, nh: number, w: number, h: number): Pick<Backdrop, "x" | "y"> {
  const r = backdropRect(b, nw, nh, w, h);
  const spareW = r.w - w;
  const spareH = r.h - h;
  const c = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
  return { x: spareW > 0.5 ? c(b.x - (dx / spareW) * 100) : b.x, y: spareH > 0.5 ? c(b.y - (dy / spareH) * 100) : b.y };
}

/** Normalise an angle to -180..180. */
export const wrapAngle = (a: number) => {
  const r = ((((a + 180) % 360) + 360) % 360) - 180;
  return r === -180 ? 180 : r;
};
