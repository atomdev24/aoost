import { z } from "zod";
import { LinksDoc, PictureFrame } from "./links";

/**
 * Staff cards (EDITOR-STAFF-CARDS.md): a digital business card per person, at /card/<slug>, for
 * when there are no printed cards. Like link in bio, its own small document, content/cards.json,
 * edited and published apart from the site's draft.
 */
export const CARDS_FILE = "content/cards.json";
/** Where the cards live on the site: /card/<slug>. */
export const CARDS_PATH = "/card";

const Url = z
  .string()
  .max(2000)
  .refine((u) => /^https?:\/\//i.test(u.trim()), "Start the address with https://");
const Picture = z.string().max(2000).refine((u) => /^(\/media\/|\/art\/|https:\/\/)/.test(u), "An uploaded picture");
/** A phone number as people type it: digits, spaces, +, brackets, dashes. */
const Phone = z
  .string()
  .max(40)
  .refine((p) => /^\+?[\d\s().-]{6,}$/.test(p.trim()), "A phone number like +27 82 123 4567");
const Email = z.string().max(200).email("An email address like name@company.com");

export const Person = z.object({
  id: z.string().regex(/^[\w-]{1,40}$/),
  /** The address: /card/<slug>. Lower case letters, digits and dashes. */
  slug: z.string().regex(/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/, "Lower case letters, digits and dashes, like alex or alex-o"),
  name: z.string().min(1, "A name").max(80),
  /** Job title, "Head of Design". */
  role: z.string().max(80).optional(),
  company: z.string().max(80).optional(),
  /** One short line under the name. */
  note: z.string().max(200).optional(),
  phone: Phone.optional(),
  /** WhatsApp number, if it isn't the phone number (otherwise the phone number is used). */
  whatsapp: Phone.optional(),
  /** Offer WhatsApp at all (on the phone number unless another is given). */
  showWhatsapp: z.boolean().optional(),
  email: Email.optional(),
  website: Url.optional(),
  linkedin: Url.optional(),
  avatar: Picture.optional(),
  avatarFrame: PictureFrame.optional(),
  /** circle (default) or plain: the picture as it is, no circle, for a company logo. */
  avatarShape: z.enum(["circle", "plain"]).optional(),
  /** The job title and line in the card's other languages: { es: { role, note } }. */
  translations: z.record(z.string(), z.object({ role: z.string().max(80).optional(), note: z.string().max(200).optional() })).optional(),
  /** Hidden cards aren't built (their address answers "not found"). */
  hidden: z.boolean().optional(),
});
export type Person = z.infer<typeof Person>;

export const CardsDoc = z.object({
  /** The same looks as link in bio (cutting mat or classic buttons). */
  look: LinksDoc.shape.look,
  /** The company on every card unless a person has their own. */
  company: z.string().max(80).optional(),
  /** The company logo, small at the bottom of every card. */
  logo: Picture.optional(),
  /**
   * The card's languages, main one first (Alex, 15 Dec 2026: a language switch). With more than one,
   * the card shows a language menu that starts in the visitor's phone language. Default English.
   */
  languages: z.array(z.enum(["en", "es", "pt", "fr", "it", "de", "pl", "tr", "ar", "zh", "af"])).min(1).max(11).optional(),
  people: z.array(Person).max(200),
});
export type CardsDoc = z.infer<typeof CardsDoc>;

/** Every language a card can be in (Alex, 15 Dec 2026: all the trade-show languages). zh is Traditional Chinese, for Hong Kong. */
export const CARD_LANGUAGES = ["en", "es", "pt", "fr", "it", "de", "pl", "tr", "ar", "zh", "af"] as const;
export type CardLanguage = (typeof CARD_LANGUAGES)[number];
export const LANGUAGE_NAME: Record<CardLanguage, string> = { en: "English", es: "Spanish", pt: "Portuguese", fr: "French", it: "Italian", de: "German", pl: "Polish", tr: "Turkish", ar: "Arabic", zh: "Chinese", af: "Afrikaans" };
/** Each language's name in itself, for the card's language menu. */
export const LANGUAGE_OWN_NAME: Record<CardLanguage, string> = { en: "English", es: "Español", pt: "Português", fr: "Français", it: "Italiano", de: "Deutsch", pl: "Polski", tr: "Türkçe", ar: "العربية", zh: "中文", af: "Afrikaans" };
/** Languages written right to left. */
export const RTL_LANGUAGES: readonly CardLanguage[] = ["ar"];
/** The lang attribute for a card language (zh on the cards is Traditional, as in Hong Kong). */
export const langTag = (l: CardLanguage) => (l === "zh" ? "zh-Hant" : l);
export const languagesOf = (doc: CardsDoc): CardLanguage[] => (doc.languages?.length ? doc.languages : ["en"]);

/** A person's job title and line in one of the card's languages (the main one, or a translation; blank falls back to the main). */
export function textIn(doc: CardsDoc, p: Person, lang: CardLanguage): { role?: string; note?: string } {
  if (lang === languagesOf(doc)[0]) return { role: p.role, note: p.note };
  const t = p.translations?.[lang];
  return { role: t?.role || p.role, note: t?.note || p.note };
}

export type CardsIssue = { path: string; message: string };

export function validateCards(input: unknown): { ok: true; doc: CardsDoc } | { ok: false; issues: CardsIssue[] } {
  const parsed = CardsDoc.safeParse(input);
  if (!parsed.success) return { ok: false, issues: parsed.error.issues.slice(0, 20).map((i) => ({ path: i.path.join("."), message: i.message })) };
  const ids = new Set<string>();
  const slugs = new Set<string>();
  const langs = parsed.data.languages ?? [];
  if (new Set(langs).size !== langs.length) return { ok: false, issues: [{ path: "languages", message: "A language is listed twice." }] };
  for (const p of parsed.data.people) {
    if (ids.has(p.id)) return { ok: false, issues: [{ path: "people", message: `Two cards share the id ${p.id}.` }] };
    if (slugs.has(p.slug)) return { ok: false, issues: [{ path: `people.${p.id}.slug`, message: `Two cards use the address /card/${p.slug}.` }] };
    ids.add(p.id);
    slugs.add(p.slug);
  }
  return { ok: true, doc: parsed.data };
}

export const cardsToFile = (doc: CardsDoc) => JSON.stringify(doc, null, 2) + "\n";

/**
 * The look new cards start with: clean, white, solid buttons (the Aerobotics theme of link in bio).
 * The cutting mat (with its grid) stays a choice in Every card → Style.
 */
export const CARDS_LOOK: CardsDoc["look"] = { theme: "classic", mat: "light", accent: "blue", font: "nunito-sans", button: "#2658CB", background: "#FFFFFF", corners: "rounded" };

/** Before anyone has made a card. */
export function starterCards(company = ""): CardsDoc {
  return { look: { ...CARDS_LOOK }, company: company || undefined, people: [] };
}

/** The address part from a name: "Alex Oostendurp" → "alex-oostendurp". */
export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40)
      .replace(/-+$/, "") || "card"
  );
}

