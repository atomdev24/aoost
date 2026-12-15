import { useState, type ReactNode } from "react";
import { LINK_ACCENTS, LINKS_PATH, newLinkId, SOCIAL_LABEL, SOCIAL_NETWORKS, type LinksDoc, type LinksSocial } from "../../model/links";
import { DEMO } from "../demo";
import { ItemList, UrlField } from "./ItemList";
import { PictureInput } from "./PictureInput";
import { Preview } from "./Preview";
import { useLinks, type PublishState, type SaveState } from "./use-links";
import "./links.css";

/**
 * The link-in-bio editor (EDITOR-LINK-IN-BIO.md): the same screen in the CMS (the Links sheet) and
 * on its own at /admin/links, for whoever looks after the page without the rest of the editor.
 * Edits save as you go; Publish puts them live on their own, apart from the site's draft.
 */
export function LinksEditor({ onClose, aside }: { onClose?: () => void; aside?: ReactNode }) {
  const links = useLinks();
  const { state } = links;
  const [openId, setOpenId] = useState<string | null>(null);
  const [tab, setTab] = useState<"edit" | "preview">("edit");

  if (links.loadError) {
    return (
      <div className="lk lk-center">
        <p>{links.loadError}</p>
        <button type="button" className="lk-btn" onClick={() => void links.reload()}>
          Try again
        </button>
      </div>
    );
  }
  if (!state) return <div className="lk lk-center">Loading the links…</div>;
  const { doc } = state;
  const change = links.change;

  const add = (kind: "link" | "heading") => {
    const id = newLinkId(doc);
    change((d) => ({ ...d, items: [kind === "link" ? { id, kind, title: "", url: "" } : { id, kind, title: "" }, ...d.items] }));
    setOpenId(id);
    setTab("edit");
  };

  return (
    <div className="lk" data-tab={tab}>
      <header className="lk-top">
        <div className="lk-top-title">
          {onClose ? (
            <button type="button" className="lk-icon-btn" onClick={() => void links.flush().then(onClose)} aria-label="Close link in bio" title="Close (saves first)">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          ) : null}
          <div>
            <h1>Link in bio</h1>
            {DEMO ? (
              <span className="lk-addr">Demo: publishing here only pretends</span>
            ) : (
              <a className="lk-addr" href={LINKS_PATH} target="_blank" rel="noopener">
                {location.host}
                {LINKS_PATH}
              </a>
            )}
          </div>
        </div>
        <div className="lk-tabs" role="tablist" aria-label="Show">
          <button type="button" role="tab" aria-selected={tab === "edit"} onClick={() => setTab("edit")}>
            Edit
          </button>
          <button type="button" role="tab" aria-selected={tab === "preview"} onClick={() => setTab("preview")}>
            Preview
          </button>
        </div>
        <div className="lk-top-actions">
          <Status save={links.save} publish={links.publish} unpublished={state.unpublished} />
          {state.unpublished && state.live && links.publish.kind !== "publishing" ? (
            <button type="button" className="lk-btn is-quiet" onClick={() => confirm("Put the page back to what's live now? Your unpublished changes go.") && void links.discard()}>
              Discard changes
            </button>
          ) : null}
          <button type="button" className="lk-btn is-primary" disabled={!state.unpublished || links.publish.kind === "publishing" || links.save.kind === "invalid"} onClick={() => void links.doPublish()}>
            {links.publish.kind === "publishing" ? "Publishing…" : "Publish"}
          </button>
          {aside}
        </div>
      </header>

      {links.notice ? (
        <div className="lk-notice" role="status">
          <span>{links.notice}</span>
          <button type="button" className="lk-link-btn" onClick={links.clearNotice}>
            OK
          </button>
        </div>
      ) : null}

      <div className="lk-body">
        <div className="lk-edit" role="tabpanel" aria-label="Edit">
          <section className="lk-card" aria-labelledby="lk-profile">
            <h2 id="lk-profile">Profile</h2>
            <PictureInput
              label="Profile picture"
              shape="round"
              value={doc.profile.avatar}
              onChange={(avatar) => change((d) => ({ ...d, profile: { ...d.profile, avatar } }))}
              frame={doc.profile.avatarFrame}
              onFrame={(avatarFrame) => change((d) => ({ ...d, profile: { ...d.profile, avatarFrame } }))}
            />
            <label className="lk-field">
              <span>Name</span>
              <input value={doc.profile.name} maxLength={60} onChange={(e) => change((d) => ({ ...d, profile: { ...d.profile, name: e.target.value } }))} placeholder="aoost" />
            </label>
            <label className="lk-field">
              <span>
                One line <small>optional</small>
              </span>
              <textarea rows={2} value={doc.profile.bio ?? ""} maxLength={200} onChange={(e) => change((d) => ({ ...d, profile: { ...d.profile, bio: e.target.value || undefined } }))} placeholder="Things I make, when I get to them." />
            </label>
          </section>

          <section className="lk-card" aria-labelledby="lk-links">
            <div className="lk-card-head">
              <h2 id="lk-links">Links</h2>
              <span className="lk-add">
                <button type="button" className="lk-btn is-small" onClick={() => add("heading")}>
                  + Heading
                </button>
                <button type="button" className="lk-btn is-small is-primary" onClick={() => add("link")}>
                  + Link
                </button>
              </span>
            </div>
            <ItemList doc={doc} change={change} openId={openId} setOpenId={setOpenId} />
            <label className="lk-check">
              <input type="checkbox" checked={!!doc.highlightFirst} onChange={(e) => change((d) => ({ ...d, highlightFirst: e.target.checked || undefined }))} />
              <span>Make the first link stand out</span>
            </label>
          </section>

          <section className="lk-card" aria-labelledby="lk-socials">
            <div className="lk-card-head">
              <h2 id="lk-socials">Profiles</h2>
              <button type="button" className="lk-btn is-small" disabled={doc.socials.length >= 8} onClick={() => change((d) => ({ ...d, socials: [...d.socials, { network: unusedNetwork(d), url: "" }] }))}>
                + Profile
              </button>
            </div>
            <p className="lk-hint">Small icons under your name.</p>
            {doc.socials.map((s, i) => (
              <SocialRow key={i} social={s} onChange={(next) => change((d) => ({ ...d, socials: next ? d.socials.map((x, j) => (j === i ? next : x)) : d.socials.filter((_, j) => j !== i) }))} />
            ))}
          </section>

          <section className="lk-card" aria-labelledby="lk-look">
            <h2 id="lk-look">Look</h2>
            <div className="lk-field">
              <span>Background</span>
              <div className="lk-seg" role="radiogroup" aria-label="Background">
                {(["light", "dark"] as const).map((m) => (
                  <button key={m} type="button" role="radio" aria-checked={doc.look.mat === m} onClick={() => change((d) => ({ ...d, look: { ...d.look, mat: m } }))}>
                    {m === "light" ? "Light mat" : "Dark mat"}
                  </button>
                ))}
              </div>
            </div>
            <div className="lk-field">
              <span>Accent</span>
              <div className="lk-swatches" role="radiogroup" aria-label="Accent">
                {LINK_ACCENTS.map((a) => (
                  <button key={a} type="button" role="radio" aria-checked={doc.look.accent === a} className="lk-swatch" style={{ background: SWATCH[a] }} aria-label={ACCENT_NAME[a]} title={ACCENT_NAME[a]} onClick={() => change((d) => ({ ...d, look: { ...d.look, accent: a } }))} />
                ))}
              </div>
            </div>
          </section>
        </div>

        <div className="lk-preview" role="tabpanel" aria-label="Preview">
          <Preview doc={doc} siteName={DEMO ? "aerobotics.com" : location.host} />
          <p className="lk-hint lk-preview-note">{state.unpublished ? "Preview of your changes. Publish to put them live." : "This is what's live."}</p>
        </div>
      </div>
    </div>
  );
}

