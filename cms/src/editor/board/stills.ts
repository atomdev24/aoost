import { useSyncExternalStore } from "react";
import type { Breakpoint } from "../../schema";
import { currentPage, getState, subscribe as subscribeEditor } from "../store";
import { getBoard, subscribeBoard } from "./store";
import { saveSnapshot } from "./snapshots";
import { CaptureStopped, heightChanged, QUIET_MS, waitForQuiet, watchInput } from "./capture-gate";

/*
 * Still pictures of the board's frames.
 *
 * Four live web pages, scaled and redrawn on every zoom step, are where the board's flicker came
 * from: Chrome dropping pieces of them (graphics memory), the page lagging its frame by a step,
 * thin lines in the design shimmering at uneven scales. A still picture scales cleanly. So each
 * frame keeps a picture of itself, taken from its own live page (pieces placed, current edits,
 * real fonts), and the board shows it in place of the live page while it moves, and for every
 * frame except the one being edited (see FrameStill).
 *
 * Pictures are retaken after edits (only if the page or its size changed), once things have been quiet for a moment and never while the
 * board moves: one capture blocks the page for about a tenth of a second, up to half a second for a
 * tall page on a laptop (capture-gate.ts says when it may start and when it gives up). Drawing only
 * the part on screen was tried: the browser still lays out the whole page for each part, so it cost more.
 */

export type Still = { canvas: HTMLCanvasElement; pageId: string; sig: string; w: number; h: number; at: number };

const BPS: Breakpoint[] = ["widescreen", "desktop", "tablet", "mobile"];
/** A change only in a frame's height (images and fonts settling) waits longer than an edit. */
const HEIGHT_QUIET_MS = 3000;
const MAX_HEIGHT = 9000; // diag/rules.ts PICTURE_MAX must match

// ------------------------------------------------------------------ the pictures (a tiny store)

