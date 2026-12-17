import { useState, type ReactNode } from "react";
import { bannerNote, currentBanner, newBannerId, SIGNATURE_IMAGE_PATH, SIGNATURE_LINK_PATH, templateSnippet, validateSignature, type Banner, type BannerContent, type SignatureDoc } from "../../model/signature";
import { capeTownDay } from "../../model/links";
import { imageSources } from "../../render/media";
import { DEMO } from "../demo";
import { Status } from "../links/LinksEditor";
import { PictureInput } from "../links/PictureInput";
import { useSeparateDoc } from "../links/use-doc";
import { docApi } from "../links/links-api";
import "../links/links.css";
import "./signature.css";

const signatureApi = docApi<SignatureDoc>("signature");

/**
 * The email signature banner (EDITOR-SIGNATURE-BANNER.md). Signatures are made by the Gemini gem;
 * every one points at /sig/banner and /sig/link, and this screen decides what those show. The same
 * screen in the CMS (⌘K "Signature banner") and on its own at /admin/signature.
 */
export function SignatureEditor({ onClose, aside }: { onClose?: () => void; aside?: ReactNode }) {
  const sig = useSeparateDoc<SignatureDoc>(signatureApi, validateSignature, "the signature banner");
  const { state } = sig;
  const [openId, setOpenId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (sig.loadError) {
    return (
      <div className="lk lk-center">
        <p>{sig.loadError}</p>
        <button type="button" className="lk-btn" onClick={() => void sig.reload()}>
          Try again
        </button>
      </div>
    );
  }
  if (!state) return <div className="lk lk-center">Loading the signature banner…</div>;
  const { doc } = state;
  const change = sig.change;
  const today = capeTownDay();
  const now = currentBanner(doc, today);
  const nowName = now.from === "fallback" ? "the default banner" : doc.banners.find((b) => b.id === now.from)?.name;
  const setBanner = (id: string, fn: (b: Banner) => Banner) => change((d) => ({ ...d, banners: d.banners.map((b) => (b.id === id ? fn(b) : b)) }));
  const move = (id: string, by: -1 | 1) =>
    change((d) => {
      const i = d.banners.findIndex((b) => b.id === id);
      const j = i + by;
      if (i < 0 || j < 0 || j >= d.banners.length) return d;
      const banners = [...d.banners];
      [banners[i], banners[j]] = [banners[j]!, banners[i]!];
      return { ...d, banners };
    });
  const add = () => {
    const id = newBannerId(doc);
    change((d) => ({ ...d, banners: [{ id, name: "New banner", from: today }, ...d.banners] }));
    setOpenId(id);
  };
  const remove = (b: Banner) => {
    if (!confirm(`Delete "${b.name}"? Signatures stop showing it once you publish.`)) return;
    change((d) => ({ ...d, banners: d.banners.filter((x) => x.id !== b.id) }));
    setOpenId(null);
  };
  const snippet = templateSnippet(location.origin, doc.fallback.alt || "Aerobotics");
  const copy = () =>
    void navigator.clipboard?.writeText(snippet).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });

  return (
    <div className="lk sg">
      <header className="lk-top">
        <div className="lk-top-title">
          {onClose ? (
            <button type="button" className="lk-icon-btn" onClick={() => void sig.flush().then(onClose)} aria-label="Close signature banner" title="Close (saves first)">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          ) : null}
          <div>
            <h1>Signature banner</h1>
            <span className="lk-addr">
              {DEMO ? "Demo: publishing only pretends" : `${location.host}${SIGNATURE_IMAGE_PATH} · ${location.host}${SIGNATURE_LINK_PATH}`}
            </span>
          </div>
        </div>
        <div className="lk-top-actions">
          <Status save={sig.save} publish={sig.publish} unpublished={state.unpublished} />
          {state.unpublished && state.live && sig.publish.kind !== "publishing" ? (
            <button type="button" className="lk-btn is-quiet" onClick={() => confirm("Put the banner back to what's live now? Your unpublished changes go.") && void sig.discard()}>
              Discard changes
            </button>
          ) : null}
          <button type="button" className="lk-btn is-primary" disabled={!state.unpublished || sig.publish.kind === "publishing" || sig.save.kind === "invalid"} onClick={() => void sig.doPublish()}>
            {sig.publish.kind === "publishing" ? "Publishing…" : "Publish"}
          </button>
          {aside}
        </div>
      </header>

      {sig.notice ? (
        <div className="lk-notice" role="status">
          <span>{sig.notice}</span>
          <button type="button" className="lk-link-btn" onClick={sig.clearNotice}>
            OK
          </button>
        </div>
      ) : null}

      <div className="lk-body sg-body">
        <div className="lk-edit">
          <section className="lk-card" aria-labelledby="sg-now">
            <h2 id="sg-now">Showing today</h2>
            <p className="lk-hint">
              {now.image ? `Every signature shows ${nowName}.` : "Nothing yet: signatures show no banner until there's a picture here."} After publishing, some inboxes keep their copy of the picture for a while.
            </p>
            <div className="sg-sample">
              <div className="sg-sample-sig" aria-hidden="true">
                <span className="sg-sample-photo" />
                <span className="sg-sample-lines">
                  <b>Your name</b>
                  <span>Job title</span>
                </span>
              </div>
              {now.image ? <img className="sg-sample-banner" src={imageSources(now.image).src} alt={now.alt ?? ""} /> : <div className="sg-sample-empty">No banner</div>}
              {now.link ? <span className="sg-sample-link">Links to {now.link}</span> : null}
            </div>
          </section>

          <section className="lk-card" aria-labelledby="sg-banners">
            <div className="lk-card-head">
              <h2 id="sg-banners">Banners for a while</h2>
              <button type="button" className="lk-btn is-small is-primary" onClick={add}>
                Add banner
              </button>
            </div>
            <p className="lk-hint">For an event or a launch. On between its dates (Cape Town days), with no publish needed when it starts or ends. The first one on in this list wins.</p>
            {doc.banners.length === 0 ? (
              <p className="lk-empty">None yet. Signatures show the default banner.</p>
            ) : (
              <ol className="sg-list">
                {doc.banners.map((b, i) => {
                  const open = openId === b.id;
                  return (
                    <li key={b.id} className={`sg-item${open ? " is-open" : ""}${now.from === b.id ? " is-now" : ""}`}>
                      <div className="sg-row">
                        <button type="button" className="sg-row-main" aria-expanded={open} onClick={() => setOpenId(open ? null : b.id)}>
                          <span className="sg-thumb">{b.image ? <img src={imageSources(b.image).src} alt="" /> : null}</span>
                          <span className="sg-row-text">
                            <span className="sg-row-title">{b.name}</span>
                            <span className="sg-row-sub">{now.from === b.id ? "Showing now" : bannerNote(b, today)}</span>
                          </span>
                        </button>
                        <button type="button" className="lk-icon-btn" aria-label={`Move ${b.name} up`} disabled={i === 0} onClick={() => move(b.id, -1)}>
                          ↑
                        </button>
                        <button type="button" className="lk-icon-btn" aria-label={`Move ${b.name} down`} disabled={i === doc.banners.length - 1} onClick={() => move(b.id, 1)}>
                          ↓
                        </button>
                      </div>
                      {open ? (
                        <div className="sg-fields">
                          <label className="lk-field">
                            <span>Name</span>
                            <input value={b.name} onChange={(e) => setBanner(b.id, (x) => ({ ...x, name: e.target.value }))} />
                          </label>
                          <ContentFields value={b} onChange={(fn) => setBanner(b.id, (x) => ({ ...x, ...fn(x) }))} />
                          <div className="sg-dates">
                            <label className="lk-field">
                              <span>From</span>
                              <input type="date" value={b.from ?? ""} onChange={(e) => setBanner(b.id, (x) => ({ ...x, from: e.target.value || undefined }))} />
                            </label>
                            <label className="lk-field">
                              <span>Until</span>
                              <input type="date" value={b.until ?? ""} min={b.from} onChange={(e) => setBanner(b.id, (x) => ({ ...x, until: e.target.value || undefined }))} />
                            </label>
                          </div>
                          <label className="lk-check">
                            <input type="checkbox" checked={!!b.off} onChange={(e) => setBanner(b.id, (x) => ({ ...x, off: e.target.checked || undefined }))} />
                            <span>Switched off</span>
                          </label>
                          <button type="button" className="lk-link-btn is-danger" onClick={() => remove(b)}>
                            Delete banner
                          </button>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="lk-card" aria-labelledby="sg-default">
            <h2 id="sg-default">Default banner</h2>
            <p className="lk-hint">Shown whenever no banner above is on.</p>
            <ContentFields value={doc.fallback} onChange={(fn) => change((d) => ({ ...d, fallback: { ...d.fallback, ...fn(d.fallback) } }))} />
          </section>

          <section className="lk-card" aria-labelledby="sg-gem">
            <h2 id="sg-gem">For the signature gem</h2>
            <p className="lk-hint">The banner part of the gem's signature template. It never changes, so signatures made once keep following this screen.</p>
            <pre className="sg-snippet">{snippet}</pre>
            <button type="button" className="lk-btn is-small" onClick={copy}>
              {copied ? "Copied" : "Copy"}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Picture, link and alt words: the same for a dated banner and the default one. */
function ContentFields({ value, onChange }: { value: BannerContent; onChange: (fn: (v: BannerContent) => BannerContent) => void }) {
  return (
    <>
      <PictureInput value={value.image} label="Banner picture (PNG, JPEG or GIF, about 1200 × 300)" onChange={(image) => onChange(() => ({ image }))} />
      <label className="lk-field">
        <span>Clicking it goes to</span>
        <input type="url" inputMode="url" placeholder="https://www.aerobotics.com/…" value={value.link ?? ""} onChange={(e) => onChange(() => ({ link: e.target.value.trim() || undefined }))} />
      </label>
      <label className="lk-field">
        <span>Words for people who can't see it</span>
        <input maxLength={120} placeholder="Meet us at Fruit Logistica, Hall 1.2" value={value.alt ?? ""} onChange={(e) => onChange(() => ({ alt: e.target.value || undefined }))} />
      </label>
    </>
  );
}
