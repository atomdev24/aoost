import { usePanelStyle } from "../display";
import { useSimple } from "./mode";
import { PhoneTabs } from "./PhoneTabs";
import { usePhone } from "../touch/device";
import { Puck } from "@puckeditor/core";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { addSection, createSection, locate } from "../../model/page-ops";
import type { Section } from "../../schema";
import { selectBlock } from "../board/bridge";
import { currentPage, getState, updatePage, useEditor } from "../store";
import { LayersPanel } from "../ui/LayersPanel";
import { anchorOf, Popover, type Anchor } from "../ui/Popover";
import { CollectionsView, CommentsPanel, FontsPanel, HistoryPanel, InsertPanel, LibraryPanel, LinksSheet, CardsSheet, ShapesSheet, MediaLibrary, NavPanel, PagesPanel, TemplatesPanel, ThemePanel } from "../parts";
import { openCollections } from "../collections/collections-open";
import { toggleLinks, useLinksOpen } from "../links/open";
import { toggleCards, useCardsOpen } from "../cards/open";
import { toggleShapes, useShapesOpen } from "../shapes/open";
import { DEMO } from "../demo";
import type { Part } from "../lazy";
import {
  closeFlyout,
  getRailState,
  RAIL_HOME,
  railLayout,
  setRailPos,
  togglePanel,
  togglePinned,
  useRail,
  type PanelId,
} from "./rail-store";

const PANEL_TITLES: Record<PanelId, string> = {
  layers: "Layers",
  pages: "Pages",
  insert: "Insert",
  media: "Media",
  comments: "Comments",
  history: "History",
  nav: "Navigation",
  theme: "Theme",
  fonts: "Fonts",
  global: "Shared blocks",
  templates: "Templates",
  collections: "Collections",
};

const KINDS: { kind: Section["kind"]; label: string; hint: string }[] = [
  { kind: "flow", label: "Section", hint: "Blocks stacked in a column" },
  { kind: "grid", label: "Grid section", hint: "Blocks in columns" },
  { kind: "canvas", label: "Free-layout section", hint: "Place layers anywhere" },
];

/** "+ Add section" at the foot of the layers list: after the selected section, or at the end. */
export function AddSection() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const add = (kind: Section["kind"]) => {
    setOpen(false);
    const page = currentPage(getState());
    const at = getState().selection[0] ? locate(page, getState().selection[0]!) : null;
    const index = at && at.kind !== "overlay" ? page.sections.indexOf(at.section) + 1 : page.sections.length;
    const section = createSection(kind);
    updatePage(page.id, (p) => addSection(p, section, index), "Add section");
    selectBlock(section.id);
  };
  return (
    <div className="ed-addsection" ref={box}>
      {open ? (
        <ul className="ed-menu ed-menu-up" role="menu" aria-label="Add a section">
          {KINDS.map((k) => (
            <li key={k.kind} role="none">
              <button type="button" role="menuitem" onClick={() => add(k.kind)}>
                <span>{k.label}</span>
                <small>{k.hint}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <button type="button" className="ed-dashed" aria-expanded={open} onClick={() => setOpen(!open)}>
        + Add section
      </button>
    </div>
  );
}

const RailIcon = ({ id }: { id: PanelId }) => {
  switch (id) {
    case "layers":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 4.5L8 1.5l6 3-6 3-6-3zM2 8.5l6 3 6-3M2 12.5l6 3 6-3" />
        </svg>
      );
    case "pages":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 2h5.5L13 5.5V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" />
          <path d="M9 2v4h4" />
        </svg>
      );
    case "comments":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 2.5a5.5 5 0 1 1-3.2 9.1L2.5 13l.9-2.6A5 5 0 0 1 8 2.5z" />
        </svg>
      );
    case "insert":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 2.5v11M2.5 8h11" />
        </svg>
      );
    case "media":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
          <circle cx="5.5" cy="6" r="1.2" fill="currentColor" />
          <path d="M2 11.5l3.5-3.5 3 3 2.5-2.5 3 3" />
        </svg>
      );
    case "nav":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
          <path d="M3 4.5h10M3 8h10M3 11.5h10" />
        </svg>
      );
    case "theme":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
          <circle cx="8" cy="8" r="6" />
          <circle cx="5.5" cy="6.5" r="1" fill="currentColor" />
          <circle cx="10.5" cy="6.5" r="1" fill="currentColor" />
          <circle cx="8" cy="11" r="1" fill="currentColor" />
        </svg>
      );
    case "fonts":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
          <path d="M3 4h10M8 4v9M5.5 13h5" />
        </svg>
      );
    case "history":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9" />
          <path d="M2.2 2.5v2.6h2.6M8 5v3.2l2.2 1.4" />
        </svg>
      );
    case "collections":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
          <path d="M2 6.5h12M2 10h12M6.5 6.5v7" />
        </svg>
      );
    case "templates":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="2" width="12" height="4.5" rx="1" />
          <rect x="2" y="8.5" width="5" height="5.5" rx="1" />
          <rect x="9" y="8.5" width="5" height="5.5" rx="1" />
        </svg>
      );
    case "global":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
          <circle cx="8" cy="8" r="6" />
          <ellipse cx="8" cy="8" rx="2.5" ry="6" strokeWidth="1.1" />
          <path d="M2 8h12" strokeWidth="1.1" />
        </svg>
      );
  }
};

