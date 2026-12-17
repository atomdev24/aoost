import { z } from "zod";

/**
 * Shapes (EDITOR-SHAPES.md): a procedural organic shape generator for cover and magazine art.
 * A shape is a small recipe (form, seed, a few numbers, colours, effects), never a picture: the
 * studio draws it with WebGL (editor/shapes/), and "Add to media" turns it into a picture for any
 * page. Kept in its own file, content/shapes.json, saved and published apart from the site.
 */
export const SHAPES_FILE = "content/shapes.json";

export const FORMS = ["blobs", "branches", "splash", "stems", "ring", "cells"] as const;
export type Form = (typeof FORMS)[number];
export const FORM_NAMES: Record<Form, string> = { blobs: "Blobs", branches: "Branches", splash: "Splash", stems: "Stems", ring: "Ring", cells: "Cells" };

export const FINISHES = ["soft", "glow", "stipple", "halftone", "flat", "contour"] as const;
export type Finish = (typeof FINISHES)[number];
export const FINISH_NAMES: Record<Finish, string> = { soft: "Soft 3D", glow: "Glow", stipple: "Stipple", halftone: "Halftone", flat: "Flat", contour: "Contour" };

export const ASPECTS = ["4:5", "1:1", "3:4", "2:3", "9:16", "16:9"] as const;
export type Aspect = (typeof ASPECTS)[number];
export const aspectRatio = (a: Aspect) => {
  const [w, h] = a.split(":").map(Number) as [number, number];
  return w / h;
};

const Unit = z.number().min(0).max(1);
const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "A colour like #1a2b3c");

export const ShapeColors = z.object({
  /** Behind the shape. */
  bg: Hex,
  /** The shape's main colour (its lit side for Soft 3D; the ink for Stipple and Halftone). */
  a: Hex,
  /** Highlight, or the far end of the gradient. */
  b: Hex,
  /** Shadow, or the deep end. */
  c: Hex,
  /** Veins and accents. */
  accent: Hex,
});
export type ShapeColors = z.infer<typeof ShapeColors>;

/** Everything is 0–1 so the controls are all the same kind of slider. 0 = off. */
export const ShapeEffects = z.object({
  warp: Unit,
  warpSize: Unit,
  twirl: Unit,
  ripple: Unit,
  veins: Unit,
  veinSize: Unit,
  grain: Unit,
  shadow: Unit,
  split: Unit,
  soften: Unit,
  paper: Unit,
});
export type ShapeEffects = z.infer<typeof ShapeEffects>;

export const ShapeRecipe = z.object({
  id: z.string().regex(/^[\w-]{1,40}$/),
  name: z.string().min(1, "A name").max(80),
  form: z.enum(FORMS),
  seed: z.number().int().min(0).max(2 ** 31),
  /** How many parts: lobes, arms, stems, cells. */
  parts: Unit,
  /** How far the parts reach from the middle. */
  spread: Unit,
  /** How much the parts melt into each other. */
  melt: Unit,
  /** How thick the parts are. */
  thickness: Unit,
  /** Holes cut through. */
  holes: Unit,
  /** Mirror copies around the middle: 0 (none), 2–8. */
  symmetry: z.number().int().min(0).max(8),
  rotate: z.number().min(-180).max(180),
  size: z.number().min(0.4).max(1.6),
  finish: z.enum(FINISHES),
  colors: ShapeColors,
  /** Where the light comes from (degrees, 0 = from the right, 90 = from above). */
  light: z.number().min(0).max(360),
  /** How deep the shape looks. */
  depth: Unit,
  /** Stipple and halftone dot size. */
  dot: Unit,
  effects: ShapeEffects,
  aspect: z.enum(ASPECTS),
  /** Export with no background (PNG with transparency). */
  clear: z.boolean().optional(),
  /** The last picture made from it with "Add to media". */
  image: z.string().max(2000).optional(),
});
export type ShapeRecipe = z.infer<typeof ShapeRecipe>;

