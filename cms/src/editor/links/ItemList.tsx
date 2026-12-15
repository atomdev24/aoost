import { useRef, useState } from "react";
import { capeTownDay, frameStyle, moveItem, scheduleNote, showsOn, type LinkItem, type LinksDoc, type LinksItem } from "../../model/links";
import { imageSources } from "../../render/media";
import { PictureInput } from "./PictureInput";
import { toStyle } from "./FrameAdjust";

type Change = (fn: (doc: LinksDoc) => LinksDoc) => void;

const setItem = (id: string, patch: Partial<LinkItem> | Partial<LinksItem>): ((doc: LinksDoc) => LinksDoc) => (doc) => ({
  ...doc,
  items: doc.items.map((i) => (i.id === id ? ({ ...i, ...patch } as LinksItem) : i)),
});

/** "instagram.com/x" → "https://instagram.com/x"; an email address → mailto:. */
export function tidyUrl(raw: string): string {
  const v = raw.trim();
  if (!v || /^(https?:\/\/|mailto:|tel:|\/)/i.test(v)) return v;
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return `mailto:${v}`;
  return `https://${v}`;
}

/** What a link's address reads as in the list: the domain and path, without https://www. */
const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, "").replace(/^mailto:/i, "").replace(/\/$/, "");

/**
 * The page's links and headings, in order. Drag a row by its grip (mouse or finger) or move it with
 * the arrow keys on the grip; click a row to open its details.
 */
