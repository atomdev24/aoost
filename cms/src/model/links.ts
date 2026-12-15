import { z } from "zod";

/**
 * Link in bio (EDITOR-LINK-IN-BIO.md): the page linked from Instagram and the other profiles.
 * It is its own small document, content/links.json, edited and published apart from the site's
 * draft, so the social media manager can change it without touching (or publishing) anything else.
 */
export const LINKS_FILE = "content/links.json";
/** Where the page lives on the site. */
export const LINKS_PATH = "/links";

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "A day like 2026-12-24");
const Url = z
  .string()
  .max(2000)
  .refine((u) => /^(https?:\/\/|mailto:|tel:|\/)/i.test(u.trim()), "Start the address with https://, mailto:, tel: or /");
/** A picture: an upload (/media/…), the repo's art (/art/…) or a full address. */
const Picture = z.string().max(2000).refine((u) => /^(\/media\/|\/art\/|https:\/\/)/.test(u), "An uploaded picture");

/**
 * How a picture sits in its frame (the round profile picture, a thumbnail, a card). fill: the
 * picture covers the frame (edges may be cut); whole: all of it shows (for logos). Then a zoom
 * (below 1 leaves room around it) and the point kept in view, in % of its width and height.
 */
export const PictureFrame = z.object({
  fit: z.enum(["fill", "whole"]).optional(),
  zoom: z.number().min(0.5).max(4),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
});
export type PictureFrame = z.infer<typeof PictureFrame>;
export const FRAME_DEFAULT: PictureFrame = { zoom: 1, x: 50, y: 50 };

const Common = {
  id: z.string().regex(/^[\w-]{1,40}$/),
  /** Hidden items stay in the list for later, but aren't on the page. */
  hidden: z.boolean().optional(),
};

export const LinkItem = z.object({
  ...Common,
  kind: z.literal("link"),
  title: z.string().max(120),
  url: Url,
  /** A short line under the title ("New drop, 12 pieces"). */
  note: z.string().max(160).optional(),
  /** A small square picture beside the title, or the big picture on a card. */
  image: Picture.optional(),
  imageAlt: z.string().max(200).optional(),
  imageFrame: PictureFrame.optional(),
  /** row: a plain line. card: a big picture with the title under it. */
  style: z.enum(["row", "card"]).optional(),
  /** Shown from this day (Cape Town time) and until the end of that day. */
  from: Day.optional(),
  until: Day.optional(),
});
export type LinkItem = z.infer<typeof LinkItem>;

export const HeadingItem = z.object({ ...Common, kind: z.literal("heading"), title: z.string().max(80) });
export type HeadingItem = z.infer<typeof HeadingItem>;

export const LinksItem = z.discriminatedUnion("kind", [LinkItem, HeadingItem]);
export type LinksItem = z.infer<typeof LinksItem>;

export const SOCIAL_NETWORKS = ["instagram", "tiktok", "youtube", "spotify", "soundcloud", "mail", "link"] as const;
export const SOCIAL_LABEL: Record<(typeof SOCIAL_NETWORKS)[number], string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  spotify: "Spotify",
  soundcloud: "SoundCloud",
  mail: "Email",
  link: "Website",
};
export const LinksSocial = z.object({ network: z.enum(SOCIAL_NETWORKS), url: Url });
export type LinksSocial = z.infer<typeof LinksSocial>;

