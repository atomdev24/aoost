import { describe, expect, it } from "vitest";
import { buildGeometry, fitGeometry, FORMS, fromPreset, MAX_HOLES, MAX_POINTS, MAX_SEGS, newShapeId, PRESETS, rng, shapesToFile, validateShapes } from "./shapes";

describe("shapes", () => {
  it("the same seed always gives the same shape", () => {
    const r = fromPreset(0, 1234);
    expect(buildGeometry(r)).toEqual(buildGeometry(r));
    expect(buildGeometry(r)).not.toEqual(buildGeometry({ ...r, seed: 1235 }));
    const a = rng(5);
    const b = rng(5);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("every form stays inside the shader's limits at the most parts and holes", () => {
    for (const form of FORMS)
      for (const seed of [1, 99, 2024, 777777]) {
        const g = buildGeometry({ form, seed, parts: 1, spread: 1, thickness: 1, holes: 1 });
        expect(g.segs.length).toBeGreaterThan(0);
        expect(g.segs.length).toBeLessThanOrEqual(MAX_SEGS);
        expect(g.holes.length).toBeLessThanOrEqual(MAX_HOLES);
        expect(g.points.length).toBeLessThanOrEqual(MAX_POINTS);
        for (const s of g.segs) expect([s.ax, s.ay, s.bx, s.by, s.ra, s.rb].every(Number.isFinite)).toBe(true);
      }
  });

  it("fitting centres the shape inside the picture", () => {
    const g = fitGeometry(buildGeometry({ form: "blobs", seed: 3, parts: 0.5, spread: 1, thickness: 0.5, holes: 0 }), "blobs", 1, 1.25);
    const xs = g.segs.flatMap((s) => [s.ax - s.ra, s.ax + s.ra, s.bx - s.rb, s.bx + s.rb]);
    const ys = g.segs.flatMap((s) => [s.ay - s.ra, s.ay + s.ra, s.by - s.rb, s.by + s.rb]);
    expect(Math.max(...xs)).toBeLessThanOrEqual(1);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(-1);
    expect(Math.max(...ys)).toBeLessThanOrEqual(1.25);
    expect(Math.abs(Math.max(...xs) + Math.min(...xs))).toBeLessThan(1e-9);
  });

  it("presets are valid shapes and the file round-trips", () => {
    const doc = { shapes: PRESETS.map((_, i) => fromPreset(i, i + 1, `shape-${i + 1}`, `Shape ${i + 1}`)) };
    const r = validateShapes(JSON.parse(shapesToFile(doc)));
    expect(r.ok).toBe(true);
    expect(newShapeId(doc)).toBe(`shape-${PRESETS.length + 1}`);
  });

  it("refuses repeated ids and out-of-range values", () => {
    const s = fromPreset(0, 1, "a", "A");
    expect(validateShapes({ shapes: [s, s] }).ok).toBe(false);
    expect(validateShapes({ shapes: [{ ...s, melt: 2 }] }).ok).toBe(false);
    expect(validateShapes({ shapes: [{ ...s, colors: { ...s.colors, bg: "red" } }] }).ok).toBe(false);
  });
});