export const ShapesDoc = z.object({ shapes: z.array(ShapeRecipe).max(200) });
export type ShapesDoc = z.infer<typeof ShapesDoc>;

export type ShapesIssue = { path: string; message: string };

export function validateShapes(input: unknown): { ok: true; doc: ShapesDoc } | { ok: false; issues: ShapesIssue[] } {
  const parsed = ShapesDoc.safeParse(input);
  if (!parsed.success) return { ok: false, issues: parsed.error.issues.slice(0, 20).map((i) => ({ path: i.path.join("."), message: i.message })) };
  const ids = new Set<string>();
  for (const s of parsed.data.shapes) {
    if (ids.has(s.id)) return { ok: false, issues: [{ path: "shapes", message: `Two shapes share the id ${s.id}.` }] };
    ids.add(s.id);
  }
  return { ok: true, doc: parsed.data };
}

export const shapesToFile = (doc: ShapesDoc) => JSON.stringify(doc, null, 2) + "\n";
export const starterShapes = (): ShapesDoc => ({ shapes: [] });

/* ---------------------------------------------------------------- palettes and starting points */

export type Palette = { name: string; colors: ShapeColors };
/** Taken from the references Alex shared (17 Dec 2026) and the site's own colours. */
export const PALETTES: Palette[] = [
  { name: "Ink on paper", colors: { bg: "#f4f2ec", a: "#1b1b1b", b: "#bdbab2", c: "#050505", accent: "#ff2d95" } },
  { name: "Deep blue", colors: { bg: "#e4e0da", a: "#0f5ee8", b: "#fff1c2", c: "#2a0614", accent: "#7ee0c3" } },
  { name: "Jade", colors: { bg: "#f3f4f1", a: "#1f6f5c", b: "#e5df8a", c: "#0b2e27", accent: "#9fd4e4" } },
  { name: "Coral net", colors: { bg: "#a9cff7", a: "#f4f1e6", b: "#ffffff", c: "#c9ccc4", accent: "#ff2a12" } },
  { name: "Night", colors: { bg: "#141516", a: "#eceae4", b: "#ffffff", c: "#3a3b3d", accent: "#2236f2" } },
  { name: "Moss", colors: { bg: "#0e1a15", a: "#8fc9a8", b: "#e9fff4", c: "#244636", accent: "#ff8a5c" } },
  { name: "aoost", colors: { bg: "#141516", a: "#2236f2", b: "#ff2d95", c: "#07081f", accent: "#ffffff" } },
  { name: "Bone", colors: { bg: "#f8f6ee", a: "#4b4a40", b: "#d8d5c4", c: "#16160f", accent: "#c2a46a" } },
];

const EFFECTS_OFF: ShapeEffects = { warp: 0, warpSize: 0.4, twirl: 0, ripple: 0, veins: 0, veinSize: 0.5, grain: 0, shadow: 0, split: 0, soften: 0, paper: 0 };

type Start = Omit<ShapeRecipe, "id" | "name" | "seed">;
const base: Start = {
  form: "blobs",
  parts: 0.5,
  spread: 0.5,
  melt: 0.6,
  thickness: 0.5,
  holes: 0,
  symmetry: 0,
  rotate: 0,
  size: 1,
  finish: "soft",
  colors: PALETTES[1]!.colors,
  light: 120,
  depth: 0.6,
  dot: 0.35,
  effects: EFFECTS_OFF,
  aspect: "4:5",
};

