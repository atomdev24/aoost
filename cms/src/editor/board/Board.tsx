import { useSimple } from "../workspace/mode";
import { PENCIL } from "../ui/EditingIcon";
import { EditPill } from "./EditPill";
import { InDock } from "../workspace/Dock";
import { Puck } from "@puckeditor/core";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BREAKPOINT_LABEL, DESIGN_WIDTH, type Breakpoint } from "../../schema";
import { ResizePiece } from "../canvas/ResizePiece";
import { EmptyPage } from "../insert/EmptyPage";
import { useSnapshot } from "./snapshots";
import { prefetchParts } from "../lazy";
import { currentPage, getState, useEditor } from "../store";
import { closeUnpinnedFlyout } from "../workspace/rail-store";
import { activateBreakpoint } from "./bridge";
import { LiveFrame } from "./LiveFrame";
import { FrameStill } from "./FrameStill";
import { startStills } from "./stills";
import { countOverrides } from "./overrides";
import { fitFrame, frameRects, getBoard, openPage, panBy, zoomTo, refitIfUntouched, stopAutoFit, resetFramePositions, setFrameHidden, setFramePosition, setHeight, setInteracting, setSize, toggleFrameHidden, useBoard, visibleFrameRects } from "./store";
import { FRAME_GAP, isVisible, shortLabels, slotRect } from "./viewport";
import { onBoardWheel } from "./wheel";
import { newVariant } from "../variants/actions";
import { openRowsMenu } from "../menu/context-store";
import { act, runRow, SEP, type Row } from "../menu/rows";
import { ZoomBar } from "./ZoomBar";
import { RefLayer, RefNotice } from "./RefLayer";
import { OverflowLayer } from "./OverflowLayer";
import { attachRefDrops } from "./refs-store";
import { attachGestures } from "../touch/gestures";
import { LONG_PRESS_MS } from "../touch/longpress";
import { AdjustImage, ArrangeBar, CommentLayer, DrawLayer, PresenceLayer, VersionRowFrames, VersionRowLabels } from "../parts";
import { useDraw } from "./draw-state";
import { PlayButton, PlayHost } from "../play/PlayButton";
import { stickTop, useChromeBottom } from "./chrome-room";

/** Room a frame name takes above its frame (label + gap), and the version-name row above that. */
const LABEL_ROOM = 38;
const HEAD_ROW = 44;
import "./board.css";

const NAME = BREAKPOINT_LABEL;
const EXTRA_FRAMES: Breakpoint[] = ["tablet", "widescreen"];
/** What each frame inherits from, under its label. */
const NOTE: Partial<Record<Breakpoint, string>> = { desktop: " · base for wide screens", tablet: " · from mobile", widescreen: " · from desktop" };
/** ?snapshot=hold keeps the loading view up (for screenshots of it). */
const hold = new URLSearchParams(location.search).get("snapshot") === "hold";

/**
 * While a frame hasn't drawn the open page yet, it shows that page's last
 * snapshot (a sharp copy, as it is), then crossfades to the live frame. With no snapshot the
 * frame stays plain. Snapshots come from the board's still pictures (stills.ts).
 */
function LoadingCover({ bp, pageId, slug, ready }: { bp: Breakpoint; pageId: string; slug: string; ready: boolean }) {
  const snap = useSnapshot(pageId, bp);
  const [gone, setGone] = useState(false);
  useEffect(() => setGone(false), [pageId]);
  useEffect(() => {
    if (!ready) return;
    // The first frame that has drawn its page: the board is usable (opening timings).
    if (!performance.getEntriesByName("aoost:board").length) {
      performance.mark("aoost:board");
      prefetchParts();
    }
    const t = setTimeout(() => setGone(true), 320);
    return () => clearTimeout(t);
  }, [ready, snap, pageId, slug]);
  // Until the frame has drawn, it takes the snapshot's height.
  useEffect(() => {
    if (!ready && snap) setHeight(bp, snap.height);
  }, [ready, snap, bp]);
  if (gone) return null;
  return (
    <div className={`bd-cover${ready ? " is-done" : ""}`} aria-hidden="true">
      {snap ? <img src={snap.url} alt="" draggable={false} /> : null}
    </div>
  );
}

/**
 * The breakpoint board: an infinite pan/zoom canvas showing the page once per
 * breakpoint, side by side. The active breakpoint's frame is Puck's editable
 * preview; the others are live renders of the same draft. One document, many
 * views: an edit anywhere shows everywhere.
 */