/** The page's accent colours (render/links-page.ts), as the swatches show them. */
const SWATCH: Record<(typeof LINK_ACCENTS)[number], string> = { blue: "#2236F2", neon: "#FF2D95", ink: "linear-gradient(135deg, #141516 50%, #EDEDE8 50%)" };
const ACCENT_NAME: Record<(typeof LINK_ACCENTS)[number], string> = { blue: "Blue", neon: "Neon pink", ink: "Ink" };

const unusedNetwork = (d: LinksDoc): LinksSocial["network"] => SOCIAL_NETWORKS.find((n) => !d.socials.some((s) => s.network === n)) ?? "link";

function SocialRow({ social, onChange }: { social: LinksSocial; onChange: (s: LinksSocial | null) => void }) {
  return (
    <div className="lk-social">
      <label className="lk-field">
        <span>Profile</span>
        <select value={social.network} onChange={(e) => onChange({ ...social, network: e.target.value as LinksSocial["network"] })}>
          {SOCIAL_NETWORKS.map((n) => (
            <option key={n} value={n}>
              {SOCIAL_LABEL[n]}
            </option>
          ))}
        </select>
      </label>
      <UrlField label={social.network === "mail" ? "Email" : "Address"} value={social.url} onChange={(url) => onChange({ ...social, url })} />
      <button type="button" className="lk-icon-btn" aria-label={`Remove ${SOCIAL_LABEL[social.network]}`} title="Remove" onClick={() => onChange(null)}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </div>
  );
}

/** Saved / saving / live, in a few words beside Publish. */
function Status({ save, publish, unpublished }: { save: SaveState; publish: PublishState; unpublished: boolean }) {
  let text: string;
  let tone = "";
  if (save.kind === "invalid") [text, tone] = [save.message, "is-warn"];
  else if (save.kind === "error") [text, tone] = [`Not saved: ${save.message}`, "is-warn"];
  else if (publish.kind === "error") [text, tone] = [publish.message, "is-warn"];
  else if (save.kind === "saving") text = "Saving…";
  else if (publish.kind === "rebuilding") text = "Going live, about a minute…";
  else if (publish.kind === "live") [text, tone] = ["Live", "is-live"];
  else if (unpublished) text = save.kind === "saved" ? "Saved, not published" : "Unpublished changes";
  else [text, tone] = ["Up to date", "is-live"];
  return (
    <span className={`lk-status ${tone}`} role="status" aria-live="polite">
      {text}
    </span>
  );
}