/** A slug for a new card that no one else has yet. */
export function freeSlug(doc: CardsDoc, name: string, except?: string): string {
  const base = slugify(name);
  const taken = (s: string) => doc.people.some((p) => p.slug === s && p.id !== except);
  if (!taken(base)) return base;
  for (let n = 2; ; n++) if (!taken(`${base.slice(0, 36)}-${n}`)) return `${base.slice(0, 36)}-${n}`;
}

export function newPersonId(doc: CardsDoc, rand: () => number = Math.random): string {
  for (;;) {
    const id = "p" + Math.floor(rand() * 36 ** 5).toString(36).padStart(5, "0");
    if (!doc.people.some((p) => p.id === id)) return id;
  }
}

export const cardPath = (p: Pick<Person, "slug">) => `${CARDS_PATH}/${p.slug}`;
export const vcardPath = (p: Pick<Person, "slug">) => `${CARDS_PATH}/${p.slug}.vcf`;

/** Digits only, with the country code, for tel: and wa.me ("+27 82 123 4567" → "27821234567"). */
export const digits = (phone: string) => phone.replace(/[^\d]/g, "");
/** For tel: links: keep a leading +. */
export const telOf = (phone: string) => (phone.trim().startsWith("+") ? "+" : "") + digits(phone);

/** The WhatsApp number a card offers, if any. */
export function whatsappOf(p: Person): string | null {
  if (p.whatsapp) return p.whatsapp;
  if (p.showWhatsapp && p.phone) return p.phone;
  return null;
}

/** The company shown on a person's card. */
export const companyOf = (doc: CardsDoc, p: Person) => p.company ?? doc.company ?? "";

/** vCard text escaping (RFC 6350 §3.4): backslash, comma, semicolon, new lines. */
const vEsc = (s: string) => s.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\r?\n/g, "\\n");

/** Fold long lines at 75 octets (RFC 6350 §3.2), counting UTF-8 bytes. */
function fold(line: string): string {
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length;
    if (bytes + b > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join("\r\n ");
}

/**
 * The contact file behind "Save contact". vCard 3.0: Android's Contacts and iPhones both read it.
 * `photo` is a JPEG as base64, added by the card page's script when it can draw the picture.
 */
export function toVCard(doc: CardsDoc, p: Person, opts: { origin?: string; photo?: string } = {}): string {
  const parts = p.name.trim().split(/\s+/);
  const family = parts.length > 1 ? parts.pop()! : "";
  const given = parts.join(" ");
  const company = companyOf(doc, p);
  const wa = whatsappOf(p);
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${vEsc(family)};${vEsc(given)};;;`,
    `FN:${vEsc(p.name.trim())}`,
    company ? `ORG:${vEsc(company)}` : "",
    p.role ? `TITLE:${vEsc(p.role)}` : "",
    p.phone ? `TEL;TYPE=CELL:${telOf(p.phone)}` : "",
    wa && p.whatsapp && digits(p.whatsapp) !== digits(p.phone ?? "") ? `TEL;TYPE=CELL:${telOf(wa)}` : "",
    p.email ? `EMAIL;TYPE=INTERNET:${p.email}` : "",
    p.website ? `URL:${p.website}` : "",
    p.linkedin ? `URL:${p.linkedin}` : "",
    opts.origin ? `URL:${opts.origin.replace(/\/$/, "")}${cardPath(p)}` : "",
    p.note ? `NOTE:${vEsc(p.note)}` : "",
    opts.photo ? `PHOTO;ENCODING=b;TYPE=JPEG:${opts.photo}` : "",
    "END:VCARD",
  ].filter(Boolean);
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** A file name for the contact: "Alex Oostendurp.vcf". */
export const vcardName = (p: Person) => `${p.name.replace(/[\\/:*?"<>|]+/g, "").trim() || "contact"}.vcf`;
