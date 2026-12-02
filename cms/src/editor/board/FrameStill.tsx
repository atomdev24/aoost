import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Breakpoint } from "../../schema";
import { activateBreakpoint } from "./bridge";
import { useStill } from "./stills";
import { getBoard, useBoard } from "./store";

/**
 * A frame's still picture, laid over its live page (see stills.ts).
 * - Every frame shows its picture while the board moves, so zooming and panning scale a picture
 *   instead of redrawing four live pages.
 * - Frames you aren't editing keep showing it; a click there makes that frame the one you edit.
 * - The frame you're editing goes back to its live page a moment after the board stops: the live
 *   page is drawn underneath first, then the picture fades out over it, so there is no blank step.
 * While the picture shows, the live page underneath isn't drawn at all (that's the saving).
 */
export function FrameStill({ bp, pageId, active }: { bp: Breakpoint; pageId: string; active: boolean }) {
  const still = useStill(bp);
  const moving = useBoard((s) => s.moving || s.interacting);
  const want = !!still && still.pageId === pageId && (moving || !active);
  // shown: the picture is up and the live page hidden; leaving: the live page is back and the picture fading.
  const [phase, setPhase] = useState<"off" | "shown" | "leaving">(want ? "shown" : "off");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (want) {
      setPhase("shown");
      return;
    }
    if (phase !== "shown") return;
    // Live page first (hidden pages aren't drawn), two frames for it to paint, then fade the picture.
    setPhase("leaving");
    // A heavy page (3D, big pictures) can take a few frames more to draw after being hidden, so
    // the fade waits a little longer than two frames: otherwise it showed blank for a moment.
    let fade: ReturnType<typeof setTimeout> | undefined;
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => (fade = setTimeout(() => ref.current?.classList.add("is-fading"), 140)))));
    const t = setTimeout(() => setPhase("off"), 420);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(fade);
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want]);

  // The frame's own page is hidden only while the picture fully covers it.
  useLayoutEffect(() => {
    const frame = ref.current?.parentElement ?? document.querySelector(`.bd-frame[data-bp="${bp}"]`);
    frame?.classList.toggle("is-still", phase === "shown");
    return () => frame?.classList.remove("is-still");
  }, [phase, bp]);

  if (phase === "off" || !still) return null;
  return (
    <div
      ref={ref}
      className={`bd-still${phase === "leaving" ? " is-leaving" : ""}`}
      aria-hidden="true"
      onClick={active ? undefined : (e) => clickThrough(bp, e.currentTarget, e.clientX, e.clientY)}
      onContextMenu={(e) => {
        // A right-click reaches the page under the picture too, so it gets that block's menu.
        // Nothing to hit (still loading): the frame's own menu (Board) takes it.
        if (!hitThrough(e.currentTarget, e.clientX, e.clientY, "contextmenu")) return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <StillCanvas canvas={still.canvas} />
    </div>
  );
}

/** Shows the picture's own canvas (one per frame, moved here rather than copied). */
export function StillCanvas({ canvas }: { canvas: HTMLCanvasElement }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    canvas.className = "bd-still-canvas";
    el.replaceChildren(canvas);
    return () => {
      if (canvas.parentElement === el) el.removeChild(canvas);
    };
  }, [canvas]);
  return <div ref={box} className="bd-still-box" />;
}

/**
 * A click on a frame's picture lands on the live page under it, exactly where it was made, so it
 * picks that block (or piece) as a click on the page would. The live page is only hidden from the
 * board; inside its own document everything is still there to hit.
 */
export function clickThrough(bp: Breakpoint, el: HTMLElement, clientX: number, clientY: number, otherwise: () => void = () => activateBreakpoint(bp, null)) {
  if (!hitThrough(el, clientX, clientY, "click")) otherwise();
}

/** Send a click or right-click to the live page under a frame's picture; false when nothing is there. */
export function hitThrough(el: HTMLElement, clientX: number, clientY: number, type: "click" | "contextmenu"): boolean {
  const r = el.getBoundingClientRect();
  const zoom = getBoard().view.zoom;
  const x = (clientX - r.left) / zoom;
  const y = (clientY - r.top) / zoom;
  const frame = el.parentElement?.querySelector("iframe");
  const doc = frame?.contentDocument;
  const target = doc?.elementFromPoint(x, y);
  if (!doc || !target) return false;
  target.dispatchEvent(new (doc.defaultView as Window & typeof globalThis).MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: type === "contextmenu" ? 2 : 0, view: doc.defaultView }));
  return true;
}
