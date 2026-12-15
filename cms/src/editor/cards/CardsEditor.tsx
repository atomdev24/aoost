import { useMemo, useState, type ReactNode } from "react";
import { CARD_LANGUAGES, cardPath, freeSlug, LANGUAGE_NAME, languagesOf, newPersonId, validateCards, type CardLanguage, type CardsDoc, type Person } from "../../model/cards";
import { LINK_PRESETS, presetOf, type LinksDoc } from "../../model/links";
import { qrSvg } from "../../render/card-page";
import { imageSources } from "../../render/media";
import { DEMO } from "../demo";
import { LookFields, Seg, Status } from "../links/LinksEditor";
import { PictureInput } from "../links/PictureInput";
import { useSeparateDoc } from "../links/use-doc";
import { cardsApi } from "./cards-api";
import { canWriteNfc, writeNfc } from "./nfc";
import { CardPreview } from "./CardPreview";
import "../links/links.css";
import "./cards.css";

/**
 * Staff cards (EDITOR-STAFF-CARDS.md): a digital business card per person at /card/<slug>. The
 * same screen in the CMS (the Cards sheet) and on its own at /admin/cards. Edits save as you go;
 * Publish puts every card live on its own, apart from the site's draft.
 */
export function CardsEditor({ onClose, aside }: { onClose?: () => void; aside?: ReactNode }) {
  const cards = useSeparateDoc<CardsDoc>(cardsApi, validateCards, "the cards");
  const { state } = cards;
  const [openId, setOpenId] = useState<string | null>(null);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [previewLang, setPreviewLang] = useState<CardLanguage | null>(null);

  if (cards.loadError) {
    return (
      <div className="lk lk-center">
        <p>{cards.loadError}</p>
        <button type="button" className="lk-btn" onClick={() => void cards.reload()}>
          Try again
        </button>
      </div>
    );
  }
  if (!state) return <div className="lk lk-center">Loading the cards…</div>;
  const { doc } = state;
  const change = cards.change;
  const person = doc.people.find((p) => p.id === openId) ?? doc.people[0] ?? null;
  const setPerson = (id: string, fn: (p: Person) => Person) => change((d) => ({ ...d, people: d.people.map((p) => (p.id === id ? fn(p) : p)) }));

  const add = () => {
    const id = newPersonId(doc);
    change((d) => ({ ...d, people: [...d.people, { id, slug: freeSlug(d, "new-person"), name: "New person" }] }));
    setOpenId(id);
    setTab("edit");
  };
  const remove = (p: Person) => {
    if (!confirm(`Delete ${p.name}'s card? Its address stops working once you publish.`)) return;
    change((d) => ({ ...d, people: d.people.filter((x) => x.id !== p.id) }));
    setOpenId(null);
  };
  const asLinks = { profile: { name: "" }, look: doc.look, socials: [], items: [] } as LinksDoc;

  return (
    <div className="lk" data-tab={tab}>
      <header className="lk-top">
        <div className="lk-top-title">
          {onClose ? (
            <button type="button" className="lk-icon-btn" onClick={() => void cards.flush().then(onClose)} aria-label="Close staff cards" title="Close (saves first)">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          ) : null}
          <div>
            <h1>Staff cards</h1>
            {DEMO ? (
              <span className="lk-addr">Demo: publishing only changes the sample cards at /demo/card/…</span>
            ) : person && state.live?.people.some((p) => p.id === person.id && !p.hidden) ? (
              <a className="lk-addr" href={cardPath(person)} target="_blank" rel="noopener">
                {location.host}
                {cardPath(person)}
              </a>
            ) : (
              <span className="lk-addr">
                {location.host}/card/<em>name</em>
              </span>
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
          <Status save={cards.save} publish={cards.publish} unpublished={state.unpublished} />
          {state.unpublished && state.live && cards.publish.kind !== "publishing" ? (
            <button type="button" className="lk-btn is-quiet" onClick={() => confirm("Put the cards back to what's live now? Your unpublished changes go.") && void cards.discard()}>
              Discard changes
            </button>
          ) : null}
          <button type="button" className="lk-btn is-primary" disabled={!state.unpublished || cards.publish.kind === "publishing" || cards.save.kind === "invalid"} onClick={() => void cards.doPublish()}>
            {cards.publish.kind === "publishing" ? "Publishing…" : "Publish"}
          </button>
          {aside}
        </div>
      </header>

      {cards.notice ? (
        <div className="lk-notice" role="status">
          <span>{cards.notice}</span>
          <button type="button" className="lk-link-btn" onClick={cards.clearNotice}>
            OK
          </button>
        </div>
      ) : null}

      <div className="lk-body">
        <div className="lk-edit" role="tabpanel" aria-label="Edit">
          <section className="lk-card" aria-labelledby="cd-people">
            <div className="lk-card-head">
              <h2 id="cd-people">People</h2>
              <button type="button" className="lk-btn is-small is-primary" onClick={add}>
                + Person
              </button>
            </div>
            {doc.people.length ? (
              <ul className="cd-people">
                {doc.people.map((p) => (
                  <li key={p.id}>
                    <button type="button" className="cd-person" aria-current={person?.id === p.id} onClick={() => setOpenId(p.id)}>
                      <span className="cd-person-pic">{p.avatar ? <img src={imageSources(p.avatar).src} alt="" /> : null}</span>
                      <span className="cd-person-text">
                        <span className="cd-person-name">{p.name || "No name yet"}</span>
                        <span className="cd-person-addr">/card/{p.slug}</span>
                      </span>
                      {p.hidden ? <span className="cd-tag">Hidden</span> : null}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="lk-hint">One card per person, for when there are no printed business cards. Add yourself first.</p>
            )}
          </section>

          {person ? <PersonCard key={person.id} doc={doc} person={person} onChange={(fn) => setPerson(person.id, fn)} onRemove={() => remove(person)} /> : null}

          {person ? <ShareCard person={person} live={!!state.live?.people.some((p) => p.id === person.id && !p.hidden) && !state.unpublished} /> : null}

          <section className="lk-card" aria-labelledby="cd-everyone">
            <h2 id="cd-everyone">Every card</h2>
            <Text label="Company" hint="unless a person has their own" value={doc.company} max={80} placeholder="Aerobotics" onChange={(company) => change((d) => ({ ...d, company }))} />
            <Languages doc={doc} onChange={(languages) => change((d) => ({ ...d, languages }))} />
            <PictureInput label="Logo, at the bottom" shape="square" value={doc.logo} onChange={(logo) => change((d) => ({ ...d, logo }))} />
            <LookFields
              look={doc.look}
              preset={presetOf(asLinks)}
              onPreset={(id) => {
                const p = LINK_PRESETS.find((x) => x.id === id);
                if (p) change((d) => ({ ...d, look: { ...p.look } }));
              }}
              onLook={(fn) => change((d) => ({ ...d, look: fn(d.look) }))}
            />
          </section>
        </div>

        <div className="lk-preview" role="tabpanel" aria-label="Preview">
          {languagesOf(doc).length > 3 ? (
            <label className="lk-field cd-preview-lang">
              <span>Preview language</span>
              <select value={previewLang && languagesOf(doc).includes(previewLang) ? previewLang : languagesOf(doc)[0]!} onChange={(e) => setPreviewLang(e.target.value as CardLanguage)}>
                {languagesOf(doc).map((l) => (
                  <option key={l} value={l}>
                    {LANGUAGE_NAME[l]}
                  </option>
                ))}
              </select>
            </label>
          ) : languagesOf(doc).length > 1 ? (
            <Seg label="Preview language" value={previewLang && languagesOf(doc).includes(previewLang) ? previewLang : languagesOf(doc)[0]!} options={languagesOf(doc).map((l) => [l, LANGUAGE_NAME[l]])} onPick={(v) => setPreviewLang(v as CardLanguage)} />
          ) : null}
          <CardPreview doc={doc} person={person} lang={previewLang ?? undefined} />
          <p className="lk-hint lk-preview-note">{state.unpublished ? "Preview of your changes. Publish to put them live." : "This is what's live."}</p>
        </div>
      </div>
    </div>
  );
}

/** One person's details. */
function PersonCard({ doc, person: p, onChange, onRemove }: { doc: CardsDoc; person: Person; onChange: (fn: (p: Person) => Person) => void; onRemove: () => void }) {
  const set = <K extends keyof Person>(key: K, value: Person[K]) => onChange((x) => ({ ...x, [key]: value }));
  // A new card takes its address from the name until someone types an address of their own.
  const [slugTouched, setSlugTouched] = useState(p.slug !== "new-person" && !p.slug.startsWith("new-person-"));
  return (
    <section className="lk-card" aria-labelledby="cd-person">
      <div className="lk-card-head">
        <h2 id="cd-person">Card</h2>
        <button type="button" className="lk-link-btn cd-danger" onClick={onRemove}>
          Delete
        </button>
      </div>
      <PictureInput label="Photo" shape={p.avatarShape === "plain" ? "square" : "round"} value={p.avatar} onChange={(avatar) => set("avatar", avatar)} frame={p.avatarFrame} onFrame={(f) => set("avatarFrame", f)} />
      <div className="lk-field">
        <span>Picture shape</span>
        <Seg
          label="Picture shape"
          value={p.avatarShape ?? "circle"}
          options={[
            ["circle", "Circle"],
            ["plain", "As it is (for a logo)"],
          ]}
          onPick={(v) => set("avatarShape", v === "plain" ? "plain" : undefined)}
        />
      </div>
      <label className="lk-field">
        <span>Name</span>
        <input
          value={p.name}
          maxLength={80}
          autoComplete="off"
          onChange={(e) => {
            const name = e.target.value;
            onChange((x) => ({ ...x, name, slug: slugTouched ? x.slug : freeSlug(doc, name || "card", x.id) }));
          }}
        />
      </label>
      <Text label="Job title" value={p.role} max={80} placeholder="Head of Design" onChange={(role) => set("role", role)} />
      <Text label="Company" hint={doc.company ? `if not ${doc.company}` : undefined} value={p.company} max={80} onChange={(company) => set("company", company)} />
      <Text label="One line" value={p.note} max={200} multiline onChange={(note) => set("note", note)} />
      {languagesOf(doc).length > 1 ? (
        <details className="cd-translations">
          <summary>
            Translations <small>{translated(doc, p)} of {languagesOf(doc).length - 1} languages</small>
          </summary>
          {languagesOf(doc)
            .slice(1)
            .map((l) => (
              <fieldset key={l} className="cd-translation">
                <legend>In {LANGUAGE_NAME[l]}</legend>
                <Text label="Job title" hint="blank: the main one shows" value={p.translations?.[l]?.role} max={80} placeholder={p.role} onChange={(role) => onChange((x) => withTranslation(x, l, { role }))} />
                <Text label="One line" value={p.translations?.[l]?.note} max={200} multiline placeholder={p.note} onChange={(note) => onChange((x) => withTranslation(x, l, { note }))} />
              </fieldset>
            ))}
        </details>
      ) : null}
      <Text label="Phone" value={p.phone} max={40} type="tel" placeholder="+27 82 123 4567" check={PHONE} problem="Write it with the country code, like +27 82 123 4567" onChange={(phone) => set("phone", phone)} />
      <label className="lk-check">
        <input type="checkbox" checked={!!p.showWhatsapp || !!p.whatsapp} onChange={(e) => onChange((x) => ({ ...x, showWhatsapp: e.target.checked || undefined, whatsapp: e.target.checked ? x.whatsapp : undefined }))} />
        <span>WhatsApp button</span>
      </label>
      {p.showWhatsapp || p.whatsapp ? <Text label="WhatsApp number" hint="if not the phone number" value={p.whatsapp} max={40} type="tel" check={PHONE} problem="With the country code, like +27 82 123 4567" onChange={(whatsapp) => set("whatsapp", whatsapp)} /> : null}
      <Text label="Email" value={p.email} max={200} type="email" check={EMAIL} problem="An email address like name@company.com" onChange={(email) => set("email", email)} />
      <Text label="LinkedIn" value={p.linkedin} max={2000} type="url" placeholder="https://www.linkedin.com/in/…" check={URL_RE} problem="The full address, starting https://" tidy={withHttps} onChange={(linkedin) => set("linkedin", linkedin)} />
      <Text label="Website" value={p.website} max={2000} type="url" placeholder="https://" check={URL_RE} problem="The full address, starting https://" tidy={withHttps} onChange={(website) => set("website", website)} />
      <Text
        label="Address"
        prefix={`${location.host}/card/`}
        value={p.slug}
        max={40}
        type="url"
        check={SLUG}
        problem="Lower case letters, digits and dashes, like alex or alex-o"
        tidy={(v) => v.toLowerCase().replace(/\s+/g, "-")}
        onChange={(slug) => {
          setSlugTouched(true);
          if (slug && !doc.people.some((x) => x.slug === slug && x.id !== p.id)) set("slug", slug);
        }}
        note="Printed QR codes and NFC tags point here, so settle it before you print."
      />
      <label className="lk-check">
        <input type="checkbox" checked={!!p.hidden} onChange={(e) => set("hidden", e.target.checked || undefined)} />
        <span>Hide this card (its address stops working once you publish)</span>
      </label>
    </section>
  );
}

/** Where cards are served: the site's /card/…, or the demo's own /demo/card/… (shareable samples). */
const BASE = DEMO ? "/demo" : "";

/** Set one language's job title or line, dropping empty entries. */
function withTranslation(p: Person, lang: CardLanguage, patch: { role?: string; note?: string }): Person {
  const cur = { ...(p.translations?.[lang] ?? {}), ...patch };
  const t = { ...(p.translations ?? {}) };
  if (cur.role || cur.note) t[lang] = { role: cur.role || undefined, note: cur.note || undefined };
  else delete t[lang];
  return { ...p, translations: Object.keys(t).length ? t : undefined };
}

/** How many of the card's other languages have this person's job title or line translated. */
const translated = (doc: CardsDoc, p: Person) => languagesOf(doc).slice(1).filter((l) => p.translations?.[l]?.role || p.translations?.[l]?.note).length;

/** The card's main language and the others visitors can switch to (a switch, or a menu past three). */
function Languages({ doc, onChange }: { doc: CardsDoc; onChange: (l: CardLanguage[] | undefined) => void }) {
  const langs = languagesOf(doc);
  const main = langs[0]!;
  const set = (m: CardLanguage, others: CardLanguage[]) => {
    // Keep the order of CARD_LANGUAGES after the main one, so the menu reads the same on every card.
    const rest = CARD_LANGUAGES.filter((l) => l !== m && others.includes(l));
    onChange(m === "en" && !rest.length ? undefined : [m, ...rest]);
  };
  return (
    <div className="cd-langs-field">
      <label className="lk-field">
        <span>Main language</span>
        <select value={main} onChange={(e) => set(e.target.value as CardLanguage, langs.slice(1))}>
          {CARD_LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {LANGUAGE_NAME[l]}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="cd-langs-other">
        <legend>
          Also in <small>visitors pick on the card</small>
        </legend>
        {CARD_LANGUAGES.filter((l) => l !== main).map((l) => (
          <label key={l} className="lk-check">
            <input type="checkbox" checked={langs.includes(l)} onChange={(e) => set(main, e.target.checked ? [...langs.slice(1), l] : langs.slice(1).filter((x) => x !== l))} />
            <span>{LANGUAGE_NAME[l]}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}

/** The QR code to print or show, and the card's link. */
function ShareCard({ person, live }: { person: Person; live: boolean }) {
  const url = location.origin + BASE + cardPath(person);
  // Printed codes and stickers say where they came from, so the weekly report can count them.
  const svg = useMemo(() => qrSvg(url + "?src=qr", { title: `QR code for ${person.name}'s card` }), [url, person.name]);
  const [copied, setCopied] = useState(false);
  const [nfc, setNfc] = useState<{ busy: boolean; message: string | null; stop?: AbortController }>({ busy: false, message: null });
  const file = `qr-${person.slug}`;
  const startNfc = async () => {
    if (nfc.busy) return nfc.stop?.abort();
    const stop = new AbortController();
    setNfc({ busy: true, message: "Now hold a blank NFC sticker flat on the back of the phone, near the camera…", stop });
    const r = await writeNfc(url + "?src=nfc", stop.signal);
    setNfc({ busy: false, message: r.message });
  };
  const downloadSvg = () => download(new Blob([svg], { type: "image/svg+xml" }), `${file}.svg`);
  const downloadPng = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 1200;
      c.getContext("2d")!.drawImage(img, 0, 0, 1200, 1200);
      c.toBlob((b) => b && download(b, `${file}.png`), "image/png");
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  };
  return (
    <section className="lk-card" aria-labelledby="cd-share">
      <h2 id="cd-share">QR code and link</h2>
      <div className="cd-qr">
        <span className="cd-qr-img" dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="cd-qr-actions">
          <button type="button" className="lk-link-btn" onClick={downloadPng}>
            Download for print (PNG)
          </button>
          <button type="button" className="lk-link-btn" onClick={downloadSvg}>
            Download as SVG
          </button>
          <button
            type="button"
            className="lk-link-btn"
            onClick={() =>
              void navigator.clipboard?.writeText(url).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              })
            }
          >
            {copied ? "Copied" : "Copy the link"}
          </button>
          {live ? (
            <a className="lk-link-btn" href={BASE + cardPath(person)} target="_blank" rel="noopener">
              Open the card
            </a>
          ) : null}
        </div>
      </div>
      {canWriteNfc() ? (
        <div className="cd-nfc">
          <button type="button" className={`lk-btn${nfc.busy ? "" : " is-primary"}`} onClick={() => void startNfc()} disabled={!live && !nfc.busy}>
            {nfc.busy ? "Stop" : "Write to NFC sticker"}
          </button>
          <span className="lk-hint" role="status" aria-live="polite">
            {nfc.message ?? (live ? "Puts this card on a blank sticker, for the back of a phone case or a badge." : "Publish first: the sticker works once the card is live.")}
          </span>
        </div>
      ) : (
        <p className="lk-hint">
          {live ? "" : "Publish first: the code works once the card is live. "}To put the card on an NFC sticker, open this editor on an Android phone in Chrome and use Write to NFC sticker here.
        </p>
      )}
    </section>
  );
}

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

const PHONE = /^\+?[\d\s().-]{6,}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const URL_RE = /^https?:\/\/\S+\.\S+$/i;
const withHttps = (v: string) => (v && !/^[a-z]+:/i.test(v) && /\./.test(v) ? `https://${v}` : v);

/**
 * A text field that keeps what you type and saves it only when it fits (an empty field takes the
 * value off), so a half-typed phone number never blocks saving the rest.
 */
function Text({
  label,
  hint,
  value,
  onChange,
  max,
  placeholder,
  type = "text",
  multiline,
  check,
  problem,
  tidy = (v: string) => v,
  prefix,
  note,
}: {
  label: string;
  hint?: string;
  value: string | undefined;
  onChange: (v: string | undefined) => void;
  max: number;
  placeholder?: string;
  type?: "text" | "tel" | "email" | "url";
  multiline?: boolean;
  check?: RegExp;
  problem?: string;
  tidy?: (v: string) => string;
  /** Shown before the field, like the site's address. */
  prefix?: string;
  note?: string;
}) {
  const [text, setText] = useState(value ?? "");
  const [was, setWas] = useState(value);
  if (was !== value) {
    setWas(value);
    if (value !== undefined || text.trim() === "" || !check) setText(value ?? "");
  }
  const t = tidy(text.trim());
  const bad = !!t && !!check && !check.test(t);
  const commit = (raw: string) => {
    setText(raw);
    const v = tidy(raw.trim());
    if (!v) return onChange(undefined);
    if (!check || check.test(v)) onChange(v);
  };
  const props = {
    value: text,
    maxLength: max,
    placeholder,
    "aria-invalid": bad || undefined,
    onBlur: () => text !== (value ?? "") && !bad && setText(value ?? ""),
  };
  return (
    <label className="lk-field">
      <span>
        {label}
        {hint ? <small>{hint}</small> : null}
      </span>
      {multiline ? (
        <textarea rows={2} {...props} onChange={(e) => commit(e.target.value)} />
      ) : prefix ? (
        <span className="cd-slug">
          <span>{prefix}</span>
          <input type="text" autoCapitalize="off" autoCorrect="off" spellCheck={false} {...props} onChange={(e) => commit(e.target.value)} />
        </span>
      ) : (
        <input type={type === "url" ? "text" : type} inputMode={type === "url" ? "url" : undefined} autoCapitalize={type === "text" ? undefined : "off"} spellCheck={type === "text"} {...props} onChange={(e) => commit(e.target.value)} />
      )}
      {bad && problem ? <small className="lk-err">{problem}</small> : note ? <small className="lk-hint">{note}</small> : null}
    </label>
  );
}