/** Starting points, one per reference: pick one, then shuffle and tune. */
export const PRESETS: { name: string; recipe: Start }[] = [
  { name: "Blue stems", recipe: { ...base, form: "stems", parts: 0.55, finish: "glow", colors: PALETTES[1]!.colors, melt: 0.35, thickness: 0.6, effects: { ...EFFECTS_OFF, warp: 0.12, warpSize: 0.2, grain: 0.15 } } },
  { name: "Stipple bone", recipe: { ...base, form: "blobs", parts: 0.7, spread: 0.7, melt: 0.45, holes: 0.3, finish: "stipple", colors: PALETTES[0]!.colors, depth: 0.8, effects: { ...EFFECTS_OFF, warp: 0.35, shadow: 0.6, paper: 0.5 } } },
  { name: "Ink splash", recipe: { ...base, form: "splash", parts: 0.6, spread: 0.75, melt: 0.5, thickness: 0.35, finish: "flat", colors: PALETTES[0]!.colors, effects: { ...EFFECTS_OFF, warp: 0.5, warpSize: 0.55, grain: 0.25, paper: 0.4 } } },
  { name: "Jade cactus", recipe: { ...base, form: "stems", parts: 0.3, spread: 0.6, melt: 0.7, thickness: 0.75, finish: "glow", colors: PALETTES[2]!.colors, effects: { ...EFFECTS_OFF, warp: 0.3, soften: 0.4, grain: 0.2 } } },
  { name: "Coral net", recipe: { ...base, form: "blobs", parts: 0.35, spread: 0.65, melt: 0.8, thickness: 0.7, finish: "stipple", dot: 0.2, colors: PALETTES[3]!.colors, effects: { ...EFFECTS_OFF, veins: 0.75, veinSize: 0.6, warp: 0.2 } } },
  { name: "Molecule", recipe: { ...base, form: "branches", parts: 0.55, spread: 0.7, melt: 0.55, thickness: 0.3, holes: 0.1, symmetry: 0, finish: "soft", colors: { ...PALETTES[7]!.colors, bg: "#f8f7ec" }, depth: 0.75, effects: { ...EFFECTS_OFF, grain: 0.35 } } },
  { name: "Cell circle", recipe: { ...base, form: "cells", parts: 0.6, spread: 0.5, melt: 0.5, thickness: 0.35, holes: 0.4, finish: "flat", aspect: "1:1", colors: { bg: "#111111", a: "#ecebe6", b: "#ffffff", c: "#111111", accent: "#111111" }, effects: { ...EFFECTS_OFF, grain: 0.5, paper: 0.6 } } },
  { name: "Broken ring", recipe: { ...base, form: "ring", parts: 0.6, spread: 0.6, melt: 0.5, thickness: 0.4, finish: "stipple", aspect: "1:1", colors: PALETTES[0]!.colors, depth: 0.8, effects: { ...EFFECTS_OFF, warp: 0.3, shadow: 0.7, paper: 0.4 } } },
];

export function newShapeId(doc: ShapesDoc): string {
  const taken = new Set(doc.shapes.map((s) => s.id));
  for (let n = doc.shapes.length + 1; ; n++) {
    const id = `shape-${n}`;
    if (!taken.has(id)) return id;
  }
}

export const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

export function fromPreset(i: number, seed: number, id = "draft", name = "Untitled"): ShapeRecipe {
  const p = PRESETS[i] ?? PRESETS[0]!;
  return { ...structuredCloneish(p.recipe), id, name, seed };
}

const structuredCloneish = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/* ---------------------------------------------------------------- geometry */

/**
 * mulberry32: a tiny seeded random, so a seed always gives the same shape (in the editor, in an
 * export, on another computer).
 */
export function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A tapered capsule from (ax, ay) to (bx, by), radius ra at a and rb at b. A circle when a = b. */
export type Seg = { ax: number; ay: number; bx: number; by: number; ra: number; rb: number };
export type Hole = { x: number; y: number; r: number };
export type Geometry = { segs: Seg[]; holes: Hole[]; points: { x: number; y: number }[]; cells: boolean };

export const MAX_SEGS = 64;
export const MAX_HOLES = 16;
export const MAX_POINTS = 40;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const circle = (x: number, y: number, r: number): Seg => ({ ax: x, ay: y, bx: x, by: y, ra: r, rb: r });

