import { panelStyle } from "../display";
import { useSyncExternalStore } from "react";
import type { Breakpoint } from "../../schema";
import { activateBreakpoint } from "./bridge";
import { getRailState } from "../workspace/rail-store";
import { clampZoom, fitAll, panClear, fitWidth, panelRoom, layoutFrames, loadPageBoard, reveal, savePageBoard, slotRect, stepZoom, zoomAt, type FrameRect, type Rect, type View } from "./viewport";

const DOT_GRID_KEY = "aoost.board.dotGrid";
const loadDotGridPref = (): boolean => {
  try {
    return localStorage.getItem(DOT_GRID_KEY) === "true";
  } catch {
    return false;
  }
};

/**
 * View state of the breakpoint board: pan and zoom, each frame's measured
 * height, custom positions, hidden frames, dot grid, and the board's on-screen size.
 */
export type BoardState = {
  view: View;
  heights: Record<Breakpoint, number>;
  size: { w: number; h: number };
  /** Highlight the selection in every frame. */
  linked: boolean;
  /** Space is held: drags pan instead of editing. */
  spaceDown: boolean;
  pageId: string | null;
  /** True while dragging or panning (islands drop to 70% opacity). */
  interacting: boolean;
  /** Hidden frames per breakpoint. At least one must stay visible. */
  hidden: Record<Breakpoint, boolean>;
  /** Custom positions per breakpoint in world space. */
  positions: Partial<Record<Breakpoint, { x: number; y: number }>>;
  /** Dot grid toggle. False by default. */
  dotGrid: boolean;
  /** Each frame has drawn the page that is open (until then its last snapshot shows). */
  ready: Record<Breakpoint, boolean>;
  /** True while the wheel or trackpad is panning or zooming (and briefly after): the glass drops its blur. */
  moving: boolean;
};

/** Tablet and widescreen start hidden; Alex shows them when a page needs them. */
export const DEFAULT_HIDDEN: Record<Breakpoint, boolean> = { mobile: false, tablet: true, desktop: false, widescreen: true };
const NOT_READY: Record<Breakpoint, boolean> = { mobile: false, tablet: false, desktop: false, widescreen: false };

