import { useEffect, useState } from "react";
import { openVersion } from "../variants/actions";
import { openDesigns } from "../templates/designs-open";
import { createPortal } from "react-dom";
import { onOpenPageSettings, takePageSettings } from "./page-settings-open";
import { deletePage, duplicatePage, setShowInNav } from "../../model/pages";
import { openRowsMenu } from "../menu/context-store";
import { runRow, SEP, type Row } from "../menu/rows";
import { newVariant } from "../workspace/PageSwitcher";
import type { Page } from "../../schema";
import { setPage, update, useEditor } from "../store";
import { NewPageModal } from "./NewPageModal";
import { openWriter } from "../writer/writer-open";
import { PageSettings } from "./PageSettings";
import { openCollections } from "../collections/collections-open";

const HomeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.500 7.500L8 3l5.500 4.500V13h-11z" />
  </svg>
);
const PageIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 1.500h5.500L12.500 4.500V14.500H4z" />
  </svg>
);

const VariantIcon = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="4.5" width="8" height="9.5" rx="1.5" />
    <path d="M6 2h6.5A1.5 1.5 0 0 1 14 3.5V11" />
  </svg>
);

const GearIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 0 0-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 0 0 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37 1 .608 2.296.07 2.572-1.065z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeIcon = ({ off }: { off: boolean }) => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
    <path d="M1.500 8S4 3.500 8 3.500 14.500 8 14.500 8 12 12.500 8 12.500 1.500 8 1.500 8z" />
    <circle cx="8" cy="8" r="2" />
    {off ? <path d="M2.500 2.500l11 11" /> : null}
  </svg>
);
const SearchIcon = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <circle cx="7" cy="7" r="4.500" />
    <path d="M10.500 10.500L14 14" />
  </svg>
);

type P = Page;

const PenIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10.5 2.5l3 3L6 13H3v-3z" />
  </svg>
);

