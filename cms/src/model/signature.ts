import { z } from "zod";
import { capeTownDay } from "./links";

/**
 * The email signature banner (EDITOR-SIGNATURE-BANNER.md). Signatures are still made by the
 * Gemini gem (later a Claude skill); every signature it makes points at two fixed addresses on this
 * site, and this small document decides what they show:
 *
 *   /sig/banner  the picture under everyone's signature
 *   /sig/link    where clicking it goes
 *
 * So changing the banner here changes it in every signature at once, with nobody regenerating
 * theirs. Like link in bio and staff cards, its own file (content/signature.json), edited and
 * published apart from the site's draft.
 */
export const SIGNATURE_FILE = "content/signature.json";
export const SIGNATURE_IMAGE_PATH = "/sig/banner";
export const SIGNATURE_LINK_PATH = "/sig/link";

const Url = z
  .string()
  .max(2000)
  .refine((u) => /^https:\/\//i.test(u.trim()), "Start the address with https://");
/**
 * Email programs (Outlook above all) don't show WebP or AVIF, so the banner is a PNG, JPEG or GIF:
 * an upload (/media/…) or a full https address.
 */
export const BannerImage = z
  .string()
  .max(2000)
  .refine((u) => /^(\/media\/|https:\/\/)/.test(u), "An uploaded picture")
  .refine((u) => /\.(png|jpe?g|gif)$/i.test(u.split(/[?#]/)[0]!), "Use a PNG, JPEG or GIF: email programs don't show other kinds");
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "A day like 2027-02-01");

/** What a signature shows: the picture, where it links, and words for people who can't see it. */
export const BannerContent = z.object({
  image: BannerImage.optional(),
  link: Url.optional(),
  /** Read out by screen readers, and shown where pictures are blocked. */
  alt: z.string().max(120).optional(),
});
export type BannerContent = z.infer<typeof BannerContent>;

/** A banner for a while: an event, a launch. The first one in the list that is on today wins. */
export const Banner = BannerContent.extend({
  id: z.string().regex(/^[\w-]{1,40}$/),
  /** For the editor's list: "Fruit Logistica 2027". */
  name: z.string().min(1, "A name").max(80),
  /** Shown from this day and until the end of `until` (Cape Town days). Either can be left open. */
  from: Day.optional(),
  until: Day.optional(),
  /** Switched off without deleting it. */
  off: z.boolean().optional(),
});
export type Banner = z.infer<typeof Banner>;

export const SignatureDoc = z.object({
  /** What signatures show when no banner is on. */
  fallback: BannerContent,
  banners: z.array(Banner).max(50),
});
export type SignatureDoc = z.infer<typeof SignatureDoc>;

export type SignatureIssue = { path: string; message: string };

export function validateSignature(input: unknown): { ok: true; doc: SignatureDoc } | { ok: false; issues: SignatureIssue[] } {
  const parsed = SignatureDoc.safeParse(input);
  if (!parsed.success) return { ok: false, issues: parsed.error.issues.slice(0, 20).map((i) => ({ path: i.path.join("."), message: i.message })) };
  const ids = new Set<string>();
  for (const b of parsed.data.banners) {
    if (ids.has(b.id)) return { ok: false, issues: [{ path: "banners", message: `Two banners share the id ${b.id}.` }] };
    ids.add(b.id);
    if (b.from && b.until && b.until < b.from) return { ok: false, issues: [{ path: "banners", message: `${b.name} ends before it starts.` }] };
    if (b.image === undefined) return { ok: false, issues: [{ path: "banners", message: `${b.name} needs a picture.` }] };
  }
  return { ok: true, doc: parsed.data };
}

export const signatureToFile = (doc: SignatureDoc) => JSON.stringify(doc, null, 2) + "\n";

export const starterSignature = (): SignatureDoc => ({ fallback: {}, banners: [] });

/** Whether a banner is on, on a given Cape Town day. */
export function bannerOn(b: Banner, day: string): boolean {
  if (b.off || !b.image) return false;
  if (b.from && day < b.from) return false;
  if (b.until && day > b.until) return false;
  return true;
}

/** What signatures show on a given day: the first banner that is on, else the fallback. */
export function currentBanner(doc: SignatureDoc, day = capeTownDay()): BannerContent & { from: string } {
  const b = doc.banners.find((x) => bannerOn(x, day));
  if (b) return { image: b.image, link: b.link, alt: b.alt, from: b.id };
  return { ...doc.fallback, from: "fallback" };
}

/** What the schedule says, in plain words, for the editor's list. */
export function bannerNote(b: Banner, day: string): string {
  if (b.off) return "Off";
  if (!b.image) return "Needs a picture";
  if (b.until && day > b.until) return `Ended ${b.until}`;
  if (b.from && day < b.from) return `From ${b.from}${b.until ? ` to ${b.until}` : ""}`;
  if (b.until) return `On until ${b.until}`;
  return "On";
}

export function newBannerId(doc: SignatureDoc): string {
  let i = doc.banners.length + 1;
  while (doc.banners.some((b) => b.id === `b${i}`)) i++;
  return `b${i}`;
}

/** The two lines a signature template uses, for the gem's instructions. */
export function templateSnippet(origin: string, alt = "Aerobotics"): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return `<a href="${origin}${SIGNATURE_LINK_PATH}" target="_blank" style="text-decoration: none; display: block;"><img src="${origin}${SIGNATURE_IMAGE_PATH}" alt="${esc(alt)}" width="600" style="max-width: 600px; width: 100%; height: auto; display: block; border: none;"></a>`;
}
