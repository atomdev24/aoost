/**
 * The geometry of drawing on the board (screen pixels in, boxes out). Pure, so it's tested on its own.
 */
export type Pt = { x: number; y: number };
export type DrawBox = { x: number; y: number; w: number; h: number; rotation: number };

/** Below this many pixels of drag, a press is a click: the shape gets its default size there. */
export const CLICK_PX = 4;

/** Default sizes (in the page's own pixels) for a click without a drag. */
export const DEFAULT_SIZE: Record<"rect" | "ellipse" | "line" | "text", { w: number; h: number }> = {
  rect: { w: 200, h: 140 },
  ellipse: { w: 160, h: 160 },
  line: { w: 200, h: 12 },
  text: { w: 280, h: 60 },
};

/** Thickness of a line's box: room to grab it, the stroke is drawn in its middle. */
export const LINE_BOX = 12;

export const isClick = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y) < CLICK_PX;

/**
 * The box dragged from a to b. Shift makes it square (a circle for ellipses); Alt draws from the
 * centre out, as in Figma.
 */
export function dragBox(a: Pt, b: Pt, mods: { shift?: boolean; alt?: boolean } = {}): DrawBox {
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  if (mods.shift) {
    const s = Math.max(Math.abs(dx), Math.abs(dy));
    dx = Math.sign(dx || 1) * s;
    dy = Math.sign(dy || 1) * s;
  }
  if (mods.alt) return { x: a.x - Math.abs(dx), y: a.y - Math.abs(dy), w: Math.abs(dx) * 2, h: Math.abs(dy) * 2, rotation: 0 };
  return { x: Math.min(a.x, a.x + dx), y: Math.min(a.y, a.y + dy), w: Math.abs(dx), h: Math.abs(dy), rotation: 0 };
}

/** Where a line ends: Shift snaps it to steps of 45°. */
export function lineEnd(a: Pt, b: Pt, shift = false): Pt {
  if (!shift) return b;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const step = Math.PI / 4;
  const ang = Math.round(Math.atan2(b.y - a.y, b.x - a.x) / step) * step;
  return { x: a.x + Math.round(len * Math.cos(ang) * 1000) / 1000, y: a.y + Math.round(len * Math.sin(ang) * 1000) / 1000 };
}

/**
 * A line from a to b as a layer box: as long as the line, LINE_BOX tall, centred on the line's
 * middle and turned to its angle (layers rotate about their centre).
 */
export function lineBox(a: Pt, b: Pt, thickness = LINE_BOX): DrawBox {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2;
  const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  return { x: cx - len / 2, y: cy - thickness / 2, w: len, h: thickness, rotation: Math.round(deg * 10) / 10 };
}

/** A box scaled by s (screen to page pixels) and moved by an offset. */
export const scaleBox = (b: DrawBox, s: number, ox = 0, oy = 0): DrawBox => ({ x: (b.x - ox) * s, y: (b.y - oy) * s, w: b.w * s, h: b.h * s, rotation: b.rotation });

/** Keep a box inside an artboard (it may be no bigger than it), rounded to whole pixels. */
export function clampBox(b: DrawBox, art: { width: number; height: number }): DrawBox {
  const w = Math.max(1, Math.min(art.width, b.w));
  const h = Math.max(1, Math.min(art.height, b.h));
  // A turned line may reach past its box; keep its centre inside instead.
  const x = b.rotation ? b.x : Math.max(0, Math.min(art.width - w, b.x));
  const y = b.rotation ? b.y : Math.max(0, Math.min(art.height - h, b.y));
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), rotation: b.rotation };
}
