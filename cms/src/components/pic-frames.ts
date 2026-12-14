import type { FrameFit, Responsive } from "../schema";
import type { FrameSlot } from "./types";

/**
 * Framing for the pictures inside any block (focal point, Cover / Fit / Free with zoom and pan, per
 * screen size), without each block describing its pictures by hand.
 *
 * A block opts in with `autoFrames: true` and marks each picture it draws with `data-pic` (picAttr):
 * the dotted path of the picture's field in the content, e.g. "image" or "cards.2.image". The frame
 * is stored next to the field, under the field's name plus "Frame" ("imageFrame"), so a block can
 * have several pictures on one item. Pictures without a frame render exactly as before.
 */

type Obj = Record<string, unknown>;
type Path = (string | number)[];

/** A value that is a picture address (the repo's art, an upload, or a full URL to an image file). */
export const PICTURE = /\.(avif|webp|jpe?g|png|gif|svg)(?:[?#]|$)/i;

/** The `data-pic` value for a picture's field. */
export const picAttr = (path: Path) => path.join(".");

/** Where a picture field's frame is kept on its item. */
export const frameKey = (field: string) => `${field}Frame`;

const isObj = (v: unknown): v is Obj => v !== null && typeof v === "object" && !Array.isArray(v);
const skip = (k: string) => k.endsWith("Frame") || k === "frame" || k === "size" || k === "style";
const words = (k: string) => k.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A plain name for the editor: "Photo", "Image, item 3". */
function label(path: Path, field: string): string {
  const name = cap(words(field));
  const n = path.length ? path[path.length - 1] : undefined;
  return typeof n === "number" ? `${name}, item ${n + 1}` : name;
}

/** Every picture in a block's content, as frame slots (it walks objects and lists, any depth). */
export function autoSlots(content: unknown): FrameSlot[] {
  const out: FrameSlot[] = [];
  const walk = (item: Obj, path: Path) => {
    for (const [k, v] of Object.entries(item)) {
      if (skip(k)) continue;
      if (typeof v === "string") {
        if (!PICTURE.test(v)) continue;
        const frame = item[frameKey(k)] as Responsive<FrameFit> | undefined;
        out.push({ path, key: frameKey(k), field: k, label: label(path, k), selector: `[data-pic="${picAttr([...path, k])}"]`, kind: "img", src: v, ...(frame ? { frame } : {}) });
      } else if (Array.isArray(v)) v.forEach((x, i) => isObj(x) && walk(x, [...path, k, i]));
      else if (isObj(v)) walk(v, [...path, k]);
    }
  };
  if (isObj(content)) walk(content, []);
  return out;
}

/** The pictures of a block that can be framed: its own list, or every marked picture when it opts in. */
export function slotsFor(def: { frames?: unknown; autoFrames?: boolean } | undefined, content: unknown): FrameSlot[] {
  if (!def) return [];
  if (def.frames) return (def.frames as (c: unknown) => FrameSlot[])(content);
  return def.autoFrames ? autoSlots(content) : [];
}
