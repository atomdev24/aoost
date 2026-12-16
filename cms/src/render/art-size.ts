import { ART_SIZES } from "./art-sizes";

/**
 * Width and height for a picture from the repo's /art folder (its file's own size), to put on the
 * <img> so the browser keeps its space before it loads. The page's CSS still decides how big it is
 * drawn; these only give the shape. Anything else (uploads, outside links) gets nothing.
 */
export function artSize(src: string | undefined): { width?: number; height?: number } {
  const m = src ? /^\/art\/([^/?#]+?)(?:\.\d+\.webp)?$/.exec(src) : null;
  if (!m) return {};
  const name = m[1]!;
  const stem = (f: string) => f.replace(/\.[a-z0-9]+$/i, "");
  const size = ART_SIZES[name] ?? Object.entries(ART_SIZES).find(([f]) => stem(f) === stem(name))?.[1];
  return size ? { width: size[0], height: size[1] } : {};
}