let state: BoardState = {
  view: { x: 0, y: 0, zoom: 0.35 },
  heights: { desktop: 900, mobile: 1600, tablet: 1200, widescreen: 900 },
  size: { w: 0, h: 0 },
  linked: true,
  spaceDown: false,
  pageId: null,
  interacting: false,
  hidden: DEFAULT_HIDDEN,
  positions: {},
  dotGrid: loadDotGridPref(),
  ready: NOT_READY,
  moving: false,
};
const listeners = new Set<() => void>();
const set = (patch: Partial<BoardState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const getBoard = () => state;
/** Listen to every board change (outside React). */
export const subscribeBoard = subscribe;
export function useBoard<T>(selector: (s: BoardState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

export const frameRects = (s: BoardState = state): FrameRect[] => {
  const defaults = layoutFrames(s.heights, s.hidden);
  return defaults.map((f) => {
    const custom = s.positions[f.bp];
    if (custom) return { ...f, x: custom.x, y: custom.y };
    return f;
  });
};

export const visibleFrameRects = (s: BoardState = state): FrameRect[] => {
  const visible = frameRects(s).filter((f) => !s.hidden[f.bp]);
  return visible.length > 0 ? visible : frameRects(s);
};

const allRects = (s: BoardState = state): Rect[] => {
  const frames = visibleFrameRects(s);
  return [...frames, slotRect(frames)];
};

let saveTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleSave() {
  clearTimeout(saveTimer);
  const pageId = state.pageId;
  if (!pageId) return;
  saveTimer = setTimeout(() => {
    savePageBoard(pageId, {
      view: state.view,
      hidden: state.hidden,
      positions: state.positions,
    });
  }, 250);
}

export function setView(view: View) {
  set({ view });
  scheduleSave();
}

export function setSize(w: number, h: number) {
  if (w === state.size.w && h === state.size.h) return;
  const first = !state.size.w;
  set({ size: { w, h } });
  if (first && pendingFit) fitFrame(pendingFit);
  else if (first && state.pageId && !loadPageBoard(state.pageId)) autoFit();
  else if (first && state.pageId) checkRestored = true;
}

/** A remembered view is checked once the page has drawn: if it shows none of the page, Fit instead. */
let checkRestored = false;
function viewShowsPage(): boolean {
  const { zoom, x, y } = state.view;
  const { w, h } = state.size;
  return allRects().some((r) => {
    const left = r.x * zoom + x;
    const top = r.y * zoom + y;
    const right = left + r.w * zoom;
    const bottom = top + r.h * zoom;
    return Math.min(right, w) - Math.max(left, 0) > 80 && Math.min(bottom, h) - Math.max(top, 0) > 80;
  });
}

/** A frame to fit once the board knows its size (the phone opens on the Mobile frame). */
let pendingFit: Breakpoint | null = null;

/** Fit one frame's width to the screen, top aligned. Shows it if it was hidden. */
export function fitFrame(bp: Breakpoint) {
  if (!state.size.w) {
    pendingFit = bp;
    return;
  }
  pendingFit = null;
  if (state.hidden[bp]) set({ hidden: { ...state.hidden, [bp]: false } });
  const rect = frameRects().find((f) => f.bp === bp);
  if (rect) setView(fitWidth(rect, state.size.w));
}

/** Open a page: its remembered view, hidden frames, and positions, or "Fit all" the first time. */
export function openPage(pageId: string) {
  if (pageId === state.pageId) return;
  const saved = loadPageBoard(pageId);
  set({
    pageId,
    ready: NOT_READY,
    ...(saved
      ? {
          view: saved.view,
          // Boards saved before tablet and widescreen existed keep them hidden.
          hidden: { ...DEFAULT_HIDDEN, ...(saved.hidden ?? {}) },
          positions: saved.positions ?? {},
        }
      : {
          hidden: DEFAULT_HIDDEN,
          positions: {},
        }),
  });
  if (pendingFit) fitFrame(pendingFit);
  else if (!saved && state.size.w) autoFit();
  else if (saved) checkRestored = true;
}

/** A frame has drawn the open page. */
export function setReady(bp: Breakpoint) {
  if (!state.ready[bp]) set({ ready: { ...state.ready, [bp]: true } });
  if (checkRestored && state.size.w) {
    checkRestored = false;
    if (!viewShowsPage()) autoFit();
  }
}

export function setHeight(bp: Breakpoint, h: number) {
  const height = Math.round(h);
  if (Math.abs(state.heights[bp] - height) < 1) return;
  set({ heights: { ...state.heights, [bp]: height } });
}

/** Other things on the board that Fit should include (reference images). */
/** Other things on the board that Fit should take in (reference boards, the variants beside the page), by name. */
const extraFits = new Map<string, () => Rect[]>();
export const setExtraFitRects = (fn: () => Rect[], key = "refs") => {
  extraFits.set(key, fn);
};
const extraFitRects = () => [...extraFits.values()].flatMap((fn) => fn());
/** Room for the floating panels, from what is open rather than what has drawn yet (so the first fit is right). */
function coveredEdges(): { left: number; right: number } {
  // Docked panels sit beside the board, so they cover none of it.
  if (panelStyle() === "docked" && state.size.w >= 700) return { left: 0, right: 0 };
  const rail = getRailState();
  // A rail dragged out onto the canvas (or to the right edge) doesn't cover the left edge.
  const side = !rail.pos ? "left" : rail.pos.x <= 12 ? "left" : typeof innerWidth === "number" && rail.pos.x >= innerWidth - 60 ? "right" : "none";
  return panelRoom(state.size.w, rail.active !== null && side === "left", rail.active !== null && side === "right");
}
/** Notes in the top dock (the demo strip, draft sync, Claude at work): Fit leaves room for them above the frame labels. */
/** The version header line above the frames (page and variants) needs this much more room at the top. */
const HEAD_ROOM = 44;
function topDockRoom(): number {
  if (typeof document === "undefined") return 0;
  const heads = document.querySelector(".vr-head-line") ? HEAD_ROOM : 0;
  const dock = document.getElementById("ed-dock-top");
  if (!dock || !dock.childElementCount) return heads;
  return Math.max(heads, Math.round(dock.getBoundingClientRect().bottom + 34 + heads - 92));
}
export const fit = () => {
  if (!state.size.w) return;
  const { left, right } = coveredEdges();
  const v = fitAll([...allRects(), ...extraFitRects()], state.size.w - left - right, state.size.h, topDockRoom());
  setView({ ...v, x: v.x + left });
};
/** Zoom so a world rect (the selection) fills the view, clear of open panels and the top dock. */
export function fitRect(rect: Rect) {
  if (!state.size.w || rect.w <= 0) return;
  const { left, right } = coveredEdges();
  const v = fitAll([rect], state.size.w - left - right, state.size.h, topDockRoom());
  setView({ ...v, x: v.x + left });
}

/**
 * The view an automatic Fit chose (opening a page). Notes in the top dock and the version header
 * line can arrive a moment later (they load after the board); while the view is still that one,
 * Fit again so they don't cover the frames.
 */
let autoView: View | null = null;
function autoFit() {
  fit();
  autoView = state.view;
}
/** Someone has started working (a press, a key, a scroll): the view is theirs now, no more automatic Fit. */
export function stopAutoFit() {
  autoView = null;
}
export function refitIfUntouched() {
  const v = autoView;
  if (!v || !state.size.w) return;
  if (v.x !== state.view.x || v.y !== state.view.y || v.zoom !== state.view.zoom) {
    autoView = null;
    return;
  }
  autoFit();
}
export const zoomTo = (zoom: number, px = state.size.w / 2, py = state.size.h / 2) => setView(zoomAt(state.view, clampZoom(zoom), px, py));
export const zoomStep = (dir: 1 | -1) => zoomTo(stepZoom(state.view.zoom, dir));
export const panBy = (dx: number, dy: number) => setView({ ...state.view, x: state.view.x + dx, y: state.view.y + dy });
export const setLinked = (linked: boolean) => set({ linked });
export const setSpaceDown = (spaceDown: boolean) => spaceDown !== state.spaceDown && set({ spaceDown });
let movingTimer: ReturnType<typeof setTimeout> | undefined;
/** The board is moving under the pointer (wheel, trackpad): mark it until it has been still for a moment. */
export const markMoving = () => {
  if (!state.moving) set({ moving: true });
  clearTimeout(movingTimer);
  movingTimer = setTimeout(() => set({ moving: false }), 220);
};
export const setInteracting = (interacting: boolean) => {
  if (state.interacting === interacting) return;
  set({ interacting });
};

export const setFramePosition = (bp: Breakpoint, pos: { x: number; y: number }) => {
  set({ positions: { ...state.positions, [bp]: pos } });
  scheduleSave();
};

export const resetFramePositions = () => {
  set({ positions: {} });
  scheduleSave();
};

export const setFrameHidden = (bp: Breakpoint, hide: boolean) => {
  const nextHidden = { ...state.hidden, [bp]: hide };
  if (Object.values(nextHidden).every(Boolean)) return; // At least one must stay visible
  set({ hidden: nextHidden });
  scheduleSave();
};

export const toggleFrameHidden = (bp: Breakpoint) => {
  const willHide = !state.hidden[bp];
  if (willHide) {
    // The nearest shown frame takes over; at least one frame must always stay visible.
    const other = (["desktop", "mobile", "tablet", "widescreen"] as Breakpoint[]).find((b) => b !== bp && !state.hidden[b]);
    if (!other) return;
    setFrameHidden(bp, true);
    activateBreakpoint(other);
  } else {
    setFrameHidden(bp, false);
    activateBreakpoint(bp);
  }
};

export const setDotGrid = (dotGrid: boolean) => {
  set({ dotGrid });
  try {
    localStorage.setItem(DOT_GRID_KEY, String(dotGrid));
  } catch {}
};

export const toggleDotGrid = () => setDotGrid(!state.dotGrid);

/** Slide the board sideways so a world rect (the selection) isn't under a floating panel. */
export function keepClear(rect: Rect) {
  const { left, right } = coveredEdges();
  if (!left && !right) return;
  const next = panClear(state.view, rect, state.size.w, left, right);
  if (next !== state.view) setView(next);
}

/** Bring a world rect (a block in a frame) into view. */
export function revealRect(rect: Rect) {
  const next = reveal(state.view, rect, state.size.w, state.size.h);
  if (next !== state.view) setView(next);
}

/** World position of a frame's top-left corner. */
export const frameOrigin = (bp: Breakpoint) => frameRects().find((f) => f.bp === bp)!;
