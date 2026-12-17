import { useEffect, useRef, useState } from "react";
import { useBoard } from "../board/store";
import { useEditor } from "../store";
import { liveMarks, MARK_LIFE_MS, useEditMarks } from "./edit-marks";

const MARK_CSS = `
[data-ed-edited]{outline:calc(1.5px / var(--ed-k,1)) dashed var(--ed-edited,#0A84FF);outline-offset:calc(-1.5px / var(--ed-k,1))}
.ed-edited-tag{position:fixed;z-index:2147482990;pointer-events:none;padding:1px 6px;border-radius:4px;color:#fff;font:600 11px/16px -apple-system,Inter,system-ui,sans-serif;white-space:nowrap;letter-spacing:0;opacity:.92;transform:translateY(-100%) scale(calc(1 / var(--ed-k,1)));transform-origin:0 100%}
`;

/** "Priya · 3 min ago". */
export function markLabel(name: string, at: number, now = Date.now()): string {
  const min = Math.floor((now - at) / 60000);
  return `${name} · ${min < 1 ? "just now" : `${min} min ago`}`;
}

/**
 * In the editing frame: blocks someone else changed wear a dashed outline in their colour and a
 * small tag with their name (edit-marks.ts says which). The tags follow the blocks as the page
 * scrolls or reflows.
 */
export function EditMarks() {
  const marker = useRef<HTMLSpanElement>(null);
  const docRef = useRef<Document | null>(null);
  const all = useEditMarks();
  const pageId = useEditor((s) => s.pageId);
  const [tick, setTick] = useState(0);
  const zoom = useBoard((b) => b.view.zoom);
  const placeRef = useRef<() => void>(() => {});
  const marks = liveMarks(all).filter((m) => m.pageId === pageId);

  // Ages in the tags, and marks timing out.
  useEffect(() => {
    if (!all.length) return;
    const t = setInterval(() => setTick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, [all.length]);

  useEffect(() => {
    const doc = marker.current?.ownerDocument;
    if (!doc) return;
    docRef.current = doc;
    if (!doc.getElementById("ed-edited-css")) {
      const style = doc.createElement("style");
      style.id = "ed-edited-css";
      style.textContent = MARK_CSS;
      doc.head.appendChild(style);
    }
    const want = new Map(marks.map((m) => [m.id, m]));
    const els = () => [...doc.querySelectorAll<HTMLElement>("[data-node-id], [data-section-id]")];
    const run = () => {
      doc.querySelectorAll<HTMLElement>("[data-ed-edited]").forEach((el) => !want.has(el.dataset.nodeId ?? el.dataset.sectionId ?? "") && (el.removeAttribute("data-ed-edited"), el.style.removeProperty("--ed-edited")));
      doc.querySelectorAll(".ed-edited-tag").forEach((t) => t.remove());
      if (!want.size) return;
      const tagged = new Set<string>();
      for (const el of els()) {
        const id = el.dataset.nodeId ?? el.dataset.sectionId ?? "";
        const m = want.get(id);
        if (!m) continue;
        el.setAttribute("data-ed-edited", m.name);
        el.style.setProperty("--ed-edited", m.color);
        if (tagged.has(id)) continue;
        tagged.add(id);
        const tag = doc.createElement("span");
        tag.className = "ed-edited-tag";
        tag.setAttribute("aria-hidden", "true");
        tag.dataset.for = m.id;
        tag.textContent = markLabel(m.name, m.at);
        tag.style.background = m.color;
        doc.body.appendChild(tag);
      }
      place();
    };
    const place = () => {
      // The frame is drawn at the board's zoom: keep the outline and tags the same size on screen.
      const frame = doc.defaultView?.frameElement as HTMLElement | null;
      const k = frame ? frame.getBoundingClientRect().width / (doc.documentElement.clientWidth || 1) : 1;
      doc.documentElement.style.setProperty("--ed-k", String(Math.max(0.05, k || 1)));
      doc.querySelectorAll<HTMLElement>(".ed-edited-tag").forEach((tag) => {
        const el = doc.querySelector(`[data-ed-edited][data-node-id="${CSS.escape(tag.dataset.for!)}"], [data-ed-edited][data-section-id="${CSS.escape(tag.dataset.for!)}"]`);
        if (!el) return void (tag.hidden = true);
        const r = el.getBoundingClientRect();
        tag.hidden = r.bottom < 0 || r.top > doc.documentElement.clientHeight;
        tag.style.left = `${Math.max(0, r.left)}px`;
        tag.style.top = `${Math.max(r.top, 18 / k)}px`;
      });
    };
    placeRef.current = place;
    run();
    const late = setTimeout(run, 300); // the frame may still be drawing the change
    const view = doc.defaultView;
    view?.addEventListener("scroll", place, { passive: true });
    view?.addEventListener("resize", place);
    const ro = new (view?.ResizeObserver ?? ResizeObserver)(place);
    ro.observe(doc.body);
    // Retire marks as they age out, even if nothing else changes.
    const oldest = marks.reduce((t, m) => Math.min(t, m.at), Infinity);
    const expire = Number.isFinite(oldest) ? setTimeout(() => setTick((n) => n + 1), Math.max(0, oldest + MARK_LIFE_MS - Date.now()) + 50) : undefined;
    return () => {
      clearTimeout(late);
      clearTimeout(expire);
      view?.removeEventListener("scroll", place);
      view?.removeEventListener("resize", place);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, pageId, tick]);

  // Zooming the board changes the frame's scale, not its size: re-size the tags.
  useEffect(() => placeRef.current(), [zoom]);

  // Unmounting (try-out turned off, page closed): take everything away.
  useEffect(
    () => () => {
      const doc = docRef.current;
      doc?.querySelectorAll<HTMLElement>("[data-ed-edited]").forEach((el) => (el.removeAttribute("data-ed-edited"), el.style.removeProperty("--ed-edited")));
      doc?.querySelectorAll(".ed-edited-tag").forEach((t) => t.remove());
      doc?.documentElement.style.removeProperty("--ed-k");
    },
    [],
  );
  return <span ref={marker} hidden />;
}

