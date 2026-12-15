import { followMarks, marksCss } from "./marks";
import { markMotion } from "./motion-marks";
/**
 * Editor frames are as tall as the page they show, so a viewport unit would
 * keep growing with them (100vh = the frame = the page + 100vh…). Inside the
 * editor, viewport units are pinned to a typical screen for the breakpoint.
 * Only the editor's copy of the CSS is rewritten; the site is untouched.
 */
export const SCREEN_HEIGHT = { desktop: 900, mobile: 844, tablet: 1194, widescreen: 1080 } as const;

const UNIT = /(-?\d*\.?\d+)(s|l|d)?vh\b/g;

export function pinViewportUnits(css: string, screenHeight: number): string {
  return css.replace(UNIT, (_m, n: string) => `${Math.round(Number(n) * screenHeight) / 100}px`);
}

/**
 * A blank standards-mode document for a frame to render into, as the published pages are. An
 * iframe with no src is in quirks mode: its body fills the frame (so a frame never got shorter,
 * a strip of page colour under the footer) and a few layout rules differ from the site.
 */
export const STANDARDS_DOC = "<!doctype html><html><head></head><body></body></html>";

/** The frame holds the standards-mode document (not the blank one an iframe starts with). */
export const isStandardsDoc = (d: Document | null | undefined): d is Document => d?.readyState === "complete" && d.compatMode === "CSS1Compat";

/**
 * How tall a frame should be: the page's own height, and at least one screen, like a browser
 * window. Not documentElement.scrollHeight: that is never less than the frame itself, so a frame
 * could grow but never shrink back (after a taller page, a block that got shorter, or the start
 * height), and the extra showed as a strip of page colour under the footer.
 */
export function pageHeight(doc: Document, bp: keyof typeof SCREEN_HEIGHT): number {
  return Math.max(SCREEN_HEIGHT[bp], doc.body?.scrollHeight ?? 0);
}

/** Editor-only rules for a frame: no inner scrolling, the page's own height decides the frame's. */
export const frameBaseCss = `html,body,#frame-root{height:auto!important;min-height:0!important}html{overflow:hidden!important}body{overflow:visible!important}`;

/**
 * The site's own motion (tickers, spinning records, the hero's pan and dot board…) is paused in
 * every frame on the board: frames full of motion shimmered and dropped pieces while zooming, and
 * with several people on the canvas it flickered. A grey line in the margin marks each section
 * that moves (motion-marks.ts); Play above a frame shows it moving. Preview and the live site move.
 * The frame also follows the zoom bar's Show menu (marks.ts).
 */
/**
 * Paused where each animation ends, not where it starts: a fade-in held at its first frame (the
 * playlists record, `pl-in`) stayed invisible on the board. A delay far in the past lands a one-off
 * animation on its last frame (its fill keeps it there) and a looping one on a fixed moment.
 */
export const STILL_MOTION_CSS =
  "*,*::before,*::after{animation-play-state:paused!important;animation-delay:-600s!important;transition:none!important}.ed-flash,[data-ed-flash]{animation-play-state:running!important;animation-delay:0s!important}";

export function stillMotion(doc: Document): () => void {
  const style = doc.createElement("style");
  style.id = "ed-still-motion";
  // Only the editor's own flash (a block Claude just changed) keeps playing.
  style.textContent =
    STILL_MOTION_CSS + marksCss;
  doc.head.appendChild(style);
  const unmark = markMotion(doc);
  const unfollow = followMarks(doc);
  return () => {
    unmark();
    unfollow();
    style.remove();
  };
}