/** A folder of pages (Campaigns, Blog), open by default when it has something in it. */
function Folder({ name, count, empty, children }: { name: string; count: number; empty: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(count > 0);
  return (
    <div className="ed-pfolder">
      <button type="button" className="ed-pfolder-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d={open ? "M2 3.500l3 3 3-3" : "M3.500 2l3 3-3 3"} />
        </svg>
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
          <path d="M1.5 4.5a1 1 0 0 1 1-1h3.500l1.500 1.500h6a1 1 0 0 1 1 1V12.500a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z" />
        </svg>
        <span>{name}</span>
        <small>{count}</small>
      </button>
      {open ? count ? <ul className="ed-pkids ed-pfolder-list">{children}</ul> : <p className="ed-hint ed-pfolder-empty">{empty}</p> : null}
    </div>
  );
}

/**
 * The pages list as cards: one card per top-level page with a Live or Draft badge, an eye for
 * "show in the nav" and a gear for page settings. Sub-pages sit indented on a line inside their
 * parent's card, and variants show as chips under the page they belong to. Search filters by
 * title or address.
 */
export function PagesPanel() {
  const pages = useEditor((s) => s.site.pages);
  const cms = useEditor((s) => s.site.cms);
  const pageId = useEditor((s) => s.pageId);
  const [creating, setCreating] = useState(false);
  const [settingsFor, setSettingsFor] = useState<string | null>(takePageSettings);
  useEffect(() => onOpenPageSettings(setSettingsFor), []);
  const [query, setQuery] = useState("");
  // "To review": only pages with variants proposed to the team (EDITOR-VARIANTS.md).
  const [toReview, setToReview] = useState(false);
  if (settingsFor && pages.some((p) => p.id === settingsFor)) {
    return (
      <div className="ed-panel ed-page-settings">
        <PageSettings targetPageId={settingsFor} onBack={() => setSettingsFor(null)} />
      </div>
    );
  }
  const q = query.trim().toLowerCase();
  const hit = (p: P) => !q || p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
  // Earlier versions (kept after a pick) live in the page's Versions list, not here.
  const variantsOf = (p: P) => pages.filter((v) => v.variantOf === p.id && v.variantStatus !== "archived");
  const proposedOf = (p: P) => variantsOf(p).filter((v) => v.variantStatus === "proposed");
  const waiting = pages.filter((v) => v.variantOf && v.variantStatus === "proposed").length;
  const childrenOf = (p: P) => pages.filter((c) => c.parentId === p.id && !c.variantOf && (!c.kind || c.kind === "page"));
  // Campaign pages and blog posts live in their own folders below the site's pages.
  const plain = (p: P) => (!p.kind || p.kind === "page") && !p.collectionId;
  const review = (p: P) => !toReview || proposedOf(p).length > 0;
  const tops = toReview
    ? pages.filter((p) => !p.variantOf && hit(p) && review(p))
    : pages.filter((p) => !p.parentId && !p.variantOf && plain(p)).filter((p) => hit(p) || childrenOf(p).some(hit));
  const campaigns = toReview ? [] : pages.filter((p) => p.kind === "campaign" && !p.variantOf && hit(p));
  // Collection page designs (the page every entry of a collection is made from) have their own folder.
  const designs = toReview ? [] : pages.filter((p) => p.collectionId && !p.variantOf && hit(p));
  const posts = (toReview ? [] : pages).filter((p) => p.kind === "post" && !p.variantOf && hit(p)).sort((a, b) => (b.post?.date ?? "").localeCompare(a.post?.date ?? ""));
  const today = new Date().toISOString().slice(0, 10);
  const count = pages.filter((p) => !p.variantOf).length;

  const badge = (p: P) =>
    p.collectionId ? (
      <span className="ed-pbadge is-draft" title="The page design of a collection: never published itself; each live entry is.">Design</span>
    ) : p.kind === "campaign" && p.unpublishAt && today > p.unpublishAt ? (
      <span className="ed-pbadge is-ended" title={`Ended after ${p.unpublishAt}`}>Ended</span>
    ) : p.status === "published" ? <span className="ed-pbadge is-live">Live</span> : <span className="ed-pbadge is-draft">{p.status === "draft" ? "Draft" : "Unlisted"}</span>;

  const actions = (p: P) => (
    <span className="ed-pcard-tools">
      {p.kind === "post" ? (
        <button type="button" className="ed-mini" aria-label={`Write ${p.title}`} title="Open the blog writer" onClick={() => (setPage(p.id), openWriter(p.id))}>
          <PenIcon />
        </button>
      ) : null}
      {p.isHome || (p.kind && p.kind !== "page") ? null : (
        <button
          type="button"
          className="ed-mini"
          aria-pressed={!p.showInNav}
          aria-label={`${p.showInNav ? "Hide" : "Show"} ${p.title} in the navigation`}
          title={p.showInNav ? "In the nav: click to hide it from the nav (the page still works at its address)" : "Hidden from the nav: click to show it"}
          onClick={() => update((site) => setShowInNav(site, p.id, !p.showInNav), p.showInNav ? `Hide ${p.title} from the nav` : `Show ${p.title} in the nav`)}
        >
          <EyeIcon off={!p.showInNav} />
        </button>
      )}
      <button type="button" className="ed-mini" aria-label={`New variant of ${p.title}`} title="New variant: try ideas without touching the live page" onClick={() => newVariant(p.id)}>
        <VariantIcon />
      </button>
      <button type="button" className="ed-mini" aria-label={`Page settings for ${p.title}`} title="Page settings" onClick={() => setSettingsFor(p.id)}>
        <GearIcon />
      </button>
    </span>
  );

  const variants = (p: P) => {
    const vs = variantsOf(p);
    if (!vs.length) return null;
    return (
      <div className="ed-pvariants" role="group" aria-label={`Variants of ${p.title}`}>
        <span className="ed-pvariants-label">Variants</span>
        <button type="button" className={`ed-pchip${p.id === pageId ? " is-on" : ""}`} aria-current={p.id === pageId ? "page" : undefined} onClick={() => openVersion(p.id)}>
          Original
        </button>
        {vs.map((v) => (
          <span key={v.id} className={`ed-pchip${v.id === pageId ? " is-on" : ""}${v.variantStatus === "proposed" ? " is-proposed" : ""}`} title={v.variantStatus === "proposed" ? `Proposed for review${v.variantBy ? ` by ${v.variantBy}` : ""}` : v.variantBy ? `Draft by ${v.variantBy}` : "Draft"}>
            <button type="button" aria-current={v.id === pageId ? "page" : undefined} onClick={() => openVersion(v.id)}>
              {v.variantName}
              {v.variantStatus === "proposed" ? <span className="ed-pchip-proposed"> · Proposed</span> : null}
            </button>
            <button
              type="button"
              className="ed-pchip-x"
              aria-label={`Delete ${v.variantName} of ${p.title}`}
              title="Delete this variant"
              onClick={() => window.confirm(`Delete ${v.variantName}? The page itself stays as it is.`) && update((site) => deletePage(site, v.id), `Delete ${v.variantName}`)}
            >
              ×
            </button>
          </span>
        ))}
        <button type="button" className="ed-pchip ed-pchip-review" onClick={() => openDesigns(p.id)}>
          Review {vs.length + 1} side by side
        </button>
      </div>
    );
  };

  /** A right-click on a page: the row's buttons, plus duplicate, copy address and delete. */
  const pageRows = (p: P): Row[] => {
    const duplicate = () => {
      let made: string | null = null;
      update((site) => {
        const r = duplicatePage(site, p.id);
        made = r?.pageId ?? null;
        return r?.site ?? site;
      }, `Duplicate ${p.title}`);
      if (made) setPage(made);
    };
    const inNav = !p.isHome && (!p.kind || p.kind === "page");
    return [
      runRow("Open", () => setPage(p.id), { enabled: p.id !== pageId }),
      ...(p.kind === "post" ? [runRow("Open the writer", () => (setPage(p.id), openWriter(p.id)))] : []),
      runRow("Page settings…", () => setSettingsFor(p.id)),
      SEP,
      runRow("Duplicate", duplicate),
      runRow("New variant", () => newVariant(p.id)),
      ...(variantsOf(p).length ? [runRow(`Review ${variantsOf(p).length + 1} side by side`, () => openDesigns(p.id))] : []),
      ...(inNav ? [runRow(p.showInNav ? "Hide from the navigation" : "Show in the navigation", () => update((site) => setShowInNav(site, p.id, !p.showInNav), p.showInNav ? `Hide ${p.title} from the nav` : `Show ${p.title} in the nav`))] : []),
      runRow("Copy address", () => void navigator.clipboard?.writeText(new URL(p.isHome ? "/" : `/${p.slug.replace(/^\//, "")}`, location.origin).href)),
      ...(p.isHome ? [] : [SEP, runRow("Delete page…", () => window.confirm(`Delete ${p.title}? Its address will stop working when you next publish.`) && update((site) => deletePage(site, p.id), `Delete ${p.title}`), { danger: true })]),
    ];
  };

  const row = (p: P, child: boolean) => (
    <div className={`ed-prow${child ? " is-child" : ""}${p.id === pageId ? " is-selected" : ""}`} onContextMenu={(e) => openRowsMenu(e, p.title, pageRows(p))}>
      <button type="button" className="ed-page" aria-current={p.id === pageId ? "page" : undefined} onClick={() => setPage(p.id)}>
        {child ? null : <span className="ed-page-icon">{p.isHome ? <HomeIcon /> : <PageIcon />}</span>}
        <span className="ed-page-text">
          <span className="ed-page-title">{p.title}</span>
          <span className="ed-page-slug">{p.slug}</span>
        </span>
      </button>
      {badge(p)}
      {actions(p)}
    </div>
  );

  return (
    <div className="ed-panel ed-pages-panel">
      <div className="ed-panel-head">
        <span className="ed-caps">{count} pages</span>
        <button type="button" className="ed-btn ed-btn-primary ed-btn-sm" onClick={() => setCreating(true)}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M6 1.500v9M1.500 6h9" />
          </svg>
          New page
        </button>
      </div>
      <div className="ed-pfilter" role="group" aria-label="Show">
        <button type="button" aria-pressed={!toReview} className={!toReview ? "is-on" : ""} onClick={() => setToReview(false)}>
          All
        </button>
        <button type="button" aria-pressed={toReview} className={toReview ? "is-on" : ""} onClick={() => setToReview(true)}>
          To review{waiting ? ` · ${waiting}` : ""}
        </button>
      </div>
      <label className="ed-psearch">
        <SearchIcon />
        <input type="search" placeholder="Search pages" aria-label="Search pages" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <ul className="ed-pcards">
        {tops.map((p) => {
          const kids = childrenOf(p).filter((c) => !q || hit(c) || hit(p));
          return (
            <li key={p.id} className={`ed-pcard${p.id === pageId || variantsOf(p).some((v) => v.id === pageId) ? " has-current" : ""}`}>
              {row(p, false)}
              {variants(p)}
              {kids.length ? (
                <ul className="ed-pkids">
                  {kids.map((c) => (
                    <li key={c.id}>
                      {row(c, true)}
                      {variants(c)}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
        {!tops.length && !campaigns.length && !posts.length && !designs.length ? <li className="ed-empty">{toReview ? "Nothing waiting for review. Variants proposed to the team show here." : `No pages match “${query}”.`}</li> : null}
      </ul>
      <Folder name="Campaigns" count={campaigns.length} empty="Campaign pages for events and emails: New page → Campaign page.">
        {campaigns.map((c) => (
          <li key={c.id}>
            {row(c, true)}
            {c.unpublishAt ? <span className="ed-pfolder-note">{today > c.unpublishAt ? "Ended" : "Ends"} after {c.unpublishAt}</span> : null}
          </li>
        ))}
      </Folder>
      <Folder name="Collections" count={designs.length} empty="Page designs of collections (success stories, events…): rail › Collections.">
        {designs.map((c) => {
          const col = cms.find((x) => x.id === c.collectionId);
          return (
            <li key={c.id}>
              {row(c, true)}
              {col ? (
                <button type="button" className="ed-pfolder-note ed-link" onClick={() => openCollections(col.id, null)}>
                  {col.name}: {col.items.length} {col.items.length === 1 ? "entry" : "entries"}, open the table
                </button>
              ) : null}
            </li>
          );
        })}
      </Folder>
      <Folder name="Blog" count={posts.length} empty="Blog posts: New page → Blog post.">
        {posts.map((c) => (
          <li key={c.id}>
            {row(c, true)}
            {c.post?.date ? <span className="ed-pfolder-note">{c.post.date}</span> : null}
          </li>
        ))}
      </Folder>
      <p className="ed-panel-note">
        The eye shows or hides a page in the nav; hidden pages still work at their address, like /links for your Instagram bio. <VariantIcon /> makes a variant to try ideas without touching the live page.
      </p>
      {/* On the page itself, so the panel's width doesn't squeeze it. */}
      {creating ? createPortal(<NewPageModal onClose={() => setCreating(false)} />, document.body) : null}
    </div>
  );
}
