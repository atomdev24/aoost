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

/** Normalise an angle to -180..180. */
export const wrapAngle = (a: number) => {
  const r = ((((a + 180) % 360) + 360) % 360) - 180;
  return r === -180 ? 180 : r;
};
