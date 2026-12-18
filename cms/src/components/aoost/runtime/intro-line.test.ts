import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS runtime module
import { fallAt, L, spreadAt } from "./intro-line.js";

describe("falling-line opening", () => {
  it("runs in order: fall, land, spread, hold, open, settle, in about four seconds", () => {
    const order = [L.fall, L.land, L.spread, L.full, L.open, L.settle, L.end];
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(L.end).toBeLessThanOrEqual(4.5);
  });
  it("falls like a drop (slow at first, fastest as it lands) and lands exactly at the point", () => {
    expect(fallAt(L.fall)).toBe(0);
    expect(fallAt(L.land)).toBe(1);
    const mid = (L.fall + L.land) / 2;
    expect(fallAt(mid)).toBeLessThan(0.5);
    expect(fallAt(L.land) - fallAt(L.land - 0.1)).toBeGreaterThan(fallAt(L.fall + 0.1) - fallAt(L.fall));
  });
  it("spreads fast, then slows, reaching both edges before it opens", () => {
    expect(spreadAt(L.spread)).toBe(0);
    expect(spreadAt((L.spread + L.full) / 2)).toBeGreaterThan(0.9);
    expect(spreadAt(L.full)).toBe(1);
    expect(L.full).toBeLessThan(L.open);
  });
});