const PinIcon = ({ pinned }: { pinned: boolean }) => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill={pinned ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    style={{ transform: pinned ? "rotate(0deg)" : "rotate(35deg)", transition: "transform 140ms ease" }}
  >
    <path d="M9.5 2.5l4 4M8 4L3.5 8.5 7.5 12.5 12 8 8 4zM3.5 8.5L1.5 14.5l6-2" />
  </svg>
);

const CloseIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);

/** The panels that load after the board: hovering a rail button starts loading its panel. */
const PANEL_PARTS: Partial<Record<PanelId, Part<never>>> = {
  pages: PagesPanel as Part<never>,
  history: HistoryPanel as Part<never>,
  insert: InsertPanel as Part<never>,
  media: MediaLibrary as Part<never>,
  comments: CommentsPanel as Part<never>,
  nav: NavPanel as Part<never>,
  theme: ThemePanel as Part<never>,
  fonts: FontsPanel as Part<never>,
  global: LibraryPanel as Part<never>,
  templates: TemplatesPanel as Part<never>,
};

/* Build (what is on this page) above the line, Site (what every page shares) below it. */
// The demo gets ready-made page designs to try (Templates), right under Insert.
// Direction A (Nov 2026): the everyday panels with words under them; what the whole site shares
// sits under one Site button.
// Collections (a full-screen table of entries) sits with Pages: both are the site's content.
const TOP_PANELS: PanelId[] = DEMO ? ["insert", "templates", "layers", "pages", "collections", "media", "comments"] : ["insert", "layers", "pages", "collections", "media", "comments"];
const SITE_PANELS: PanelId[] = ["nav", "theme", "fonts", "global", "history"];
/** Short words under the rail's icons. */
const RAIL_LABEL: Partial<Record<PanelId, string>> = { insert: "Add", templates: "Designs", global: "Shared", collections: "Content" };
const SITE_HINT: Partial<Record<PanelId, string>> = {
  nav: "The menu bar on every page",
  theme: "Colours and text styles",
  fonts: "Uploaded and Google fonts",
  global: "Blocks shared across pages",
  history: "Earlier versions of the site",
};

/**
 * Rail buttons for the screens that open over the workspace (they aren't pages of the site's
 * draft): Links (link in bio), Cards (staff cards) and Shapes (the shape studio).
 */
function SheetButton({ open, onClick, prefetch, label, title, short, icon }: { open: boolean; onClick: () => void; prefetch: () => void; label: string; title: string; short: string; icon: ReactNode }) {
  return (
    <button type="button" className={`ed-rail-btn${open ? " is-active" : ""}`} aria-label={label} aria-pressed={open} title={title} onClick={onClick} onPointerEnter={prefetch}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {icon}
      </svg>
      <span className="ed-rail-label" aria-hidden="true">
        {short}
      </span>
    </button>
  );
}

function SheetButtons() {
  const links = useLinksOpen();
  const cards = useCardsOpen();
  const shapes = useShapesOpen();
  return (
    <>
      <SheetButton
        open={links}
        onClick={toggleLinks}
        prefetch={() => void LinksSheet.prefetch()}
        label="Link in bio"
        title="Link in bio: the page your socials link to"
        short="Links"
        icon={
          <>
            <rect x="3" y="2.5" width="10" height="3" rx="1.5" />
            <rect x="3" y="6.5" width="10" height="3" rx="1.5" />
            <rect x="3" y="10.5" width="10" height="3" rx="1.5" />
          </>
        }
      />
      <SheetButton
        open={cards}
        onClick={toggleCards}
        prefetch={() => void CardsSheet.prefetch()}
        label="Staff cards"
        title="Staff cards: digital business cards with a QR code"
        short="Cards"
        icon={
          <>
            <rect x="1.5" y="3.5" width="13" height="9" rx="1.5" />
            <circle cx="5.5" cy="7" r="1.4" />
            <path d="M3.5 10.5c.4-1 1.1-1.5 2-1.5s1.6.5 2 1.5M9.5 6.5h3M9.5 9h2" />
          </>
        }
      />
      <SheetButton
        open={shapes}
        onClick={toggleShapes}
        prefetch={() => void ShapesSheet.prefetch()}
        label="Shapes"
        title="Shapes: make organic shapes for covers and art"
        short="Shapes"
        icon={<path d="M5 3c2-1 3 1 5 0s4 1 3 4 1 4-1 6-3 0-5 1-4-1-4-3 1-3 0-5 0-2 2-3z" />}
      />
    </>
  );
}