/**
 * The parts a recipe is made of, in shape space: the middle at 0,0, ±1 the half of the picture's
 * shorter side. The shader melts them together (smooth union), cuts the holes and adds the effects.
 */
export function buildGeometry(r: Pick<ShapeRecipe, "form" | "seed" | "parts" | "spread" | "thickness" | "holes">): Geometry {
  const rand = rng(r.seed * 7919 + FORMS.indexOf(r.form) * 104729);
  const between = (a: number, b: number) => lerp(a, b, rand());
  const segs: Seg[] = [];
  const holes: Hole[] = [];
  const points: { x: number; y: number }[] = [];
  const reach = lerp(0.35, 0.8, r.spread);
  const thick = lerp(0.35, 1.6, r.thickness);

  switch (r.form) {
    case "blobs": {
      // A cluster grown by a wandering walk: lobes of mixed sizes, a few bridges between them.
      const n = Math.round(lerp(4, 22, r.parts));
      let x = 0;
      let y = 0;
      const placed: { x: number; y: number; r: number }[] = [];
      for (let i = 0; i < n; i++) {
        const rad = between(0.07, 0.2) * thick * lerp(1.3, 0.75, r.parts);
        if (i > 0) {
          const from = placed[Math.floor(rand() * placed.length)]!;
          const a = rand() * Math.PI * 2;
          const step = (from.r + rad) * between(0.6, 1.25) * lerp(0.8, 1.6, r.spread);
          x = from.x + Math.cos(a) * step;
          y = from.y + Math.sin(a) * step;
          // keep it inside the reach
          const d = Math.hypot(x, y);
          if (d > reach) {
            x *= reach / d;
            y *= reach / d;
          }
          if (rand() < 0.35) segs.push({ ax: from.x, ay: from.y, bx: x, by: y, ra: from.r * 0.55, rb: rad * 0.55 });
        }
        placed.push({ x, y, r: rad });
        segs.push(circle(x, y, rad));
      }
      break;
    }
    case "branches": {
      // A hub with arms that fork and end in bulbs; some tips join their neighbours (loops).
      const arms = Math.round(lerp(3, 9, r.parts));
      const hub = 0.11 * thick;
      segs.push(circle(0, 0, hub));
      const tips: { x: number; y: number; a: number }[] = [];
      const grow = (x: number, y: number, a: number, len: number, w: number, depth: number) => {
        let px = x;
        let py = y;
        let ang = a;
        const steps = 2 + Math.floor(rand() * 2);
        for (let s = 0; s < steps; s++) {
          ang += between(-0.5, 0.5);
          const nx = px + Math.cos(ang) * (len / steps);
          const ny = py + Math.sin(ang) * (len / steps);
          const w2 = w * between(0.7, 0.95);
          segs.push({ ax: px, ay: py, bx: nx, by: ny, ra: w, rb: w2 });
          px = nx;
          py = ny;
          w = w2;
        }
        if (depth < 2 && rand() < 0.45) {
          grow(px, py, ang + between(0.4, 0.9), len * 0.55, w * 0.85, depth + 1);
          grow(px, py, ang - between(0.4, 0.9), len * 0.55, w * 0.85, depth + 1);
        } else {
          segs.push(circle(px, py, w * between(1.6, 2.6)));
          tips.push({ x: px, y: py, a: ang });
        }
      };
      for (let i = 0; i < arms; i++) {
        const a = (i / arms) * Math.PI * 2 + between(-0.3, 0.3);
        grow(Math.cos(a) * hub * 0.6, Math.sin(a) * hub * 0.6, a, reach * between(0.75, 1.05), 0.032 * thick, 0);
      }
      tips.sort((p, q) => Math.atan2(p.y, p.x) - Math.atan2(q.y, q.x));
      for (let i = 0; i < tips.length; i++) {
        if (rand() > 0.3) continue;
        const p = tips[i]!;
        const q = tips[(i + 1) % tips.length]!;
        const mx = (p.x + q.x) * 0.42;
        const my = (p.y + q.y) * 0.42;
        segs.push({ ax: p.x, ay: p.y, bx: mx, by: my, ra: 0.022 * thick, rb: 0.026 * thick });
        segs.push({ ax: mx, ay: my, bx: q.x, by: q.y, ra: 0.026 * thick, rb: 0.022 * thick });
      }
      // A clear ring in the hub, like the references' molecules.
      if (r.holes > 0.05) holes.push({ x: 0, y: 0, r: hub * 0.6 });
      break;
    }
    case "splash": {
      // A heavy middle, tendrils that wander off it, and loose drops.
      const core = Math.round(lerp(3, 7, r.parts));
      for (let i = 0; i < core; i++) segs.push(circle(between(-0.15, 0.15), between(-0.12, 0.12), between(0.08, 0.16) * thick));
      const arms = Math.round(lerp(4, 11, r.parts));
      for (let i = 0; i < arms; i++) {
        let a = rand() * Math.PI * 2;
        let x = Math.cos(a) * 0.08;
        let y = Math.sin(a) * 0.08;
        let w = between(0.04, 0.075) * thick;
        const len = reach * between(0.5, 1.15);
        const steps = 3 + Math.floor(rand() * 3);
        for (let s = 0; s < steps; s++) {
          a += between(-0.7, 0.7);
          const nx = x + Math.cos(a) * (len / steps);
          const ny = y + Math.sin(a) * (len / steps);
          const w2 = w * between(0.55, 1.05);
          segs.push({ ax: x, ay: y, bx: nx, by: ny, ra: w, rb: w2 });
          x = nx;
          y = ny;
          w = w2;
        }
        if (rand() < 0.5) segs.push(circle(x, y, w * between(1.2, 2)));
      }
      const drops = Math.round(lerp(2, 9, r.parts));
      for (let i = 0; i < drops; i++) {
        const a = rand() * Math.PI * 2;
        const d = reach * between(0.35, 0.9);
        segs.push(circle(Math.cos(a) * d, Math.sin(a) * d, between(0.012, 0.035) * thick));
      }
      break;
    }
    case "stems": {
      // Columns rising from below, bending a little, each with a swollen top.
      const n = Math.round(lerp(2, 10, r.parts));
      const width = reach * 1.3;
      for (let i = 0; i < n; i++) {
        const x0 = (n === 1 ? 0 : lerp(-width / 2, width / 2, i / (n - 1))) + between(-0.06, 0.06);
        const top = between(-0.85, -0.25) * lerp(0.7, 1.1, r.spread);
        let w = between(0.06, 0.1) * thick * lerp(1.3, 0.8, r.parts);
        let px = x0;
        let py = 1.15;
        const steps = 3;
        for (let s = 1; s <= steps; s++) {
          const ny = lerp(1.15, top, s / steps);
          const nx = x0 + between(-0.09, 0.09) * s;
          const w2 = w * between(0.8, 1.15);
          segs.push({ ax: px, ay: py, bx: nx, by: ny, ra: w, rb: w2 });
          px = nx;
          py = ny;
          w = w2;
        }
        segs.push(circle(px + between(-0.03, 0.03), py, w * between(1.25, 1.8)));
        if (rand() < 0.3) segs.push(circle(px + between(-0.12, 0.12), py + between(0.05, 0.2), w * between(0.7, 1.1)));
      }
      break;
    }
    case "ring": {
      // Lumps strung round a circle with a gap or two, like a cast ring.
      const n = Math.round(lerp(10, 26, r.parts));
      const R = reach * 0.8;
      const gapAt = rand() * Math.PI * 2;
      const gap = between(0.15, 0.6) * (r.spread > 0.5 ? 1 : 0.4);
      let prev: { x: number; y: number; w: number } | null = null;
      for (let i = 0; i <= n; i++) {
        const a = gapAt + gap / 2 + (i / n) * (Math.PI * 2 - gap);
        const rr = R * between(0.92, 1.08);
        const x = Math.cos(a) * rr;
        const y = Math.sin(a) * rr;
        const w = between(0.035, 0.08) * thick;
        if (prev) segs.push({ ax: prev.x, ay: prev.y, bx: x, by: y, ra: prev.w, rb: w });
        if (rand() < 0.3) segs.push(circle(x * between(0.94, 1.06), y * between(0.94, 1.06), w * between(1.1, 1.6)));
        prev = { x, y, w };
      }
      break;
    }
    case "cells": {
      // Stones packed in a disc; the shader cuts the cracks between them (Voronoi).
      const n = Math.round(lerp(8, MAX_POINTS, r.parts));
      const R = reach * 1.05;
      for (let i = 0; i < n; i++) {
        // Spread evenly-ish over the disc (sunflower), then jitter.
        const t = (i + 0.5) / n;
        const a = i * 2.39996 + between(-0.4, 0.4);
        const d = Math.sqrt(t) * R * between(0.85, 1.05);
        points.push({ x: Math.cos(a) * d, y: Math.sin(a) * d });
      }
      segs.push(circle(0, 0, R));
      break;
    }
  }

  const holeCount = Math.round(r.holes * MAX_HOLES * 0.6);
  for (let i = 0; i < holeCount && holes.length < MAX_HOLES; i++) {
    // Holes sit on the shape: near the middle of a random part.
    const s = segs[Math.floor(rand() * segs.length)];
    if (!s) break;
    const t = rand();
    if (r.form === "cells") {
      // Small round knots between the stones.
      const p = points[Math.floor(rand() * points.length)]!;
      holes.push({ x: p.x + between(-0.08, 0.08), y: p.y + between(-0.08, 0.08), r: between(0.015, 0.06) * thick });
      continue;
    }
    holes.push({ x: lerp(s.ax, s.bx, t) + between(-0.02, 0.02), y: lerp(s.ay, s.by, t) + between(-0.02, 0.02), r: Math.min(s.ra, s.rb) * between(0.25, 0.6) });
  }

  return { segs: segs.slice(0, MAX_SEGS), holes: holes.slice(0, MAX_HOLES), points: points.slice(0, MAX_POINTS), cells: r.form === "cells" };
}

