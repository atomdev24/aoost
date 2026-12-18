import { IMAGE_WIDTHS, needsSizes } from "../render/media";
import { DEMO } from "./demo";
import { MAX_UPLOAD, type MediaItem } from "./media";
import { startUpload, updateUpload, UploadCancelled } from "./uploads";

const RASTER = /\.(jpe?g|png|webp|avif)$/i;

/**
 * Resize in the browser to a WebP blob. Safari (Mac and iPhone) can't make WebP from a canvas (it
 * hands back a PNG), so there the jSquash WebP encoder (libwebp in WebAssembly, Apache-2.0) does it,
 * loaded only then. Returns null if neither can.
 */
async function toWebp(bitmap: ImageBitmap, width: number): Promise<Blob | null> {
  const height = Math.round((bitmap.height / bitmap.width) * width);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
  if (blob && blob.type === "image/webp") return blob;
  try {
    const { encode } = await import("@jsquash/webp");
    const bytes = await encode(ctx.getImageData(0, 0, width, height), { quality: 82 });
    return new Blob([bytes], { type: "image/webp" });
  } catch {
    return null;
  }
}

/**
 * WebP copies at the site's widths, never wider than the original. The first size the picture is
 * narrower than gets a copy at the picture's own width, so asking for that size (or more) still
 * gets a small WebP instead of the full original (see needsSizes).
 */
async function makeVariants(bitmap: ImageBitmap, cancelled = () => false): Promise<Map<number, Blob>> {
  const out = new Map<number, Blob>();
  for (const w of IMAGE_WIDTHS) {
    if (cancelled()) break;
    const blob = await toWebp(bitmap, Math.min(w, bitmap.width));
    if (blob) out.set(w, blob);
    if (w >= bitmap.width) break;
  }
  return out;
}

const FILLED = new Set<string>();
/**
 * Pictures stored without resized copies (uploaded by Claude through the connector, or before
 * Safari could make them), or without the own-width copy a small picture now gets, get them here, in the background when the media library opens (up to 30 each time), so the
 * site stops sending visitors the full-size original. Quietly does nothing if it can't.
 */
export async function fillMissingSizes(items: MediaItem[], limit = 30): Promise<MediaItem[]> {
  if (DEMO) return [];
  const todo = items.filter((i) => i.kind === "image" && RASTER.test(i.key) && needsSizes(i.width, i.variants) && !FILLED.has(i.key)).slice(0, limit);
  const done: MediaItem[] = [];
  for (const item of todo) {
    FILLED.add(item.key);
    try {
      const bitmap = await createImageBitmap(await (await fetch(item.url)).blob());
      const variants = await makeVariants(bitmap);
      const form = new FormData();
      form.set("width", String(bitmap.width));
      form.set("height", String(bitmap.height));
      bitmap.close();
      if (!variants.size) continue;
      for (const [w, blob] of variants) form.set(`v${w}`, blob, `${w}.webp`);
      const res = await fetch(`/api/editor/media?key=${encodeURIComponent(item.key)}`, { method: "PUT", body: form, credentials: "same-origin" });
      if (res.ok) done.push(((await res.json()) as { item: MediaItem }).item);
    } catch {
      /* the next library open tries the rest */
    }
  }
  return done;
}

/**
 * Upload one file. Raster images are measured and resized to WebP variants
 * here, in the browser, so the Worker can serve the right size per screen
 * without any paid image service. Each upload shows in the upload tray with
 * its progress and a Cancel button; a cancelled upload rejects with
 * UploadCancelled (see isCancelled), which callers let pass quietly.
 */
export async function uploadFile(file: File): Promise<MediaItem> {
  let xhr: XMLHttpRequest | null = null;
  let cancelled = false;
  const id = startUpload(file.name, file.size, () => {
    cancelled = true;
    xhr?.abort();
  });
  const fail = (message: string) => {
    updateUpload(id, { status: "failed", error: message });
    return new Error(message);
  };
  if (DEMO) throw fail("Uploads are off in the demo. Pick a placeholder picture, or upload in the real editor at /admin/.");
  if (file.size > MAX_UPLOAD) throw fail(`${file.name} is over 95 MB. Use a YouTube or Vimeo link for long video.`);
  const form = new FormData();
  form.set("file", file, file.name);
  if (RASTER.test(file.name)) {
    try {
      const bitmap = await createImageBitmap(file);
      form.set("width", String(bitmap.width));
      form.set("height", String(bitmap.height));
      // Only smaller than the original (never upscale).
      for (const [w, blob] of await makeVariants(bitmap, () => cancelled)) form.set(`v${w}`, blob, `${w}.webp`);
      bitmap.close();
    } catch {
      // Unreadable image: upload it as it is.
    }
  }
  if (cancelled) throw new UploadCancelled(file.name);
  return new Promise<MediaItem>((resolve, reject) => {
    const req = (xhr = new XMLHttpRequest());
    req.open("POST", "/api/editor/media");
    req.withCredentials = true;
    req.upload.onprogress = (e) => {
      if (!e.lengthComputable) return;
      updateUpload(id, { status: "uploading", loaded: e.loaded, total: e.total });
    };
    req.upload.onloadstart = () => updateUpload(id, { status: "uploading", loaded: 0, sendingSince: Date.now() });
    req.onabort = () => reject(new UploadCancelled(file.name));
    req.onerror = () => reject(fail(`${file.name} didn't upload: the connection dropped.`));
    req.onload = () => {
      let data: { ok?: boolean; error?: string; item?: MediaItem } = {};
      try {
        data = JSON.parse(req.responseText);
      } catch {
        /* not JSON */
      }
      if (req.status < 200 || req.status >= 300 || !data.item) return reject(fail(data.error ?? `${file.name} didn't upload (${req.status}).`));
      updateUpload(id, { status: "done", loaded: 1, total: 1 });
      resolve(data.item);
    };
    req.send(form);
  });
}

