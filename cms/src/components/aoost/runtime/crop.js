/* A journal page's picture framing, shared by the site's viewer (journals.js) and the editor's page
   preview, so both show the same crop.
   crop = {x, y, zoom, shape, ar}
     x, y   the point of the picture that stays put, in % (50 50 = centred). With object-fit:cover and
            object-position x% y%, that point of the picture sits at x% y% of its frame; zooming around
            the same point keeps it there, so the picture never leaves a gap.
     zoom   1 (fits the frame) to 4.
     shape  a taped photo's shape: "photo" (its own shape, the default), "square", "tall" or "wide".
     ar     the photo's own width / height, kept by the editor so "photo" can be zoomed too. */
export const SHAPES = { square: 1, tall: 4 / 5, wide: 4 / 3 };
export const MAX_ZOOM = 4;

const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const num = (v, d, lo, hi) => {
  const x = +v;
  return v === undefined || v === null || v === '' || !Number.isFinite(x) ? d : Math.min(hi, Math.max(lo, x));
};
const round = (v, k = 100) => Math.round(v * k) / k;

/** The crop with every value filled in and kept in range. */
export function cropOf(c) {
  const o = isObj(c) ? c : {};
  return {
    x: round(num(o.x, 50, 0, 100), 10),
    y: round(num(o.y, 50, 0, 100), 10),
    zoom: round(num(o.zoom, 1, 1, MAX_ZOOM)),
    shape: o.shape in SHAPES ? o.shape : 'photo',
    ar: round(num(o.ar, 0, 0.1, 10), 10000),
  };
}

/** True when the crop changes nothing: the page renders exactly as it did before crops existed. */
export function isPlain(c) {
  const k = cropOf(c);
  return k.x === 50 && k.y === 50 && k.zoom === 1 && k.shape === 'photo';
}

/** A taped photo's frame shape (width / height), or 0 for none: the photo keeps its own shape, uncropped. */
export function frameRatio(c) {
  const k = cropOf(c);
  if (k.shape !== 'photo') return SHAPES[k.shape];
  return k.zoom > 1 && k.ar ? k.ar : 0;
}

/** Inline style for the picture inside its frame ('' when centred at 100%). */
export function imgStyle(c) {
  const k = cropOf(c);
  if (k.x === 50 && k.y === 50 && k.zoom === 1) return '';
  const at = `${k.x}% ${k.y}%`;
  return `object-position:${at}` + (k.zoom > 1 ? `;transform:scale(${k.zoom});transform-origin:${at}` : '');
}

/**
 * The crop's new x, y after dragging the picture by dx, dy pixels inside a frame of `box` pixels,
 * for a picture of `natural` size. Moves follow the pointer exactly and stop at the picture's edges.
 */
export function panBy(c, dx, dy, box, natural) {
  const k = cropOf(c);
  if (!box.w || !box.h || !natural.w || !natural.h) return { x: k.x, y: k.y };
  const s = Math.max(box.w / natural.w, box.h / natural.h) * k.zoom;
  const spareW = natural.w * s - box.w, spareH = natural.h * s - box.h;
  const x = spareW > 0.5 ? k.x - (dx / spareW) * 100 : k.x;
  const y = spareH > 0.5 ? k.y - (dy / spareH) * 100 : k.y;
  return { x: round(Math.min(100, Math.max(0, x)), 10), y: round(Math.min(100, Math.max(0, y)), 10) };
}