/**
 * Centre a shape in the picture and scale it to fill `fill` of it, whatever the seed made: frame
 * half-sizes in shape units (a 4:5 picture is 1 × 1.25). Stems keep running off the bottom edge.
 */
export function fitGeometry(g: Geometry, form: Form, halfW: number, halfH: number, fill = 0.82): Geometry {
  if (!g.segs.length) return g;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of g.segs) {
    x0 = Math.min(x0, s.ax - s.ra, s.bx - s.rb);
    x1 = Math.max(x1, s.ax + s.ra, s.bx + s.rb);
    y0 = Math.min(y0, s.ay - s.ra, s.by - s.rb);
    y1 = Math.max(y1, s.ay + s.ra, s.by + s.rb);
  }
  const stems = form === "stems";
  if (stems) y1 = Math.min(y1, 1);
  const k = Math.min((halfW * 2 * fill) / Math.max(x1 - x0, 1e-3), (halfH * 2 * fill) / Math.max(y1 - y0, 1e-3), 2.5);
  const cx = (x0 + x1) / 2;
  const cy = stems ? y1 - halfH / k : (y0 + y1) / 2;
  const mx = (x: number) => (x - cx) * k;
  const my = (y: number) => (y - cy) * k;
  return {
    ...g,
    segs: g.segs.map((s) => ({ ax: mx(s.ax), ay: my(s.ay), bx: mx(s.bx), by: my(s.by), ra: s.ra * k, rb: s.rb * k })),
    holes: g.holes.map((h) => ({ x: mx(h.x), y: my(h.y), r: h.r * k })),
    points: g.points.map((p) => ({ x: mx(p.x), y: my(p.y) })),
  };
}
