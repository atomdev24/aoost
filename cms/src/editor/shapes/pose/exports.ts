import { lineArtView, objectsOf, stickerView, turntableView, type PoseView } from "../../../model/poses";
import { loadInto, loadPicture, sourcesOf, type PoseRenderer } from "./renderer";

/**
 * The 3D pose studio's other exports (EDITOR-POSE.md): a turntable video or GIF, a sticker sheet,
 * and the line art as an SVG. Each draws with the shared off-screen renderer; the libraries they
 * need load only when used.
 */

type Own = { url: string; key: string } | null;
export type Progress = (done: number) => void;

async function prepare(r: PoseRenderer, v: PoseView, own: Own) {
  const list = sourcesOf(v, own);
  await loadInto(r, list);
  const picture = v.backdrop && !v.clear ? await loadPicture(v.backdrop.url) : null;
  return { keys: list.map((l) => l.key), picture };
}

/** Even sizes (video encoders want them), the long side `long`, in the view's picture shape. */
export function videoSize(v: PoseView, long: number, ar: number) {
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
  return ar >= 1 ? { w: even(long), h: even(long / ar) } : { w: even(long * ar), h: even(long) };
}

export type TurntableOptions = { seconds: number; fps: number; w: number; h: number; only?: number };

/** One turn as an MP4 (H.264), drawn frame by frame, so every frame is sharp whatever the computer. */
export async function turntableVideo(r: PoseRenderer, v: PoseView, own: Own, o: TurntableOptions, progress: Progress): Promise<Blob> {
  if (typeof VideoEncoder === "undefined") throw new Error("This browser can't make videos. Try Chrome, Edge or Safari, or make a GIF.");
  const { keys, picture } = await prepare(r, v, own);
  const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, QUALITY_HIGH } = await import("mediabunny");
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
  // Video wants an opaque picture: a see-through view gets its background colour.
  const frame = document.createElement("canvas");
  frame.width = o.w;
  frame.height = o.h;
  const ctx = frame.getContext("2d")!;
  const source = new CanvasSource(frame, { codec: "avc", bitrate: QUALITY_HIGH });
  output.addVideoTrack(source, { frameRate: o.fps });
  await output.start();
  const n = Math.round(o.seconds * o.fps);
  for (let i = 0; i < n; i++) {
    r.draw(turntableView(v, i / n, o.only), o.w, o.h, keys, picture);
    ctx.fillStyle = v.bg;
    ctx.fillRect(0, 0, o.w, o.h);
    ctx.drawImage(r.canvas, 0, 0);
    await source.add(i / o.fps, 1 / o.fps);
    progress((i + 1) / n);
  }
  await output.finalize();
  const buf = (output.target as InstanceType<typeof BufferTarget>).buffer;
  if (!buf) throw new Error("The video couldn't be made.");
  return new Blob([buf], { type: "video/mp4" });
}

/** One turn as a looping GIF. A see-through view keeps see-through edges (GIFs have on/off see-through only). */
export async function turntableGif(r: PoseRenderer, v: PoseView, own: Own, o: TurntableOptions, progress: Progress): Promise<Blob> {
  const { keys, picture } = await prepare(r, v, own);
  const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
  const gif = GIFEncoder();
  const frame = document.createElement("canvas");
  frame.width = o.w;
  frame.height = o.h;
  const ctx = frame.getContext("2d", { willReadFrequently: true })!;
  const n = Math.round(o.seconds * o.fps);
  const delay = Math.round(1000 / o.fps);
  const format = v.clear ? "rgba4444" : "rgb565";
  for (let i = 0; i < n; i++) {
    r.draw(turntableView(v, i / n, o.only), o.w, o.h, keys, picture);
    ctx.clearRect(0, 0, o.w, o.h);
    ctx.drawImage(r.canvas, 0, 0);
    const { data } = ctx.getImageData(0, 0, o.w, o.h);
    const palette = quantize(data, 256, { format, oneBitAlpha: v.clear });
    const index = applyPalette(data, palette, format);
    const clearAt = v.clear ? palette.findIndex((c) => c[3] === 0) : -1;
    gif.writeFrame(index, o.w, o.h, { palette, delay, repeat: 0, ...(clearAt >= 0 ? { transparent: true, transparentIndex: clearAt } : {}) });
    progress((i + 1) / n);
    // Let the page breathe between frames.
    if (i % 4 === 3) await new Promise((res) => setTimeout(res, 0));
  }
  gif.finish();
  return new Blob([gif.bytes() as BlobPart], { type: "image/gif" });
}

