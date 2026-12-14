import { describe, expect, it } from "vitest";
import { panClear } from "./viewport";
describe("panClear", () => {
  const v = { zoom: 1, x: 0, y: 0 };
  it("slides a block out from under the inspector, sideways only", () => {
    expect(panClear(v, { x: 900, y: 50, w: 200, h: 100 }, 1200, 0, 300)).toEqual({ zoom: 1, x: -224, y: 0 });
  });
  it("leaves a clear block, and one too wide to clear, alone", () => {
    expect(panClear(v, { x: 100, y: 50, w: 200, h: 100 }, 1200, 0, 300)).toBe(v);
    expect(panClear(v, { x: 0, y: 0, w: 1000, h: 100 }, 1200, 0, 300)).toBe(v);
  });
  it("clears a left panel too", () => expect(panClear(v, { x: 10, y: 0, w: 100, h: 50 }, 1200, 260, 300).x).toBe(274));
});
