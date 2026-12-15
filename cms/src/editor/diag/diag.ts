import type { Breakpoint } from "../../schema";
import { captureFrame, getStill } from "../board/stills";
import { frameProblems, type FrameDiag } from "./rules";

/**
 * aoostDiag: how the frames on the board are drawn, measured, for Claude and for bug reports
 * (EDITOR-DIAGNOSTICS.md). In the console or a Playwright script on /admin:
 *   aoostDiag.frames()    every frame: layout mode, frame vs page height, picture, sections
 *   aoostDiag.problems()  the same as plain sentences, empty when all is well
 *   aoostDiag.picture(bp) a PNG data URL of one frame as the board draws it
 */

const near = (a: number, b: number, d = 12) => Math.abs(a - b) <= d;

/** The last row of a picture that isn't plain page colour (read down its middle and at a quarter in). */
function contentEnd(canvas: HTMLCanvasElement, bg: [number, number, number]): number {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !canvas.width || !canvas.height) return -1;
  const cols = [Math.floor(canvas.width / 2), Math.floor(canvas.width / 4)];
  let end = -1;
  for (const x of cols) {
    const data = ctx.getImageData(x, 0, 1, canvas.height).data;
    for (let y = canvas.height - 1; y > end; y--) {
      const i = y * 4;
      if (!(near(data[i]!, bg[0]) && near(data[i + 1]!, bg[1]) && near(data[i + 2]!, bg[2]))) {
        end = y;
        break;
      }
    }
  }
  return end;
}

const rgb = (css: string): [number, number, number] => {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(css);
  return m ? [+m[1]!, +m[2]!, +m[3]!] : [255, 255, 255];
};

const describeEl = (e: Element) => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ""}${typeof e.className === "string" && e.className ? `.${e.className.trim().split(/\s+/).slice(0, 2).join(".")}` : ""}`;

function measure(frame: HTMLElement): FrameDiag | null {
  const iframe = frame.querySelector<HTMLIFrameElement>("iframe");
  let doc: Document | null = null;
  try {
    doc = iframe?.contentDocument ?? null;
  } catch {
    doc = null;
  }
  const main = doc?.getElementById("main");
  if (!iframe || !doc || !main) return null;
  const bp = frame.dataset.bp as Breakpoint;
  const win = doc.defaultView!;
  const pageHeight = Math.round(main.getBoundingClientRect().bottom + win.scrollY);
  const sections = [...doc.querySelectorAll<HTMLElement>("section.s[data-section-id], main section.s")]
    .filter((s, i, all) => all.indexOf(s) === i && !s.parentElement?.closest("section.s"))
    .map((s) => {
      const r = s.getBoundingClientRect();
      return { id: s.dataset.sectionId ?? s.id, top: Math.round(r.top + win.scrollY), height: Math.round(r.height), shown: win.getComputedStyle(s).display !== "none" };
    });
  const hangs = [...doc.body.querySelectorAll("*")]
    .filter((e) => !e.closest("main") || e === main ? false : true)
    .concat([...main.querySelectorAll("*")])
    .map((e) => ({ e, r: e.getBoundingClientRect() }))
    .filter(({ e, r }) => r.height > 0 && r.bottom + win.scrollY > pageHeight + 2 && win.getComputedStyle(e).position !== "fixed")
    .slice(0, 5)
    .map(({ e, r }) => ({ what: describeEl(e), by: Math.round(r.bottom + win.scrollY - pageHeight) }));
  const canvas = frame.querySelector<HTMLCanvasElement>("canvas.bd-still-canvas");
  const still = frame.classList.contains("is-still");
  const pictureCanvas = canvas ?? (frame.classList.contains("vr-frame") ? null : getStill(bp)?.canvas ?? null);
  return {
    bp,
    kind: frame.classList.contains("vr-frame") ? "variant" : frame.classList.contains("bd-frame-active") ? "edit" : "size",
    active: frame.classList.contains("bd-frame-active"),
    still,
    mode: doc.compatMode,
    width: doc.documentElement.clientWidth,
    frameHeight: iframe.offsetHeight,
    pageHeight,
    picture: pictureCanvas ? { height: pictureCanvas.height, contentEnd: contentEnd(pictureCanvas, rgb(win.getComputedStyle(doc.body).backgroundColor)) } : null,
    sections,
    hangs,
  };
}

export function frames(): FrameDiag[] {
  return [...document.querySelectorAll<HTMLElement>(".bd-frame")].map(measure).filter((f): f is FrameDiag => !!f);
}

export const problems = () => frameProblems(frames());

/** One frame as the board draws it (its still picture, or a fresh one), as a PNG data URL. */
export async function picture(bp: Breakpoint, kind: FrameDiag["kind"] = "edit"): Promise<string | null> {
  const frame = [...document.querySelectorAll<HTMLElement>(`.bd-frame[data-bp="${bp}"]`)].find((f) => (kind === "variant") === f.classList.contains("vr-frame"));
  const doc = frame?.querySelector("iframe")?.contentDocument;
  if (!doc) return null;
  const shot = await captureFrame(doc);
  return shot?.canvas.toDataURL("image/png") ?? null;
}

export type AoostDiag = { frames: typeof frames; problems: typeof problems; picture: typeof picture };

/** Make aoostDiag available in the editor window (and so to scripts driving it). */
export function exposeDiag() {
  (window as unknown as { aoostDiag: AoostDiag }).aoostDiag = { frames, problems, picture };
}