export const LINK_ACCENTS = ["blue", "neon", "ink"] as const;
export const LINK_THEMES = ["mat", "classic"] as const;
export type LinkTheme = (typeof LINK_THEMES)[number];
export const LINK_FONTS = ["lexend", "nunito-sans", "inter", "dm-sans", "space-grotesk"] as const;
export type LinkFont = (typeof LINK_FONTS)[number];
/** Each font's name and its Google Fonts family (the weights the page uses). */
export const FONT_INFO: Record<LinkFont, { name: string; family: string; css: string }> = {
  lexend: { name: "Lexend", family: "Lexend:wght@300;400;500;600;700", css: '"Lexend"' },
  "nunito-sans": { name: "Nunito Sans", family: "Nunito Sans:wght@400;600;700;800", css: '"Nunito Sans"' },
  inter: { name: "Inter", family: "Inter:wght@400;500;600;700", css: '"Inter"' },
  "dm-sans": { name: "DM Sans", family: "DM Sans:wght@400;500;600;700", css: '"DM Sans"' },
  "space-grotesk": { name: "Space Grotesk", family: "Space Grotesk:wght@400;500;600;700", css: '"Space Grotesk"' },
};
const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "A colour like #2658CB");
export const LinksDoc = z.object({
  profile: z.object({
    name: z.string().max(60),
    /** One line under the name. */
    bio: z.string().max(200).optional(),
    avatar: Picture.optional(),
    avatarFrame: PictureFrame.optional(),
    /** circle (default) or plain: the picture as it is, no circle, for a logo. */
    avatarShape: z.enum(["circle", "plain"]).optional(),
    /** Show the name as a handle, "@Aerobotics". */
    handle: z.boolean().optional(),
  }),
  look: z.object({
    /**
     * mat: aoost's own, paper rows on the cutting mat. classic: a plain page of solid, centred
     * buttons with the picture on the left, like Linktree (Aerobotics' page). Default mat.
     */
    theme: z.enum(LINK_THEMES).optional(),
    /** The cutting mat behind the page, as on the homepage. */
    mat: z.enum(["light", "dark"]),
    /** The colour of the highlighted link and the small details. */
    accent: z.enum(LINK_ACCENTS),
    /** The typeface (Google Fonts). Default: Lexend on the mat, Nunito Sans on classic. */
    font: z.enum(LINK_FONTS).optional(),
    /** Classic: the buttons' colour and the page's background. */
    button: Hex.optional(),
    background: Hex.optional(),
    /** Classic: the buttons' corners. */
    corners: z.enum(["square", "rounded", "pill"]).optional(),
  }),
  socials: z.array(LinksSocial).max(8),
  items: z.array(LinksItem).max(60),
  /** The first link is drawn filled, to stand out. */
  highlightFirst: z.boolean().optional(),
});
export type LinksDoc = z.infer<typeof LinksDoc>;

export type LinksIssue = { path: string; message: string };

export function validateLinks(input: unknown): { ok: true; doc: LinksDoc } | { ok: false; issues: LinksIssue[] } {
  const parsed = LinksDoc.safeParse(input);
  if (!parsed.success) return { ok: false, issues: parsed.error.issues.slice(0, 20).map((i) => ({ path: i.path.join("."), message: i.message })) };
  const ids = new Set<string>();
  for (const item of parsed.data.items) {
    if (ids.has(item.id)) return { ok: false, issues: [{ path: "items", message: `Two items share the id ${item.id}.` }] };
    ids.add(item.id);
    if (item.kind === "link" && item.from && item.until && item.until < item.from) return { ok: false, issues: [{ path: `items.${item.id}`, message: `“${item.title}” ends before it starts.` }] };
  }
  return { ok: true, doc: parsed.data };
}

/** The file as it is committed: stable key order, two-space indent, trailing newline (like the site's files). */
export const linksToFile = (doc: LinksDoc) => JSON.stringify(doc, null, 2) + "\n";

/** A first page, before anyone has made one: the site's name and profiles, and its main pages. */
export function starterLinks(name: string, socials: { network: string; url: string }[]): LinksDoc {
  const known = (n: string): n is LinksSocial["network"] => (SOCIAL_NETWORKS as readonly string[]).includes(n);
  return {
    profile: { name, bio: "" },
    look: { mat: "light", accent: "blue" },
    socials: socials.filter((s) => known(s.network)).map((s) => ({ network: s.network as LinksSocial["network"], url: s.url })),
    items: [{ id: "site", kind: "link", title: "Website", url: "/" }],
    highlightFirst: true,
  };
}

/** The CSS that places a picture in its frame (an <img> with object-fit: cover inside a clipping box). */
export function frameStyle(f: PictureFrame | undefined): string {
  if (!f) return "";
  const r = (n: number) => Math.round(n * 100) / 100;
  const out: string[] = [];
  if (f.fit === "whole") out.push("object-fit:contain");
  if (f.x !== 50 || f.y !== 50) out.push(`object-position:${r(f.x)}% ${r(f.y)}%`);
  if (f.zoom !== 1) out.push(`transform:scale(${r(f.zoom)})`, `transform-origin:${r(f.x)}% ${r(f.y)}%`);
  return out.join(";");
}