/** Site: one rail button for what every page shares (menu bar, look, fonts, shared blocks, history). */
function SiteButton({ active, pressed }: { active: PanelId | null; pressed: boolean }) {
  const [at, setAt] = useState<Anchor | null>(null);
  return (
    <>
      <button
        type="button"
        className={`ed-rail-btn${pressed ? " is-active" : ""}`}
        aria-label="Site: settings every page shares"
        aria-haspopup="menu"
        aria-expanded={!!at}
        aria-pressed={pressed}
        title="Site: menu bar, look, fonts, shared blocks, history"
        onClick={(e) => setAt(at ? null : anchorOf(e.currentTarget))}
        onPointerEnter={() => SITE_PANELS.forEach((id) => void PANEL_PARTS[id]?.prefetch())}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
          <circle cx="8" cy="8" r="2.2" />
          <path d="M8 1.8v1.8M8 12.4v1.8M1.8 8h1.8M12.4 8h1.8M3.6 3.6l1.3 1.3M11.1 11.1l1.3 1.3M3.6 12.4l1.3-1.3M11.1 4.9l1.3-1.3" />
        </svg>
        <span className="ed-rail-label" aria-hidden="true">
          Site
        </span>
      </button>
      {at ? (
        <Popover anchor={at} onClose={() => setAt(null)} label="Site" width={260} className="ed-site-menu" side="right">
          <ul role="menu" aria-label="Site">
            {SITE_PANELS.map((id) => (
              <li key={id} role="none">
                <button
                  type="button"
                  role="menuitem"
                  aria-current={active === id || undefined}
                  data-demo-off={DEMO && id === "history" ? "" : undefined}
                  onClick={() => {
                    setAt(null);
                    if (active !== id) togglePanel(id);
                  }}
                >
                  <RailIcon id={id} />
                  <span>
                    {PANEL_TITLES[id]}
                    <small>{SITE_HINT[id]}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Popover>
      ) : null}
    </>
  );
}

/**
 * The left rail: labelled panel buttons and floating flyouts beside them.
 */
export function LeftPanel() {
  const active = useRail((s) => s.active);
  const pinned = useRail((s) => s.pinned);
  const pos = useRail((s) => s.pos);
  const pageId = useEditor((s) => s.pageId);
  const waitingCount = useEditor((s) => s.site.pages.filter((p) => p.variantOf && p.variantStatus === "proposed").length);
  const railRef = useRef<HTMLElement>(null);
  const [win, setWin] = useState(() => ({ w: innerWidth, h: innerHeight }));
  const [railH, setRailH] = useState(330);
  useEffect(() => {
    const onResize = () => setWin({ w: innerWidth, h: innerHeight });
    addEventListener("resize", onResize);
    const ro = railRef.current ? new ResizeObserver(() => setRailH(railRef.current?.offsetHeight ?? 330)) : null;
    if (railRef.current) ro?.observe(railRef.current);
    return () => {
      removeEventListener("resize", onResize);
      ro?.disconnect();
    };
  }, []);
  // Phones keep their own layout; on a desktop the rail can be dragged anywhere by its grip.
  // Docked panels (the "…" menu) keep the rail at the left edge.
  const docked = usePanelStyle() === "docked";
  const movable = win.w >= 768 && !docked;
  const place = movable ? railLayout(pos, win.w, win.h, railH) : null;
  const [dragging, setDragging] = useState(false);

  const startDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || !place) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const start = { x: e.clientX, y: e.clientY, rx: place.x, ry: place.y };
    let moved = false;
    const move = (m: PointerEvent) => {
      const dx = m.clientX - start.x;
      const dy = m.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 3) return;
      if (!moved) setDragging(true);
      moved = true;
      setRailPos({ x: start.rx + dx, y: start.ry + dy });
    };
    const up = () => {
      setDragging(false);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      // Settle where it's drawn (snapped and kept on screen), or home when it ends up there.
      const p = getRailState().pos;
      if (p) {
        const settled = railLayout(p, innerWidth, innerHeight, railRef.current?.offsetHeight ?? 330);
        setRailPos(settled.x === RAIL_HOME.x && settled.y <= RAIL_HOME.y + 4 ? null : { x: settled.x, y: settled.y });
      }
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };
  const nudge = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!place) return;
    const step = e.shiftKey ? 40 : 10;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    setRailPos({ x: place.x + d[0]!, y: place.y + d[1]! });
  };

  // Variants proposed for review, on the Pages button (EDITOR-VARIANTS.md).
  const waiting = waitingCount;
  const renderPanelButton = (id: PanelId) => {
    const isSelected = active === id;
    const title = PANEL_TITLES[id];
    return (
      <button
        key={id}
        type="button"
        className={`ed-rail-btn${isSelected ? " is-active" : ""}`}
        aria-label={title}
        aria-pressed={isSelected}
        title={DEMO && id === "history" ? `${title} (off in the demo)` : title}
        data-demo-off={DEMO && id === "history" ? "" : undefined}
        // Collections is a full-screen view of its own, not a flyout.
        onClick={() => (id === "collections" ? openCollections() : togglePanel(id))}
        onPointerEnter={() => void (id === "collections" ? CollectionsView.prefetch() : PANEL_PARTS[id]?.prefetch())}
      >
        <RailIcon id={id} />
        {id === "pages" && waiting ? (
          <span className="ed-rail-count" title={`${waiting} ${waiting === 1 ? "variant" : "variants"} waiting for review`}>
            {waiting}
          </span>
        ) : null}
        <span className="ed-rail-label" aria-hidden="true">
          {RAIL_LABEL[id] ?? title}
        </span>
      </button>
    );
  };
  const siteActive = !!active && SITE_PANELS.includes(active);
  const simple = useSimple();
  const phone = usePhone();

  return (
    <>
      <nav ref={railRef} className={`ed-rail${dragging ? " is-dragging" : ""}${place && place.side !== "left" ? " is-moved" : ""}`} aria-label="Editor panels" style={place && pos ? { left: place.x, top: place.y } : undefined}>
        {movable ? (
          <button
            type="button"
            className="ed-rail-grip"
            aria-label="Move the panel bar (drag, or arrow keys; double-click to put it back)"
            title="Drag to move · double-click to put back"
            onPointerDown={startDrag}
            onDoubleClick={() => setRailPos(null)}
            onKeyDown={nudge}
          >
            <svg width="14" height="6" viewBox="0 0 14 6" fill="currentColor" aria-hidden="true">
              {[2, 7, 12].flatMap((x) => [1.5, 4.5].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" />))}
            </svg>
          </button>
        ) : null}
        <div className="ed-rail-group">
          {TOP_PANELS.map(renderPanelButton)}
          <SheetButtons />
        </div>
        {simple ? null : (
          <>
            <span className="ed-rail-divider" aria-hidden="true" />
            <div className="ed-rail-group">
              <SiteButton active={active} pressed={siteActive} />
            </div>
          </>
        )}
      </nav>
      {phone ? <PhoneTabs /> : null}

      {active ? (
        <aside
          className={`ed-flyout${pinned ? " is-pinned" : ""}`}
          aria-label={PANEL_TITLES[active]}
          data-panel={active}
          data-side={place?.side ?? "left"}
          style={place && pos ? { left: place.flyoutX, top: place.flyoutY, maxHeight: `calc(100dvh - ${place.flyoutY + 10}px)` } : undefined}
        >
          <header className="ed-flyout-head">
            <strong className="ed-flyout-title">{PANEL_TITLES[active]}</strong>
            <div className="ed-flyout-actions">
              <button
                type="button"
                className={`ed-mini ed-pin-btn${pinned ? " is-pinned" : ""}`}
                aria-label={pinned ? "Unpin flyout" : "Pin flyout"}
                aria-pressed={pinned}
                title={pinned ? "Unpin flyout (auto-close on canvas click)" : "Pin flyout (keep open)"}
                onClick={togglePinned}
              >
                <PinIcon pinned={pinned} />
              </button>
              <button
                type="button"
                className="ed-mini"
                aria-label="Close flyout"
                title="Close (Esc)"
                onClick={closeFlyout}
              >
                <CloseIcon />
              </button>
            </div>
          </header>
          <div className="ed-flyout-body">
            {active === "layers" ? (
              <>
                <LayersPanel key={pageId} />
                <AddSection />
              </>
            ) : null}
            {active === "pages" ? <PagesPanel /> : null}
            {active === "history" ? <HistoryPanel /> : null}
            {active === "comments" ? <CommentsPanel /> : null}
            {active === "insert" ? <InsertPanel /> : null}
            {active === "media" ? (
              <div className="ed-panel ed-theme">
                <MediaLibrary compact />
              </div>
            ) : null}
            {active === "nav" ? (
              <div className="ed-panel ed-theme">
                <NavPanel />
              </div>
            ) : null}
            {active === "theme" ? (
              <div className="ed-panel ed-theme">
                <ThemePanel />
              </div>
            ) : null}
            {active === "fonts" ? (
              <div className="ed-panel ed-theme">
                <FontsPanel />
              </div>
            ) : null}
            {active === "global" ? (
              <LibraryPanel mode="globals" />
            ) : null}
            {active === "templates" ? <TemplatesPanel /> : null}
          </div>
        </aside>
      ) : null}
    </>
  );
}