const stills = new Map<Breakpoint, Still>();
const listeners = new Set<() => void>();
let version = 0;
const emit = () => {
  version++;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const getStill = (bp: Breakpoint) => stills.get(bp) ?? null;
export function useStill(bp: Breakpoint): Still | null {
  return useSyncExternalStore(
    subscribe,
    () => (void version, stills.get(bp) ?? null),
  );
}
function setStill(bp: Breakpoint, still: Still) {
  stills.set(bp, still);
  emit();
}
function clearStills() {
  stills.clear();
  emit();
}

// ------------------------------------------------------------------ capturing one frame

const blobToData = (blob: Blob) =>
  new Promise<string | null>((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => resolve(null);
    r.readAsDataURL(blob);
  });

/** Pictures with see-through parts keep them (WebP); photos go to JPEG. */
const pictureType = (src: string, blobType = "") => (/jpe?g/i.test(blobType) || /\.jpe?g($|\?)/i.test(src) ? "image/jpeg" : "image/webp");

/**
 * An image redrawn no wider than `maxW`, as a data URL. Decoding, resizing and compressing happen
 * off the main thread (createImageBitmap, OffscreenCanvas.convertToBlob): done in one go on the
 * main thread, the homepage's big background froze the editor for ~0.4 s.
 */
async function smaller(source: Blob | HTMLImageElement, maxW: number, maxH: number, type: string): Promise<string | null> {
  try {
    const full = await createImageBitmap(source);
    const scale = Math.min(1, maxW / full.width, maxH / full.height);
    const w = Math.max(1, Math.round(full.width * scale));
    const h = Math.max(1, Math.round(full.height * scale));
    const canvas = new OffscreenCanvas(w, h);
    canvas.getContext("2d")!.drawImage(full, 0, 0, w, h);
    full.close();
    return await blobToData(await canvas.convertToBlob({ type, quality: 0.85 }));
  } catch {
    return null;
  }
}

const dataCache = new Map<string, Promise<string | null>>();
/** A file as a data URL; big pictures (a CSS background, an image the page didn't draw) are shrunk first. */
function toData(url: string): Promise<string | null> {
  let p = dataCache.get(url);
  if (!p) {
    p = (async () => {
      try {
        const res = await fetch(url, url.startsWith(location.origin) ? { credentials: "same-origin" } : {});
        if (!res.ok) return null;
        const blob = await res.blob();
        if (/^image\//.test(blob.type) && !/svg/.test(blob.type) && blob.size > 150_000) return (await smaller(blob, 1920, 1920, pictureType(url, blob.type))) ?? (await blobToData(blob));
        return await blobToData(blob);
      } catch {
        return null;
      }
    })();
    dataCache.set(url, p);
  }
  return p;
}

const shownCache = new Map<string, Promise<string | null>>();
/** A decoded <img> redrawn at twice the size it's shown (capped by its own size), off the main thread. */
function shownCopy(img: HTMLImageElement): Promise<string | null> {
  if (!img.complete || !img.naturalWidth) return Promise.resolve(null);
  const r = img.getBoundingClientRect();
  const maxW = Math.max(1, Math.round(2 * Math.max(r.width, 1)));
  const maxH = Math.max(1, Math.round(2 * Math.max(r.height, 1)));
  const key = `${img.currentSrc}|${maxW}x${maxH}`;
  let p = shownCache.get(key);
  if (!p) {
    p = smaller(img, maxW, maxH, pictureType(img.currentSrc));
    shownCache.set(key, p);
  }
  return p;
}

const URL_RE = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
const external = (u: string) => !u.startsWith("data:") && !u.startsWith("#");

/** CSS with every url(…) (images, fonts) swapped for its data, so the picture needs no network. */
async function inlineUrls(css: string, base: string): Promise<string> {
  const urls = [...new Set([...css.matchAll(URL_RE)].map((m) => m[2]!).filter(external).map((u) => new URL(u, base).href))];
  if (!urls.length) return css;
  const datas = await Promise.all(urls.map(toData));
  const map = new Map(urls.map((u, i) => [u, datas[i]]));
  return css.replace(URL_RE, (all, _q: string, u: string) => (external(u) ? (map.get(new URL(u, base).href) ? `url("${map.get(new URL(u, base).href)}")` : "none") : all));
}

/** Google Fonts sends one face per alphabet; the pages are Latin, so only those are embedded. */
const latinOnly = (css: string) =>
  css.replace(/\/\*[^*]*\*\/\s*/g, "").replace(/@font-face\s*{[^}]*}/g, (face) => (!/unicode-range/.test(face) || /U\+0000-00FF/i.test(face) ? face : ""));

const sheetCache = new Map<string, Promise<string>>();
const sheet = (href: string) => {
  let p = sheetCache.get(href);
  if (!p) {
    p = fetch(href)
      .then((r) => (r.ok ? r.text() : ""))
      .then((css) => inlineUrls(latinOnly(css), href))
      .catch(() => "");
    sheetCache.set(href, p);
  }
  return p;
};

/** What a video (its current frame, else `poster:<its poster>`) or a 3D model shows now, as a data URL. */
function mediaPicture(el: Element | undefined): string | null {
  try {
    if (el && el.tagName === "VIDEO") {
      const v = el as HTMLVideoElement;
      if (v.readyState >= 2 && v.videoWidth) {
        const c = document.createElement("canvas");
        const scale = Math.min(1, 1280 / v.videoWidth);
        c.width = Math.round(v.videoWidth * scale);
        c.height = Math.round(v.videoHeight * scale);
        c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
        return c.toDataURL("image/jpeg", 0.85);
      }
      return v.poster ? `poster:${v.poster}` : null;
    }
    const model = el as (Element & { toDataURL?: (type?: string) => string }) | undefined;
    if (model?.tagName === "MODEL-VIEWER" && typeof model.toDataURL === "function") return model.toDataURL("image/png");
  } catch {
    /* a cross-site video can't be read: it stays a box */
  }
  return null;
}

/**
 * The size a canvas, video or embed takes on the page, for the picture that stands in for it.
 * Its own size can differ (a canvas's drawing buffer, a data URL's pixels, a box's 100%), and the
 * page below it then moved up in the picture, leaving a strip of page colour at the bottom.
 */
function laidOut(el: Element | undefined): string {
  const box = el as HTMLElement | undefined;
  // offsetWidth/Height: the size it is laid out at, before any rotation or scale.
  const w = box?.offsetWidth, h = box?.offsetHeight;
  return w && h ? `width:${w}px!important;height:${h}px!important;min-height:0!important;max-height:none!important;aspect-ratio:auto!important` : "";
}

/**
 * A picture of a frame's page as it is now, at design size (one picture pixel per page pixel).
 * The page is copied (no scripts, media as plain boxes), its images, fonts and style sheets are
 * embedded, and the copy is drawn through an SVG image onto a canvas.
 */
export async function captureFrame(doc: Document, stopIf?: () => boolean): Promise<{ canvas: HTMLCanvasElement; w: number; h: number } | null> {
  // Each blocking step checks first: once someone is zooming or editing, the picture can wait.
  const checkpoint = () => {
    if (stopIf?.()) throw new CaptureStopped();
  };
  // Marks for the problem log and timing probes: where each picture starts and ends.
  performance.mark("aoost:still-start");
  const w = doc.documentElement.clientWidth;
  const h = Math.min(MAX_HEIGHT, doc.documentElement.scrollHeight);
  if (w < 50 || h < 50 || !doc.body?.childElementCount) return null;
  await doc.fonts?.ready;
  const clone = doc.documentElement.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("script, noscript").forEach((e) => e.remove());
  // Canvases keep what they show; embeds and media become plain boxes (an SVG picture can't load them).
  const canvases = [...doc.querySelectorAll("canvas")];
  [...clone.querySelectorAll("canvas")].forEach((c, i) => {
    try {
      const img = doc.createElement("img");
      img.src = canvases[i]!.toDataURL();
      img.className = c.className;
      img.setAttribute("data-from-canvas", "");
      img.setAttribute("style", `${c.getAttribute("style") ?? ""};${laidOut(canvases[i])}`);
      c.replaceWith(img);
    } catch {
      /* a canvas we can't read stays empty */
    }
  });
  // Videos and 3D keep what they show (else the picture swapped a dark box in on every zoom);
  // embeds, sound and anything we can't read become plain boxes (an SVG picture can't load them).
  const media = [...doc.querySelectorAll("iframe, model-viewer, audio, video")];
  const posters: Promise<unknown>[] = [];
  [...clone.querySelectorAll("iframe, model-viewer, audio, video")].forEach((el, i) => {
    const shown = mediaPicture(media[i]);
    if (shown) {
      const img = doc.createElement("img");
      if (shown.startsWith("poster:")) posters.push(toData(new URL(shown.slice(7), doc.baseURI).href).then((d) => (d ? img.setAttribute("src", d) : img.removeAttribute("src"))));
      else img.src = shown;
      img.className = el.className;
      img.setAttribute("data-from-canvas", "");
      img.setAttribute("style", `${el.getAttribute("style") ?? ""};object-fit:${media[i] instanceof HTMLVideoElement ? getComputedStyle(media[i]!).objectFit || "cover" : "contain"};${laidOut(media[i])}`);
      el.replaceWith(img);
      return;
    }
    const box = doc.createElement("div");
    box.className = el.className;
    box.setAttribute("style", `width:100%;height:100%;min-height:60px;background:#1C1C1F;border-radius:inherit;${laidOut(media[i])}`);
    el.replaceWith(box);
  });
  await Promise.all(posters);
  const base = doc.baseURI;
  const links = [...clone.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')];
  const texts = await Promise.all(links.map((l) => sheet(new URL(l.getAttribute("href") ?? "", base).href)));
  links.forEach((l, i) => {
    const s = doc.createElement("style");
    s.textContent = texts[i]!;
    l.replaceWith(s);
  });
  clone.querySelectorAll("link").forEach((l) => l.remove());
  await Promise.all([...clone.querySelectorAll("style")].map(async (s) => void (s.textContent = await inlineUrls(s.textContent ?? "", base))));
  await Promise.all([...clone.querySelectorAll('[style*="url("]')].map(async (e) => e.setAttribute("style", await inlineUrls(e.getAttribute("style") ?? "", base))));
  const imgs = [...doc.querySelectorAll("img")];
  await Promise.all(
    // Pictures made from canvases above aren't in the page's own list, so they're left out of the pairing.
    [...clone.querySelectorAll("img:not([data-from-canvas])")].map(async (img, i) => {
      const live = imgs[i];
      const src = live?.currentSrc || img.getAttribute("src");
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
      img.removeAttribute("loading");
      if (!src || src.startsWith("data:")) return;
      // The frame already has this picture decoded: copy it at the size it's shown (not the original file).
      const data = (live && (await shownCopy(live))) || (await toData(new URL(src, base).href));
      if (data) img.setAttribute("src", data);
      else img.removeAttribute("src");
    }),
  );
  checkpoint();
  const fit = doc.createElement("style");
  fit.textContent = `html{width:${w}px!important;height:${h}px!important;overflow:hidden!important}`;
  clone.querySelector("head")?.append(fit);
  const xhtml = new XMLSerializer().serializeToString(clone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%">${xhtml}</foreignObject></svg>`;
  checkpoint();
  const image = new Image();
  // A data URL (not a blob): Chrome won't let a canvas export a foreignObject picture loaded any other way.
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  checkpoint();
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = getComputedStyle(doc.body).backgroundColor || "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(image, 0, 0);
  performance.mark("aoost:still-end");
  // Kept as the canvas it was drawn on: encoding it to a file took over a second on the main thread.
  return { canvas, w, h };
}

// ------------------------------------------------------------------ when to take them

const frameDoc = (bp: Breakpoint): Document | null => {
  const f = document.querySelector<HTMLIFrameElement>(`.bd-frame[data-bp="${bp}"] iframe`);
  try {
    return f?.contentDocument ?? null;
  } catch {
    return null;
  }
};

const dirty = new Set<Breakpoint>();
let timer: ReturnType<typeof setTimeout> | undefined;
let due = 0;
let running = false;
let started = false;
/** Bumped on every change to the page or site: a picture taken at the same version and size is still right. */
let contentVersion = 0;

/** Ask for fresh pictures (all frames, or one), after things have been quiet for a moment. */
export function refreshStills(bp?: Breakpoint, quietMs = QUIET_MS) {
  (bp ? [bp] : BPS).forEach((b) => dirty.add(b));
  schedule(quietMs);
}

/** Runs the queue after `ms`, unless a run is already due sooner. */
function schedule(ms: number) {
  const at = performance.now() + ms;
  if (timer !== undefined && due <= at) return;
  clearTimeout(timer);
  due = at;
  timer = setTimeout(() => {
    timer = undefined;
    void run();
  }, ms);
}

const idle = () =>
  new Promise<void>((resolve) => {
    const w = window as Window & { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(() => resolve(), { timeout: 1500 });
    else setTimeout(resolve, 50);
  });

/** Stops a capture as soon as the board is in use again. */
const inUse = () => waitForQuiet(getBoard()) > 0;

async function run() {
  if (running) return;
  running = true;
  try {
    while (dirty.size) {
      // Only in a real quiet moment: no input for a while and the board still (capture-gate.ts).
      const wait = waitForQuiet(getBoard());
      if (wait) return schedule(wait);
      const b = getBoard();
      const bp = BPS.find((x) => dirty.has(x))!;
      dirty.delete(bp);
      if (b.hidden[bp] || !b.ready[bp]) continue;
      const doc = frameDoc(bp);
      if (!doc) continue;
      watchInput(doc.defaultView);
      await idle();
      const pageId = getState().pageId;
      const sig = `${pageId}|${contentVersion}|${doc.documentElement.clientWidth}x${Math.min(MAX_HEIGHT, doc.documentElement.scrollHeight)}`;
      // Nothing about this page has changed since its picture was taken.
      if (stills.get(bp)?.sig === sig) continue;
      let shot: Awaited<ReturnType<typeof captureFrame>> = null;
      try {
        shot = await captureFrame(doc, inUse);
      } catch (e) {
        // Someone started working: this frame waits for the next quiet moment.
        if (e instanceof CaptureStopped) {
          dirty.add(bp);
          return schedule(waitForQuiet(getBoard()) || QUIET_MS);
        }
      }
      // The page changed while we drew it: that picture is already out of date.
      if (!shot || getState().pageId !== pageId) continue;
      setStill(bp, { canvas: shot.canvas, pageId, sig, w: shot.w, h: shot.h, at: Date.now() });
      // Also the page's loading picture for next time.
      void saveSnapshot(pageId, bp, shot.canvas);
      // One picture at a time, with a breath between them so a touch on the board is noticed first.
      if (dirty.size) return schedule(250);
    }
  } finally {
    running = false;
  }
}

/** Keep the pictures fresh: after edits, when frames finish drawing or change height, on page change. */
export function startStills(): () => void {
  if (started) return () => undefined;
  started = true;
  watchInput(window);
  for (const bp of BPS) watchInput(frameDoc(bp)?.defaultView);
  let page = currentPage(getState());
  let site = getState().site;
  let pageId = getState().pageId;
  const offEditor = subscribeEditor(() => {
    const s = getState();
    if (s.pageId !== pageId) {
      pageId = s.pageId;
      clearStills();
      refreshStills();
    }
    const p = currentPage(s);
    if (p !== page || s.site !== site) {
      page = p;
      site = s.site;
      contentVersion++;
      refreshStills();
    }
  });
  let ready = getBoard().ready;
  let heights = getBoard().heights;
  let hidden = getBoard().hidden;
  const offBoard = subscribeBoard(() => {
    const b = getBoard();
    if (b.ready !== ready || b.heights !== heights || b.hidden !== hidden) {
      for (const bp of BPS) {
        if (b.ready[bp] !== ready[bp] || b.hidden[bp] !== hidden[bp]) refreshStills(bp);
        // Height alone: only past a few pixels, and after a longer quiet (pictures and fonts settling).
        else if (heightChanged(b.heights[bp], heights[bp])) refreshStills(bp, HEIGHT_QUIET_MS);
      }
      ready = b.ready;
      heights = b.heights;
      hidden = b.hidden;
    }
  });
  refreshStills();
  return () => {
    offEditor();
    offBoard();
    started = false;
  };
}

// ------------------------------------------------------------------ pictures for other frames

let queue: Promise<unknown> = Promise.resolve();
const settled = () =>
  new Promise<void>((resolve) => {
    const check = () => {
      const wait = waitForQuiet(getBoard());
      if (wait) setTimeout(check, wait);
      else resolve();
    };
    check();
  });

/**
 * A picture of any frame's page (the variants beside the page use this), taken one at a time,
 * never while the board moves, and when the browser has a quiet moment.
 */
export function captureWhenQuiet(doc: Document): Promise<{ canvas: HTMLCanvasElement; w: number; h: number } | null> {
  const next = queue.then(async () => {
    // Tried again in the next quiet moment if someone starts working while it's drawn.
    for (let tries = 0; tries < 5; tries++) {
      await settled();
      await idle();
      try {
        return await captureFrame(doc, inUse);
      } catch (e) {
        if (!(e instanceof CaptureStopped)) return null;
      }
    }
    return null;
  });
  queue = next.catch(() => null);
  return next;
}