/**
 * Ready-made looks to start from (the Look card's Themes). Picking one sets the look and the
 * profile picture's shape; links, pictures and words stay as they are.
 */
export const LINK_PRESETS: { id: string; name: string; hint: string; look: LinksDoc["look"]; avatarShape?: "circle" | "plain"; handle?: boolean }[] = [
  { id: "aoost-light", name: "aoost, light mat", hint: "Paper rows on the cutting mat", look: { theme: "mat", mat: "light", accent: "blue", font: "lexend" } },
  { id: "aoost-dark", name: "aoost, dark mat", hint: "The night version, neon accent", look: { theme: "mat", mat: "dark", accent: "neon", font: "lexend" } },
  { id: "aerobotics", name: "Aerobotics", hint: "Solid blue buttons on white, Nunito Sans", look: { theme: "classic", mat: "light", accent: "blue", font: "nunito-sans", button: "#2658CB", background: "#FFFFFF", corners: "rounded" }, avatarShape: "plain", handle: true },
  { id: "classic-ink", name: "Classic ink", hint: "Black buttons on off-white", look: { theme: "classic", mat: "light", accent: "ink", font: "inter", button: "#141516", background: "#F4F4F0", corners: "pill" } },
];

/** Apply a theme: its look, and the profile picture shape and handle it comes with. */
export function applyPreset(doc: LinksDoc, id: string): LinksDoc {
  const p = LINK_PRESETS.find((x) => x.id === id);
  if (!p) return doc;
  return { ...doc, look: { ...p.look }, profile: { ...doc.profile, avatarShape: p.avatarShape, handle: p.handle } };
}

/** Which theme the look matches, if any (for the Themes list). */
export function presetOf(doc: LinksDoc): string | null {
  const theme = doc.look.theme ?? "mat";
  const look = { ...doc.look, theme, font: doc.look.font ?? (theme === "classic" ? "nunito-sans" : "lexend") };
  return LINK_PRESETS.find((p) => (Object.keys(p.look) as (keyof LinksDoc["look"])[]).every((k) => look[k] === p.look[k]))?.id ?? null;
}

/** Black or white text, whichever reads better on a colour. */
export function textOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return (1.05) / (L + 0.05) >= (L + 0.05) / 0.05 ? "#FFFFFF" : "#141516";
}

/** Today in Cape Town (the site's home), as YYYY-MM-DD. */
export const capeTownDay = (now = new Date()) => new Date(now.getTime() + 2 * 3600_000).toISOString().slice(0, 10);

/** Whether a link is on the page on a given day: not hidden, and inside its dates. */
export function showsOn(item: LinksItem, day: string): boolean {
  if (item.hidden) return false;
  if (item.kind !== "link") return true;
  if (item.from && day < item.from) return false;
  if (item.until && day > item.until) return false;
  return true;
}

/** What the schedule says, in plain words, for the editor's list. */
export function scheduleNote(item: LinksItem, day: string): string | null {
  if (item.kind !== "link" || (!item.from && !item.until)) return null;
  const fmt = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  if (item.until && day > item.until) return `Ended ${fmt(item.until)}`;
  if (item.from && day < item.from) return item.until ? `Shows ${fmt(item.from)} to ${fmt(item.until)}` : `Shows from ${fmt(item.from)}`;
  return item.until ? `Until ${fmt(item.until)}` : null;
}

/** A new id for an item: short and readable, not taken yet. */
export function newLinkId(doc: LinksDoc, rand: () => number = Math.random): string {
  for (;;) {
    const id = "l" + Math.floor(rand() * 36 ** 5).toString(36).padStart(5, "0");
    if (!doc.items.some((i) => i.id === id)) return id;
  }
}

/** Move an item from one place in the list to another. */
export function moveItem(doc: LinksDoc, from: number, to: number): LinksDoc {
  if (from === to || from < 0 || from >= doc.items.length) return doc;
  const items = doc.items.slice();
  const [item] = items.splice(from, 1);
  items.splice(Math.max(0, Math.min(items.length, to)), 0, item!);
  return { ...doc, items };
}