/** A4 at 300 dpi, portrait. */
const SHEET = { w: 2480, h: 3508 };
export const SHEET_COUNTS = [4, 6, 9, 12] as const;

/** A printable sheet of die-cut stickers, the models taking turns to fill it. See-through PNG. */
export async function stickerSheet(r: PoseRenderer, v: PoseView, own: Own, count: number, progress: Progress): Promise<Blob> {
  const cols = count <= 4 ? 2 : count <= 6 ? 2 : 3;
  const rows = Math.ceil(count / cols);
  const margin = 120;
  const gap = 60;
  const cell = Math.floor(Math.min((SHEET.w - 2 * margin - (cols - 1) * gap) / cols, (SHEET.h - 2 * margin - (rows - 1) * gap) / rows));
  const sheet = document.createElement("canvas");
  sheet.width = SHEET.w;
  sheet.height = SHEET.h;
  const ctx = sheet.getContext("2d")!;
  const models = objectsOf(v).length;
  const left = (SHEET.w - cols * cell - (cols - 1) * gap) / 2;
  const top = (SHEET.h - rows * cell - (rows - 1) * gap) / 2;
  const drawn = new Map<number, HTMLCanvasElement>();
  for (let k = 0; k < count; k++) {
    const i = k % models;
    let img = drawn.get(i);
    if (!img) {
      const one = stickerView(v, i);
      const { keys } = await prepare(r, one, i === 0 ? own : null);
      r.draw(one, cell, cell, keys, null);
      img = document.createElement("canvas");
      img.width = img.height = cell;
      img.getContext("2d")!.drawImage(r.canvas, 0, 0);
      drawn.set(i, img);
    }
    const c = k % cols;
    const row = Math.floor(k / cols);
    ctx.drawImage(img, left + c * (cell + gap), top + row * (cell + gap));
    progress((k + 1) / count);
  }
  const blob = await new Promise<Blob | null>((res) => sheet.toBlob(res, "image/png"));
  if (!blob) throw new Error("The sheet couldn't be made.");
  return blob;
}

/** The line art traced into an SVG: filled ink shapes in the ink colour, on nothing. */
export async function lineArtSvg(r: PoseRenderer, v: PoseView, own: Own, w: number, h: number): Promise<string> {
  const one = lineArtView(v);
  const { keys } = await prepare(r, one, own);
  r.draw(one, w, h, keys, null);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(r.canvas, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  // Two colours only: ink where the lines are, nothing elsewhere.
  const d = img.data;
  for (let p = 0; p < d.length; p += 4) {
    const on = d[p + 3]! > 110;
    d[p] = d[p + 1] = d[p + 2] = 0;
    d[p + 3] = on ? 255 : 0;
  }
  const { default: tracer } = await import("imagetracerjs");
  const svg = tracer.imagedataToSVG(img, {
    ltres: 0.5,
    qtres: 0.5,
    pathomit: 6,
    rightangleenhance: false,
    colorsampling: 0,
    numberofcolors: 2,
    pal: [
      { r: 0, g: 0, b: 0, a: 0 },
      { r: 0, g: 0, b: 0, a: 255 },
    ],
    linefilter: true,
    roundcoords: 1,
    viewbox: true,
  });
  return tidySvg(svg, v.ink);
}

/** Keep the ink paths only, in the ink colour. */
export function tidySvg(svg: string, ink: string): string {
  const paths = svg.match(/<path[^>]*\/>/g) ?? [];
  const inked = paths.filter((p) => !/opacity="0"/.test(p)).map((p) => p.replace(/fill="[^"]*"/, `fill="${ink}"`).replace(/ stroke="[^"]*"/, "").replace(/ stroke-width="[^"]*"/, "").replace(/ opacity="[^"]*"/, ""));
  const open = svg.match(/<svg[^>]*>/)?.[0] ?? '<svg xmlns="http://www.w3.org/2000/svg">';
  return `${open}\n${inked.join("\n")}\n</svg>\n`;
}
