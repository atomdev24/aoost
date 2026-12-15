import { BREAKPOINT_LABEL, type Breakpoint } from "../../schema";
import { SCREEN_HEIGHT } from "../board/frame-css";

/** Pictures stop at this height (stills.ts MAX_HEIGHT); kept here so the rules stay free of the DOM code. */
export const PICTURE_MAX = 9000;

/** One frame on the board, measured (diag.ts). Pure data, so the rules below are easy to test. */
export type FrameDiag = {
  bp: Breakpoint;
  /** The frame being edited, another size of the page, or a variant's frame. */
  kind: "edit" | "size" | "variant";
  active: boolean;
  /** Shown as a still picture right now (frames you aren't editing, and every frame while the board moves). */
  still: boolean;
  /** The document's layout mode: "CSS1Compat" is standards mode, as the site; "BackCompat" is quirks mode. */
  mode: string;
  width: number;
  /** How tall the frame is on the board. */
  frameHeight: number;
  /** Where the page itself ends (the bottom of <main>). */
  pageHeight: number;
  /** The still picture: its height, and the last row that isn't plain page colour. */
  picture: { height: number; contentEnd: number } | null;
  sections: { id: string; top: number; height: number; shown: boolean }[];
  /** Things that reach below the page, with how far. */
  hangs: { what: string; by: number }[];
};

const label = (f: FrameDiag) => `${BREAKPOINT_LABEL[f.bp]}${f.kind === "variant" ? " (variant)" : ""} frame`;

/** What looks wrong in the frames, as plain sentences; empty when all is well. Differences of 2 px or less are rounding. */
export function frameProblems(frames: FrameDiag[]): string[] {
  const out: string[] = [];
  for (const f of frames) {
    const name = label(f);
    if (f.mode !== "CSS1Compat") out.push(`${name} is laid out in quirks mode (the site uses standards mode), so it can differ from the site and never get shorter.`);
    const want = Math.max(SCREEN_HEIGHT[f.bp], f.pageHeight);
    if (f.frameHeight - want > 2) out.push(`${name} is ${f.frameHeight - want} px taller than its page: a strip of page colour under the footer.`);
    if (f.pageHeight - f.frameHeight > 2) out.push(`${name} is ${f.pageHeight - f.frameHeight} px shorter than its page: the bottom is cut off.`);
    if (f.picture) {
      const shown = Math.min(PICTURE_MAX, f.frameHeight);
      if (Math.abs(f.picture.height - shown) > 2) out.push(`${name}'s picture is ${f.picture.height} px tall but the frame is ${f.frameHeight} px.`);
      const short = Math.min(f.pageHeight, f.picture.height) - 1 - f.picture.contentEnd;
      if (short > 2) out.push(`${name}'s picture ends ${short} px above the bottom of the page: page colour shows there.`);
    }
    for (const h of f.hangs) if (h.by > 2) out.push(`${name}: ${h.what} hangs ${h.by} px below the page.`);
  }
  return out;
}