/** "25 changes for phones": plain words, not "overrides" (audit, Nov 2026). */
const FOR: Record<string, string> = { mobile: "phones", tablet: "tablets", widescreen: "wide screens", desktop: "desktop" };
const overrideWords = (n: number, bp: string) => `${n} ${n === 1 ? "change" : "changes"} for ${FOR[bp] ?? bp}`;

export function Board() {
  // Simple mode works on Desktop and Mobile only.
  const simple = useSimple();
  const host = useRef<HTMLDivElement>(null);
  const drawing = useDraw();
  // The arrange bar loads once two or more layers are picked.
  const multi = useEditor((s) => s.selection.length > 1);
  // The drawing tools load after the board settles, so pressing R and dragging straight away draws.
  useEffect(() => {
    const t = setTimeout(() => (void DrawLayer.prefetch(), void ArrangeBar.prefetch()), 2500);
    return () => clearTimeout(t);
  }, []);
  const pageId = useEditor((s) => s.pageId);
  const bp = useEditor((s) => s.bp);
  const page = useEditor(currentPage);
  const view = useBoard((s) => s.view);
  const size = useBoard((s) => s.size);
  const heights = useBoard((s) => s.heights);
  const spaceDown = useBoard((s) => s.spaceDown);
  const positions = useBoard((s) => s.positions);
  const hidden = useBoard((s) => s.hidden);
  const dotGrid = useBoard((s) => s.dotGrid);
  const allFrames = useMemo(() => frameRects({ ...getBoard(), heights, positions, hidden }), [heights, positions, hidden]);
  const frames = useMemo(() => visibleFrameRects({ ...getBoard(), heights, positions, hidden }), [heights, positions, hidden]);
  const slot = slotRect(frames);
  const active = allFrames.find((f) => f.bp === bp)!;
  // Tablet and Widescreen come back through the "Add a breakpoint" slot, so the chip lists only Desktop and Mobile.
  const hiddenBps = (Object.keys(hidden) as Breakpoint[]).filter((b) => hidden[b] && !EXTRA_FRAMES.includes(b));
  const overrides = useMemo(() => ({ mobile: countOverrides(page, "mobile"), tablet: countOverrides(page, "tablet"), widescreen: countOverrides(page, "widescreen"), desktop: 0 }) as Record<Breakpoint, number>, [page]);
  const addable = EXTRA_FRAMES.filter((b) => hidden[b]);
  const ready = useBoard((s) => s.ready);
  const loading = hold || frames.some((f) => !ready[f.bp] && (f.bp === bp || !size.w || isVisible(view, f, size.w, size.h)));
  useEffect(() => startStills(), []);

  useLayoutEffect(() => openPage(pageId), [pageId]);
  // Notes that join the top dock, or the version header line, after the first Fit: Fit again if
  // nobody has moved the board yet.
  useEffect(() => {
    const dock = document.getElementById("ed-dock-top");
    const mo = new MutationObserver(() => refitIfUntouched());
    if (dock) mo.observe(dock, { childList: true });
    // The dock itself is made by its first note, and the header line is a part that loads later.
    const timers = [800, 2500].map((ms) => setTimeout(() => refitIfUntouched(), ms));
    // Never move the board once someone has started working on it.
    const stop = () => stopAutoFit();
    const events = ["pointerdown", "keydown", "wheel"] as const;
    events.forEach((t) => addEventListener(t, stop, { capture: true, passive: true }));
    return () => {
      mo.disconnect();
      timers.forEach(clearTimeout);
      events.forEach((t) => removeEventListener(t, stop, { capture: true }));
    };
  }, [pageId]);

  useEffect(() => {
    const el = host.current!;
    // When docked panels open or close the board's left edge moves; the view moves back by the
    // same amount so the frames stay where they were on screen.
    let lastLeft = el.getBoundingClientRect().left;
    const ro = new ResizeObserver(() => {
      const left = el.getBoundingClientRect().left;
      const moved = left - lastLeft;
      lastLeft = left;
      setSize(el.clientWidth, el.clientHeight);
      if (moved) panBy(-moved, 0);
    });
    ro.observe(el);
    const wheel = (e: WheelEvent) => {
      const r = el.getBoundingClientRect();
      onBoardWheel(e, { x: e.clientX - r.left, y: e.clientY - r.top });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    // Pictures dropped on empty board space become references (drops on a frame go to the page).
    const detachDrops = attachRefDrops(el, (e) => {
      const r = el.getBoundingClientRect();
      const { view } = getBoard();
      return { x: (e.clientX - r.left - view.x) / view.zoom, y: (e.clientY - r.top - view.y) / view.zoom };
    });
    // Touch: one finger on empty board pans, two fingers pinch and pan. A tap on empty board clears the selection.
    const empty = (t: EventTarget | null) => t === el || (t as Element | null)?.classList?.contains("bd-world") === true;
    const detachTouch = attachGestures(el, {
      toBoard: (e) => {
        const r = el.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      },
      canPanOne: (e) => empty(e.target) || !!(e.target as Element).closest?.(".bd-slot") && !(e.target as Element).closest("button"),
      ignore: (e) => !!(e.target as Element).closest?.(".ed-adjust, .ed-piece, .bd-zoombar, .bd-label-wrap, .bd-hidden-chip"),
      onTap: (e) => empty(e.target) && activateBreakpoint(getState().bp, null),
    });
    return () => {
      ro.disconnect();
      detachDrops();
      el.removeEventListener("wheel", wheel);
      detachTouch();
    };
  }, []);

  // Space-drag (or middle-button drag) pans the board.
  const startPan = (e: React.PointerEvent) => {
    if (!(spaceDown || e.button === 1)) return;
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    setInteracting(true);
    let last = { x: e.clientX, y: e.clientY };
    target.classList.add("is-grabbing");
    const move = (m: PointerEvent) => {
      panBy(m.clientX - last.x, m.clientY - last.y);
      last = { x: m.clientX, y: m.clientY };
    };
    const up = () => {
      setInteracting(false);
      target.classList.remove("is-grabbing");
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  };

  // A frame's label is its drag handle; a press without movement is a click.
  const dragged = useRef(false);
  const [menuFor, setMenuFor] = useState<Breakpoint | null>(null);
  const startFrameDrag = (e: React.PointerEvent<HTMLElement>, f: { bp: Breakpoint; x: number; y: number }) => {
    if (e.button !== 0 || spaceDown) return;
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const start = { x: e.clientX, y: e.clientY };
    const zoom = getBoard().view.zoom;
    dragged.current = false;
    // On touch, a long-press on the label opens the frame menu (there is no right-click).
    const long =
      e.pointerType === "mouse"
        ? undefined
        : setTimeout(() => {
            dragged.current = true;
            setMenuFor(f.bp);
          }, LONG_PRESS_MS);
    const move = (m: PointerEvent) => {
      const dx = m.clientX - start.x;
      const dy = m.clientY - start.y;
      if (!dragged.current && Math.hypot(dx, dy) < (e.pointerType === "mouse" ? 3 : 8)) return;
      clearTimeout(long);
      if (!dragged.current) {
        dragged.current = true;
        setInteracting(true);
        target.classList.add("is-dragging");
      }
      setFramePosition(f.bp, { x: Math.round(f.x + dx / zoom), y: Math.round(f.y + dy / zoom) });
    };
    const up = () => {
      clearTimeout(long);
      if (dragged.current) setInteracting(false);
      target.classList.remove("is-dragging");
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  };

  const screen = (x: number, y: number) => ({ left: x * view.zoom + view.x, top: y * view.zoom + view.y });
  const short = shortLabels(view.zoom);
  // Frame names stick below the top bar (and the version names above them, when there are any).
  const chrome = useChromeBottom();
  const heads = typeof document !== "undefined" && !!document.querySelector(".vr-head-line");
  const labelPos = (f: { x: number; y: number; h: number }) => {
    const p = screen(f.x, f.y);
    const top = stickTop(p.top, chrome + LABEL_ROOM + (heads ? HEAD_ROW : 0), (f.y + f.h) * view.zoom + view.y - 60);
    return { left: p.left, top, stuck: top > p.top };
  };

  return (
    <div
      ref={host}
      className="bd"
      style={{ backgroundPosition: `${view.x}px ${view.y}px` }}
      data-grid={dotGrid ? "true" : "false"}
      onPointerDown={startPan}
      onPointerDownCapture={(e) => {
        closeUnpinnedFlyout();
        // A click on empty board clears the selection, as in any canvas app.
        // (On touch that waits for the tap, so a pan keeps the selection.)
        if (e.target === host.current && !spaceDown && e.button === 0 && e.pointerType !== "touch") activateBreakpoint(bp, null);
      }}
      data-zoom={view.zoom.toFixed(3)}
      onContextMenu={(e) => {
        // Empty board only: frames, labels and headers open their own menus.
        const t = e.target as Element;
        if (t === host.current || t.classList?.contains("bd-world")) openRowsMenu(e, "Board", boardRows());
      }}
    >
      <div className="bd-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`, ["--bd-zoom" as string]: String(view.zoom) }}>
        {/* Reference images: behind the frames, never on the site. */}
        <RefLayer pageId={pageId} zoom={view.zoom} />
        {/* Puck's editable frame. It stays the same element (moving an iframe reloads it) and slides to the active slot. */}
        <div className="bd-frame bd-frame-active" data-bp={bp} style={{ left: active.x, top: active.y, width: active.w, height: active.h, display: hidden[bp] ? "none" : undefined }}>
          <Puck.Preview />
          <FrameStill bp={bp} pageId={pageId} active />
          <LoadingCover bp={bp} pageId={pageId} slug={page.slug} ready={ready[bp] && !hold} />
        </div>
        {/* Layers reaching past the frame's edge: their handles, and with W what's outside. */}
        {!hidden[bp] ? <OverflowLayer frame={{ x: active.x, y: active.y, w: active.w, h: active.h }} /> : null}
        {frames
          .filter((f) => f.bp !== bp)
          .map((f) => (
            <div
              key={f.bp}
              className="bd-frame"
              data-bp={f.bp}
              style={{ left: f.x, top: f.y, width: f.w, height: f.h }}
              // While the board moves a frame is a still picture (no blocks to pick): its frame menu.
              onContextMenu={(e) => openRowsMenu(e, `${NAME[f.bp]} frame`, frameRows(f.bp, frames.length > 1, () => activateBreakpoint(f.bp)))}
            >
              {/* A screen of margin, so a frame panned back into view is already drawn (it used to blank, then pop in). */}
              <LiveFrame bp={f.bp} visible={!size.w || isVisible(view, f, size.w, size.h, Math.max(size.w, size.h))} />
              <FrameStill bp={f.bp} pageId={pageId} active={false} />
              <LoadingCover bp={f.bp} pageId={pageId} slug={page.slug} ready={ready[f.bp] && !hold} />
              <EditPill frameX={f.x} frameY={f.y} frameW={f.w} frameH={f.h} label={`${page.variantName ?? page.title} · ${NAME[f.bp]}`} onEdit={() => activateBreakpoint(f.bp, null)} />
            </div>
          ))}
        {/* Other versions of this page (it and its variants), as rows under it (EDITOR-VARIANTS.md). */}
        <VersionRowFrames frames={frames} view={view} size={size} after={addable.length && !simple ? slot.x + slot.w : undefined} />
        {addable.length && !simple ? (
          <div
            className="bd-slot"
            style={{ left: slot.x, top: slot.y, width: slot.w, height: slot.h }}
            role="group"
            aria-label="Add a breakpoint"
            onContextMenu={(e) =>
              openRowsMenu(
                e,
                "Add a breakpoint",
                addable.map((b) =>
                  runRow(`Add ${NAME[b]} (${DESIGN_WIDTH[b]})`, () => {
                    setFrameHidden(b, false);
                    activateBreakpoint(b);
                  }),
                ),
              )
            }
          >
            <span className="bd-slot-plus">+</span>
            <span>Add a breakpoint</span>
            {addable.map((b) => (
              <button
                key={b}
                type="button"
                className="bd-slot-add"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  setFrameHidden(b, false);
                  activateBreakpoint(b);
                }}
              >
                {NAME[b]} <small>{DESIGN_WIDTH[b]}</small>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Labels stay readable at any zoom, so they live in screen space. */}
      {frames.map((f) => (
        <div key={f.bp} className={`bd-label-wrap${labelPos(f).stuck ? " is-stuck" : ""}`} style={{ left: labelPos(f).left, top: labelPos(f).top, maxWidth: Math.max(180, (f.w + FRAME_GAP * 0.9) * view.zoom) }}>
          <button
            type="button"
            className={`bd-label${f.bp === bp ? " is-active" : ""}`}
            onPointerDown={(e) => startFrameDrag(e, f)}
            onClick={(e) => {
              if (dragged.current) {
                dragged.current = false;
                e.preventDefault();
                return;
              }
              activateBreakpoint(f.bp);
            }}
            onContextMenu={(e) => openRowsMenu(e, `${NAME[f.bp]} frame`, frameRows(f.bp, frames.length > 1, () => activateBreakpoint(f.bp)))}
            aria-pressed={f.bp === bp}
            aria-label={f.bp === bp ? `Editing the ${NAME[f.bp]} frame` : `Edit the ${NAME[f.bp]} frame`}
            title="Click to edit, drag to move"
          >
            {f.bp === bp ? PENCIL : null}
            <strong>{NAME[f.bp]}</strong>
            {/* Zoomed out, the label is just the name; overrides shrink to a dot. */}
            {short ? null : ` ${f.w}`}
            {short ? null : (NOTE[f.bp] ?? null)}
            {overrides[f.bp] ? (
              short ? (
                <span className="bd-badge is-dot" title={overrideWords(overrides[f.bp]!, f.bp)}>
                  <span className="ed-visually-hidden">{overrideWords(overrides[f.bp]!, f.bp)}</span>
                </span>
              ) : (
                <span className="bd-badge">{overrideWords(overrides[f.bp]!, f.bp)}</span>
              )
            ) : null}
          </button>
          <PlayButton pageId={pageId} bp={f.bp} />
          <FrameMenu bp={f.bp} canHide={frames.length > 1} open={menuFor === f.bp} setOpen={(open) => setMenuFor(open ? f.bp : null)} />
        </div>
      ))}

      {/* "+ New variant" sits after the last version, to the right (VersionRowLabels). */}
      <VersionRowLabels frames={frames} after={addable.length && !simple ? slot.x + slot.w : undefined} />

      {hiddenBps.length ? (
        <InDock slot="bottom" name="hidden">
        <div className="bd-hidden-chip" role="status">
          {hiddenBps.map((b) => (
            <span key={b}>
              {NAME[b]} hidden ·{" "}
              <button type="button" onClick={() => setFrameHidden(b, false)}>
                Show
              </button>
            </span>
          ))}
        </div>
        </InDock>
      ) : null}

      <RefNotice />
      <ResizePiece />
      <PresenceLayer />
      <CommentLayer />
      <AdjustImage />
      {drawing ? <DrawLayer /> : null}
      {multi ? <ArrangeBar /> : null}
      <PlayHost />
      {!hidden[bp] ? <EmptyPage rect={{ ...screen(active.x, active.y), width: active.w * view.zoom, height: active.h * view.zoom }} /> : null}
      {loading ? (
        <InDock slot="bottom" name="loading">
          <div className="bd-loading-chip" role="status">
            <span className="ed-spinner" aria-hidden="true" /> Loading latest…
          </div>
        </InDock>
      ) : null}
      {spaceDown ? <div className="bd-shield" onPointerDown={startPan} /> : null}
      <ZoomBar />
    </div>
  );
}

/** The small "…" menu beside a frame label: hide this frame, or put every frame back. */
function FrameMenu({ bp, canHide, open, setOpen }: { bp: Breakpoint; canHide: boolean; open: boolean; setOpen: (open: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc, true);
    };
  }, [open]);
  const pick = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };
  return (
    <div className="bd-frame-menu" ref={box} onPointerDown={(e) => e.stopPropagation()}>
      <button type="button" className="bd-label-more" aria-label={`Frame options for ${NAME[bp]}`} aria-haspopup="menu" aria-expanded={open} title="Frame options" onClick={() => setOpen(!open)}>
        …
      </button>
      {open ? (
        <ul className="bd-menu" role="menu" aria-label={`${NAME[bp]} frame`}>
          {frameRows(bp, canHide).map((r, i) =>
            r.kind === "sep" ? (
              <li key={i} role="separator" className="bd-menu-sep" />
            ) : r.kind === "run" ? (
              <li key={i} role="none">
                <button type="button" role="menuitem" disabled={r.enabled === false} title={r.enabled === false ? "At least one frame stays visible" : undefined} onClick={pick(r.run)}>
                  {r.label}
                </button>
              </li>
            ) : null,
          )}
        </ul>
      ) : null}
    </div>
  );
}

/** A frame's menu (its "…" button and a right-click on its label). With `edit`, "Edit this size" leads. */
function frameRows(bp: Breakpoint, canHide: boolean, edit?: () => void): Row[] {
  return [
    ...(edit ? [runRow(`Edit ${NAME[bp]}`, edit), runRow("Fit this frame", () => fitFrame(bp)), SEP] : []),
    runRow("Hide frame", () => toggleFrameHidden(bp), { enabled: canHide }),
    runRow("Reset positions", resetFramePositions),
    runRow("New variant of this page", () => newVariant()),
  ];
}

/** A right-click on empty board. */
function boardRows(): Row[] {
  return [
    act("insert.quick", { label: "Add a block…" }),
    act("tool.section", { label: "Add a section" }),
    SEP,
    act("canvas.fitAll"),
    act("canvas.zoomIn"),
    act("canvas.zoomOut"),
    runRow("Zoom to 100%", () => zoomTo(1)),
    act("canvas.grid"),
    SEP,
    runRow("New variant of this page", () => newVariant()),
    runRow("Reset frame positions", resetFramePositions),
    SEP,
    act("page.preview"),
  ];
}
