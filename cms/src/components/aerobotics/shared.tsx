import { artSize } from "../../render/art-size";
import type { CSSProperties, ReactNode } from "react";
import { safeUrl } from "../../render/links";
import { imageSources } from "../../render/media";
import { colorValue } from "../../responsive/css";
import type { RenderCtx } from "../types";

/** The Aerobotics pictures in the repo (art/aero_*.webp), as the blocks' starting content. */
export const art = (name: string) => `/art/aero_${name}.webp`;

export const BACKGROUNDS = ["white", "soft", "pale", "navy"] as const;
export type Background = (typeof BACKGROUNDS)[number];
export const bgOptions = [
  { label: "White", value: "white" },
  { label: "Soft blue", value: "soft" },
  { label: "Pale blue", value: "pale" },
  { label: "Navy", value: "navy" },
];
export const backgroundField = { type: "select" as const, label: "Background", options: bgOptions };

export const BUTTON_STYLES = ["blue", "white", "outline"] as const;
export type ButtonStyle = (typeof BUTTON_STYLES)[number];
export const buttonStyleField = {
  type: "select" as const,
  label: "Button style",
  options: [
    { label: "Blue", value: "blue" },
    { label: "White", value: "white" },
    { label: "Outline", value: "outline" },
  ],
};

/** Lines of a text box, blanks dropped. */
export const lines = (s: string | undefined) =>
  (s ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

/** "Label | https://…" lines → links. A line without a bar is a label with no link. */
export const linkLines = (s: string | undefined) =>
  lines(s).map((l) => {
    const [label, url] = l.split("|").map((x) => x.trim());
    return { label: label ?? "", url: url ?? "" };
  });

/** A pill button; nothing when it has no label. In the editor it never navigates. */
export function Btn({ label, url, kind, ctx }: { label?: string; url?: string; kind: ButtonStyle; ctx: RenderCtx }) {
  if (!label?.trim()) return null;
  const href = safeUrl(url?.trim() || "#");
  const external = /^https?:/i.test(href);
  return (
    <a className={`ab-btn ab-btn-${kind}`} href={ctx.editing ? undefined : href} {...(external && !ctx.editing ? { target: "_blank", rel: "noopener" } : {})}>
      {label}
    </a>
  );
}

/**
 * A picture (with sizes for the repo's art), or a placeholder in the editor when it's empty.
 * `at` is the dotted path of its field in the content ("image", "cards.2.image"): it marks the
 * picture so it can be framed (focal point, zoom, pan) per screen size (components/pic-frames.ts).
 */
export function Pic({ src, alt, className = "", sizes = "100vw", ctx, eager, at }: { src?: string; alt?: string; className?: string; sizes?: string; ctx: RenderCtx; eager?: boolean; at?: string }) {
  if (!src) return ctx.editing ? <div className={`ab-empty ${className}`}>Choose a picture</div> : null;
  return <img className={`ab-img ${className}`} {...artSize(src)} {...imageSources(src)} sizes={sizes} alt={alt ?? ""} loading={eager ? "eager" : "lazy"} decoding="async" data-pic={at} />;
}

/** A full-width band with the inner column. */
export function Band({ bg, className, children, center }: { bg: Background | string; className: string; children: ReactNode; center?: boolean }) {
  return (
    <div className={`ab ab-full ab-sec ab-bg-${bg} ${className}${center ? " ab-center" : ""}`}>
      <div className="ab-in">{children}</div>
    </div>
  );
}

/** A reading tag as the app shows it on a photo: a small label over a value, with an optional colour swatch. */
export function Tag({ label, value, swatch, style }: { label: string; value: string; swatch?: string; style?: CSSProperties }) {
  return (
    <span className="ab-tag" style={style}>
      <small>{label}</small>
      <b>
        {swatch ? <i style={{ background: colorValue(swatch) }} /> : null}
        {value}
      </b>
    </span>
  );
}

/**
 * Entries of a collection (site.cms) for a list block: live entries in table order, each with
 * its page address and a reader for its fields. Empty when the collection is gone.
 */
export function collectionEntries(ctx: RenderCtx, collectionId: string | undefined, limit?: number) {
  const col = collectionId ? ctx.site.cms?.find((c) => c.id === collectionId) : undefined;
  if (!col) return null;
  const items = col.items.filter((i) => i.status === "live" || ctx.editing).slice(0, limit && limit > 0 ? limit : undefined);
  const firstOf = (type: string) => col.fields.find((f) => f.type === type)?.id;
  const value = (item: (typeof items)[number], fieldId: string | undefined) => {
    const v = fieldId ? item.values[fieldId] : undefined;
    return typeof v === "string" ? v : v === undefined ? "" : String(v);
  };
  return {
    col,
    entries: items.map((item) => ({ item, href: `${ctx.prefix ?? ""}${col.base}/${item.slug}`, value: (fieldId: string | undefined) => value(item, fieldId) })),
    /** The field to use for a role: the collection's own choice, then a field with that id, then the first of that type. */
    field: (role: "image" | "summary" | string, type?: string) =>
      role === "image" ? (col.imageField ?? firstOf("image")) : role === "summary" ? (col.summaryField ?? firstOf("longtext") ?? firstOf("text")) : (col.fields.find((f) => f.id === role)?.id ?? (type ? firstOf(type) : undefined)),
  };
}
