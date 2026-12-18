/** Widths the Worker can serve for uploaded images (see worker/media.ts). */
export const IMAGE_WIDTHS = [480, 960, 1600, 2400] as const;

/**
 * Whether an upload still lacks the copy a big screen asks for. A picture narrower than a size gets
 * one copy at its own width, stored under that size, so ?w= never falls back to the full original.
 * Pictures stored before that (or without any copies) are filled in when the media library opens.
 */
export function needsSizes(width: number | undefined, variants: number[]): boolean {
  const want = IMAGE_WIDTHS.find((w) => w >= (width ?? Infinity)) ?? IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1]!;
  return Math.max(0, ...variants) < want;
}

const RASTER = /\.(jpe?g|png|webp|avif)$/i;
/** Widths the build makes for the repo's own artwork under /art (scripts/build-site.ts). */
export const STATIC_WIDTHS = [480, 960, 1600] as const;
export const staticVariant = (src: string, width: number) => src.replace(/\.[a-z]+$/i, `.${width}.webp`);

/**
 * A smaller copy of a picture for phones (960 px wide), when one exists: the build's .960.webp for
 * the repo's own /art files, the Worker's ?w=960 for uploads. Anything else comes back unchanged.
 * For CSS backgrounds, which can't use srcset.
 */
export function phoneVariant(src: string): string {
  if (src.startsWith("/art/") && RASTER.test(src) && !/\.\d+\.webp$/.test(src)) return staticVariant(src, 960);
  if (src.startsWith("/media/") && RASTER.test(src) && !src.includes("?")) return `${src}?w=960`;
  return src;
}

/**
 * One copy at least `width` px wide (or the biggest there is), for CSS backgrounds and 3D textures,
 * which can't use srcset. Same choice as runtime/sources.js sized(); keep the two in step.
 */
export function sizedImage(src: string, width: number): string {
  if (src.startsWith("/art/") && RASTER.test(src) && !/\.\d+\.webp$/.test(src)) return staticVariant(src, STATIC_WIDTHS.find((w) => w >= width) ?? STATIC_WIDTHS[STATIC_WIDTHS.length - 1]!);
  if (src.startsWith("/media/") && RASTER.test(src) && !src.includes("?")) return `${src}?w=${IMAGE_WIDTHS.find((w) => w >= width) ?? IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1]!}`;
  return src;
}

/** Uploaded raster images get a srcset; static files and SVG/GIF are served as they are. */
export function imageSources(src: string): { src: string; srcSet?: string } {
  if (src.startsWith("/art/") && RASTER.test(src) && !/\.\d+\.webp$/.test(src)) {
    return { src: staticVariant(src, 960), srcSet: STATIC_WIDTHS.map((w) => `${staticVariant(src, w)} ${w}w`).join(", ") };
  }
  if (!src.startsWith("/media/") || !RASTER.test(src)) return { src };
  return {
    src: `${src}?w=960`,
    srcSet: IMAGE_WIDTHS.map((w) => `${src}?w=${w} ${w}w`).join(", "),
  };
}
