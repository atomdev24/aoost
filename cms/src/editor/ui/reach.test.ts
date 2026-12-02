import { describe, expect, it } from "vitest";
import { EDGE, inwardPoint, isDragPick } from "./reach";

describe("reach", () => {
  it("a release is a pick after a drag or a long press, not after a plain click", () => {
    expect(isDragPick({ x: 10, y: 10, t: 0 }, { x: 12, y: 11, t: 90 })).toBe(false);
    expect(isDragPick({ x: 10, y: 10, t: 0 }, { x: 10, y: 40, t: 90 })).toBe(true);
    expect(isDragPick({ x: 10, y: 10, t: 0 }, { x: 10, y: 10, t: 400 })).toBe(true);
  });
  it("a press in the edge strip looks inwards for a bar's button", () => {
    expect(inwardPoint(500, 2, 1440, 900)).toEqual({ x: 500, y: 24 });
    expect(inwardPoint(1, 300, 1440, 900)).toEqual({ x: 24, y: 300 });
    expect(inwardPoint(1300, 899, 1440, 900)).toEqual({ x: 1300, y: 876 });
    expect(inwardPoint(500, EDGE + 1, 1440, 900)).toBeNull();
  });
});
