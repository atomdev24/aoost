import { useState, type ReactNode } from "react";
import { applyPreset, FONT_INFO, LINK_ACCENTS, LINK_FONTS, LINK_PRESETS, LINKS_PATH, newLinkId, presetOf, SOCIAL_LABEL, SOCIAL_NETWORKS, textOn, type LinksDoc, type LinksSocial } from "../../model/links";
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
  const classic = doc.look.theme === "classic";
  const preset = presetOf(doc);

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
              shape={doc.profile.avatarShape === "plain" ? "square" : "round"}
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
            <div className="lk-field">
              <span>Picture shape</span>
              <Seg
                label="Picture shape"
                value={doc.profile.avatarShape ?? "circle"}
                options={[
                  ["circle", "Circle"],
                  ["plain", "As it is (for a logo)"],
                ]}
                onPick={(v) => change((d) => ({ ...d, profile: { ...d.profile, avatarShape: v === "plain" ? "plain" : undefined } }))}
              />
            </div>
            <label className="lk-check">
              <input type="checkbox" checked={!!doc.profile.handle} onChange={(e) => change((d) => ({ ...d, profile: { ...d.profile, handle: e.target.checked || undefined } }))} />
              <span>Show the name as @{doc.profile.name.replace(/\s+/g, "") || "name"}</span>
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
            <label className="lk-check" hidden={classic}>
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
              <span>Themes</span>
              <div className="lk-themes" role="radiogroup" aria-label="Themes">
                {LINK_PRESETS.map((p) => (
                  <button key={p.id} type="button" role="radio" aria-checked={preset === p.id} className="lk-theme" onClick={() => change((d) => applyPreset(d, p.id))}>
                    <ThemeChip look={p.look} />
                    <span className="lk-theme-name">{p.name}</span>
                    <span className="lk-theme-hint">{p.hint}</span>
                  </button>
                ))}
              </div>
              {preset ? null : <small className="lk-hint">Your own mix. Pick a theme to start again from it.</small>}
            </div>
            <div className="lk-field">
              <span>Style</span>
              <Seg
                label="Style"
                value={classic ? "classic" : "mat"}
                options={[
                  ["mat", "Cutting mat"],
                  ["classic", "Classic buttons"],
                ]}
                onPick={(v) => change((d) => ({ ...d, look: { ...d.look, theme: v === "classic" ? "classic" : "mat" } }))}
              />
            </div>
            <label className="lk-field">
              <span>Font</span>
              <select value={doc.look.font ?? (classic ? "nunito-sans" : "lexend")} onChange={(e) => change((d) => ({ ...d, look: { ...d.look, font: e.target.value as LinksDoc["look"]["font"] } }))}>
                {LINK_FONTS.map((f) => (
                  <option key={f} value={f}>
                    {FONT_INFO[f].name}
                  </option>
                ))}
              </select>
            </label>
            {classic ? (
              <>
                <ColorField label="Buttons" value={doc.look.button ?? "#2658CB"} onChange={(button) => change((d) => ({ ...d, look: { ...d.look, button } }))} />
                <ColorField label="Background" value={doc.look.background ?? "#FFFFFF"} onChange={(background) => change((d) => ({ ...d, look: { ...d.look, background } }))} />
                <div className="lk-field">
                  <span>Corners</span>
                  <Seg
                    label="Corners"
                    value={doc.look.corners ?? "rounded"}
                    options={[
                      ["square", "Square"],
                      ["rounded", "Rounded"],
                      ["pill", "Pill"],
                    ]}
                    onPick={(v) => change((d) => ({ ...d, look: { ...d.look, corners: v as "square" | "rounded" | "pill" } }))}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="lk-field">
                  <span>Background</span>
                  <Seg
                    label="Background"
                    value={doc.look.mat}
                    options={[
                      ["light", "Light mat"],
                      ["dark", "Dark mat"],
                    ]}
                    onPick={(v) => change((d) => ({ ...d, look: { ...d.look, mat: v === "dark" ? "dark" : "light" } }))}
                  />
                </div>
                <div className="lk-field">
                  <span>Accent</span>
                  <div className="lk-swatches" role="radiogroup" aria-label="Accent">
                    {LINK_ACCENTS.map((a) => (
                      <button key={a} type="button" role="radio" aria-checked={doc.look.accent === a} className="lk-swatch" style={{ background: SWATCH[a] }} aria-label={ACCENT_NAME[a]} title={ACCENT_NAME[a]} onClick={() => change((d) => ({ ...d, look: { ...d.look, accent: a } }))} />
                    ))}
                  </div>
                </div>
              </>
            )}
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

/** A segmented control: one choice of a few, as radio buttons. */
function Seg({ label, value, options, onPick }: { label: string; value: string; options: [string, string][]; onPick: (v: string) => void }) {
  return (
    <div className="lk-seg" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onPick(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** A colour: the system picker, and the hex code to type or paste (from a brand guide). */
function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const [text, setText] = useState(value);
  const [was, setWas] = useState(value);
  if (was !== value) {
    setWas(value);
    setText(value);
  }
  return (
    <div className="lk-field">
      <span>{label}</span>
      <div className="lk-color">
        <input type="color" value={value.toLowerCase()} aria-label={`${label} colour`} onChange={(e) => onChange(e.target.value.toUpperCase())} />
        <input
          value={text}
          maxLength={7}
          spellCheck={false}
          aria-label={`${label} colour code`}
          aria-invalid={!HEX.test(text)}
          onChange={(e) => {
            const t = e.target.value.trim();
            const v = t.startsWith("#") ? t : `#${t}`;
            setText(v);
            if (HEX.test(v)) onChange(v.toUpperCase());
          }}
        />
      </div>
    </div>
  );
}

/** A small picture of a theme: its background with one button on it. */
function ThemeChip({ look }: { look: LinksDoc["look"] }) {
  const classic = look.theme === "classic";
  const bg = classic ? (look.background ?? "#FFFFFF") : look.mat === "dark" ? "#18191A" : "#ECEDE7";
  const btn = classic ? (look.button ?? "#2658CB") : look.mat === "dark" ? "#232426" : "#FBFBF8";
  const radius = !classic ? 2 : look.corners === "pill" ? 99 : look.corners === "square" ? 0 : 6;
  const font = FONT_INFO[look.font ?? (classic ? "nunito-sans" : "lexend")].css;
  return (
    <span className="lk-theme-chip" style={{ background: bg }} aria-hidden="true">
      <span style={{ background: btn, borderRadius: radius, color: classic ? textOn(btn) : SWATCH_TEXT[look.accent], fontFamily: `${font}, system-ui, sans-serif` }}>Aa</span>
      <span style={{ background: btn, borderRadius: radius }} />
    </span>
  );
}
const SWATCH_TEXT: Record<(typeof LINK_ACCENTS)[number], string> = { blue: "#2236F2", neon: "#FF2D95", ink: "#141516" };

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
