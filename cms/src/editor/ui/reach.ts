/*
 * Reach (EDITOR-UI-RESEARCH.md, round two): the next likely action is the shortest move from where
 * the hand already is.
 *
 * 1. Press, drag, release. Pressing a menu button ([aria-haspopup="menu"]) opens its menu at once;
 *    sliding onto a row and letting go picks it, as on macOS and in Figma. A plain click still opens
 *    the menu and leaves it open. The same works with the right button held after a right-click.
 *    Rows marked .is-danger or [data-danger] (Delete, Publish now) never fire from a release: they
 *    need a deliberate click.
 * 2. Screen edges. The pointer stops at the window edge, so a press in the strip between a floating
 *    bar and the edge counts as a press on the bar's button right next to it (Fitts's law).
 *
 * Mouse only: touch and pen keep plain taps.
 */

const ROW = '[role="menuitem"],[role="menuitemradio"],[role="menuitemcheckbox"]';
const BARS = ".ed-island, .ed-rail, .bd-zoombar, .ed-variant-band";
/** The strip at the window's edge that reaches in to the bars (they float 10 px in). */
export const EDGE = 12;
/** How far in from the edge to look for a bar's button. */
const REACH = 24;
const MOVED = 4;

/** Did the pointer travel far enough, or stay down long enough, for the release to be a pick? */
export function isDragPick(down: { x: number; y: number; t: number }, up: { x: number; y: number; t: number }): boolean {
  return Math.hypot(up.x - down.x, up.y - down.y) > MOVED || up.t - down.t > 300;
}

/** Where to look for a button when a press lands in the strip along an edge, or null when it doesn't. */
export function inwardPoint(x: number, y: number, w: number, h: number): { x: number; y: number } | null {
  if (y <= EDGE) return { x, y: REACH };
  if (x <= EDGE) return { x: REACH, y };
  if (y >= h - EDGE) return { x, y: h - REACH };
  if (x >= w - EDGE) return { x: w - REACH, y };
  return null;
}

const pickable = (el: Element | null): HTMLElement | null => {
  const row = el?.closest?.(ROW) as HTMLElement | null;
  if (!row || row.matches(":disabled, [aria-disabled='true'], .is-danger, [data-danger]") || row.getAttribute("aria-haspopup")) return null;
  return row;
};

export function startReach(doc: Document): () => void {
  const win = doc.defaultView!;
  let press: { x: number; y: number; t: number; button: number; trigger: Element | null } | null = null;
  let swallowClickOn: Element | null = null;
  let edgeButton: HTMLElement | null = null;

  const down = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const target = e.target as Element | null;

    // 2. A press in the edge strip, on nothing of its own, goes to the bar's button beside it.
    if (e.button === 0 && !target?.closest?.(`${BARS}, button, a, input, textarea, select, iframe, [role="menu"], [role="dialog"], [contenteditable="true"]`)) {
      const p = inwardPoint(e.clientX, e.clientY, win.innerWidth, win.innerHeight);
      const hit = p ? (doc.elementFromPoint(p.x, p.y)?.closest("button") as HTMLElement | null) : null;
      if (hit && hit.closest(BARS) && !hit.matches(":disabled")) {
        e.preventDefault();
        e.stopPropagation();
        edgeButton = hit;
        hit.classList.add("is-edge-press");
        return;
      }
    }

    // 1. Press on a closed menu button: open now, and remember the press for the release.
    const trigger = target?.closest?.('[aria-haspopup="menu"]') ?? null;
    if (e.button === 0 && trigger && trigger.getAttribute("aria-expanded") !== "true" && !trigger.matches(":disabled")) {
      press = { x: e.clientX, y: e.clientY, t: performance.now(), button: 0, trigger };
      swallowClickOn = trigger;
      (trigger as HTMLElement).click();
      return;
    }
    // A right-press opens the right-click menu (on a Mac, on the press): its release can pick too.
    if (e.button === 2) press = { x: e.clientX, y: e.clientY, t: performance.now(), button: 2, trigger: null };
  };

  const up = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (edgeButton) {
      const b = edgeButton;
      edgeButton = null;
      b.classList.remove("is-edge-press");
      e.preventDefault();
      e.stopPropagation();
      b.click();
      return;
    }
    const p = press;
    press = null;
    // The click that follows a press-open lands on the button: let it go by once, so it doesn't close the menu.
    if (swallowClickOn) win.setTimeout(() => (swallowClickOn = null), 0);
    if (!p || e.button !== p.button) return;
    if (!isDragPick(p, { x: e.clientX, y: e.clientY, t: performance.now() })) return;
    const row = pickable(doc.elementFromPoint(e.clientX, e.clientY));
    if (!row || (p.trigger && p.trigger.contains(row))) return;
    e.preventDefault();
    row.click();
  };

  const click = (e: MouseEvent) => {
    if (swallowClickOn && (e.target as Element | null)?.closest?.('[aria-haspopup="menu"]') === swallowClickOn && e.detail > 0) {
      e.stopPropagation();
      e.preventDefault();
      swallowClickOn = null;
    }
  };

  doc.addEventListener("pointerdown", down, true);
  doc.addEventListener("pointerup", up, true);
  doc.addEventListener("click", click, true);
  return () => {
    doc.removeEventListener("pointerdown", down, true);
    doc.removeEventListener("pointerup", up, true);
    doc.removeEventListener("click", click, true);
  };
}