export function ItemList({ doc, change, openId, setOpenId }: { doc: LinksDoc; change: Change; openId: string | null; setOpenId: (id: string | null) => void }) {
  const list = useRef<HTMLOListElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const day = capeTownDay();

  const startDrag = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const grip = e.currentTarget;
    grip.setPointerCapture(e.pointerId);
    setDragging(id);
    let moved = false;
    const move = (m: PointerEvent) => {
      const rows = [...(list.current?.querySelectorAll<HTMLElement>(":scope > li") ?? [])];
      const from = rows.findIndex((r) => r.dataset.id === id);
      if (from < 0) return;
      // The row under the pointer's height: move there once the pointer passes its middle.
      let to = from;
      rows.forEach((r, i) => {
        const box = r.getBoundingClientRect();
        if (i < from && m.clientY < box.top + box.height / 2) to = Math.min(to, i);
        if (i > from && m.clientY > box.top + box.height / 2) to = Math.max(to, i);
      });
      if (to !== from) {
        moved = true;
        change((d) => moveItem(d, from, to));
      }
    };
    const up = () => {
      setDragging(null);
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      grip.removeEventListener("pointercancel", up);
      if (!moved) grip.focus();
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", up);
  };

  const nudge = (e: React.KeyboardEvent, index: number) => {
    const d = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (!d) return;
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    change((doc) => moveItem(doc, index, index + d));
    requestAnimationFrame(() => target.focus());
  };

  if (!doc.items.length) return <p className="lk-empty">No links yet. Add the first one above.</p>;

  return (
    <ol ref={list} className="lk-list" aria-label="Links, in order">
      {doc.items.map((item, index) => {
        const open = openId === item.id;
        const off = !showsOn(item, day);
        const when = scheduleNote(item, day);
        return (
          <li key={item.id} data-id={item.id} className={`lk-item${open ? " is-open" : ""}${off ? " is-off" : ""}${dragging === item.id ? " is-dragging" : ""}${item.kind === "heading" ? " is-heading" : ""}`}>
            <div className="lk-item-row">
              <button
                type="button"
                className="lk-grip"
                aria-label={`Move “${item.title || "untitled"}” (drag, or arrow keys)`}
                title="Drag to reorder"
                onPointerDown={(e) => startDrag(e, item.id)}
                onKeyDown={(e) => nudge(e, index)}
              >
                <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true">
                  {[3, 7].flatMap((x) => [3, 8, 13].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.2" />))}
                </svg>
              </button>
              <button type="button" className="lk-item-main" aria-expanded={open} onClick={() => setOpenId(open ? null : item.id)}>
                {item.kind === "link" ? (
                  <>
                    <span className={`lk-item-thumb${item.style === "card" ? " is-card" : ""}`} aria-hidden="true">
                      {item.image ? <img src={imageSources(item.image).src} alt="" style={toStyle(frameStyle(item.imageFrame))} /> : <LinkGlyph />}
                    </span>
                    <span className="lk-item-text">
                      <span className="lk-item-title">{item.title || <em>Untitled link</em>}</span>
                      <span className="lk-item-sub">
                        {when ? <span className="lk-badge">{when}</span> : null}
                        {shortUrl(item.url)}
                      </span>
                    </span>
                  </>
                ) : (
                  <span className="lk-item-text">
                    <span className="lk-item-kicker">Heading</span>
                    <span className="lk-item-title">{item.title || <em>Untitled heading</em>}</span>
                  </span>
                )}
              </button>
              <button
                type="button"
                className={`lk-eye${item.hidden ? " is-hidden" : ""}`}
                aria-pressed={!item.hidden}
                aria-label={item.hidden ? `Show “${item.title}” on the page` : `Hide “${item.title}” from the page`}
                title={item.hidden ? "Hidden. Click to show" : "Showing. Click to hide"}
                onClick={() => change(setItem(item.id, { hidden: !item.hidden || undefined }))}
              >
                {item.hidden ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {open ? <ItemDetails item={item} index={index} count={doc.items.length} change={change} close={() => setOpenId(null)} /> : null}
          </li>
        );
      })}
    </ol>
  );
}

function ItemDetails({ item, index, count, change, close }: { item: LinksItem; index: number; count: number; change: Change; close: () => void }) {
  const set = (patch: Partial<LinkItem>) => change(setItem(item.id, patch));
  const remove = () => {
    change((d) => ({ ...d, items: d.items.filter((i) => i.id !== item.id) }));
    close();
  };
  return (
    <div className="lk-details">
      <label className="lk-field">
        <span>{item.kind === "heading" ? "Heading" : "Title"}</span>
        <input value={item.title} maxLength={item.kind === "heading" ? 80 : 120} onChange={(e) => set({ title: e.target.value })} placeholder={item.kind === "heading" ? "New work" : "Shop the new prints"} autoFocus={!item.title} />
      </label>
      {item.kind === "link" ? (
        <>
          <UrlField value={item.url} onChange={(url) => set({ url })} />
          <label className="lk-field">
            <span>
              Note <small>optional, one short line</small>
            </span>
            <input value={item.note ?? ""} maxLength={160} onChange={(e) => set({ note: e.target.value || undefined })} placeholder="12 pieces, until Sunday" />
          </label>
          <PictureInput
            label="Picture"
            shape={item.style === "card" ? "card" : "square"}
            value={item.image}
            onChange={(image) => set({ image, style: image ? item.style : undefined })}
            frame={item.imageFrame}
            onFrame={(imageFrame) => set({ imageFrame })}
          />
          {item.image ? (
            <>
              <div className="lk-field">
                <span>Show as</span>
                <div className="lk-seg" role="radiogroup" aria-label="Show as">
                  {(
                    [
                      ["row", "Row with a small picture"],
                      ["card", "Big picture"],
                    ] as const
                  ).map(([v, label]) => (
                    <button key={v} type="button" role="radio" aria-checked={(item.style ?? "row") === v} onClick={() => set({ style: v === "row" ? undefined : v })}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="lk-field">
                <span>
                  Picture description <small>for screen readers</small>
                </span>
                <input value={item.imageAlt ?? ""} maxLength={200} onChange={(e) => set({ imageAlt: e.target.value || undefined })} placeholder="Skull planter with fynbos, glass on bone" />
              </label>
            </>
          ) : null}
          <fieldset className="lk-when">
            <legend>
              Schedule <small>optional, Cape Town time</small>
            </legend>
            <label className="lk-field">
              <span>Show from</span>
              <input type="date" value={item.from ?? ""} onChange={(e) => set({ from: e.target.value || undefined })} />
            </label>
            <label className="lk-field">
              <span>Until the end of</span>
              <input type="date" value={item.until ?? ""} min={item.from} onChange={(e) => set({ until: e.target.value || undefined })} />
            </label>
          </fieldset>
        </>
      ) : null}
      <div className="lk-details-foot">
        <span className="lk-move">
          <button type="button" className="lk-link-btn" disabled={index === 0} onClick={() => change((d) => moveItem(d, index, index - 1))}>
            Move up
          </button>
          <button type="button" className="lk-link-btn" disabled={index === count - 1} onClick={() => change((d) => moveItem(d, index, index + 1))}>
            Move down
          </button>
        </span>
        <button type="button" className="lk-link-btn is-danger" onClick={remove}>
          Delete
        </button>
      </div>
    </div>
  );
}

/** The address: typed freely, tidied when you leave the field ("shop.com" → "https://shop.com"). */
export function UrlField({ value, onChange, label = "Address" }: { value: string; onChange: (url: string) => void; label?: string }) {
  const [text, setText] = useState(value);
  const [focused, setFocused] = useState(false);
  const shown = focused ? text : value;
  const ok = /^(https?:\/\/\S+\.\S+|mailto:\S+@\S+|tel:[+\d\s()-]+|\/\S*)$/i.test(tidyUrl(shown));
  return (
    <label className="lk-field">
      <span>{label}</span>
      <input
        type="text"
        inputMode="url"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        value={shown}
        placeholder="https://"
        aria-invalid={!!shown && !ok}
        onFocus={() => {
          setText(value);
          setFocused(true);
        }}
        onChange={(e) => {
          setText(e.target.value);
          const t = tidyUrl(e.target.value);
          if (t) onChange(t);
        }}
        onBlur={() => {
          setFocused(false);
          const t = tidyUrl(text);
          if (t && t !== value) onChange(t);
        }}
      />
      {shown && !ok ? <small className="lk-err">That doesn't look like a web address yet.</small> : null}
    </label>
  );
}

const LinkGlyph = () => (
  <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7.5 10.5a3 3 0 0 0 4.2 0l2.3-2.3a3 3 0 0 0-4.2-4.2l-.8.8M10.5 7.5a3 3 0 0 0-4.2 0L4 9.8A3 3 0 0 0 8.2 14l.8-.8" />
  </svg>
);
const Eye = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
    <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" />
    <circle cx="8" cy="8" r="2" />
  </svg>
);
const EyeOff = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
    <path d="M2.5 5.5C3.8 4.3 5.7 3.5 8 3.5c4 0 6.5 4.5 6.5 4.5s-.7 1.3-2 2.5M10 12.2c-.6.2-1.3.3-2 .3-4 0-6.5-4.5-6.5-4.5M2 2l12 12" />
  </svg>
);
