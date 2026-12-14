import { describe, expect, it } from "vitest";
import { clampBox, dragBox, isClick, lineBox, lineEnd, scaleBox } from "./draw-geometry";

describe("drawing geometry", () => {
  it("drags out a box in any direction", () => {
    expect(dragBox({ x: 10, y: 10 }, { x: 110, y: 60 })).toEqual({ x: 10, y: 10, w: 100, h: 50, rotation: 0 });
    expect(dragBox({ x: 110, y: 60 }, { x: 10, y: 10 })).toEqual({ x: 10, y: 10, w: 100, h: 50, rotation: 0 });
  });
  it("Shift makes it square, Alt draws from the middle", () => {
    expect(dragBox({ x: 0, y: 0 }, { x: 100, y: 40 }, { shift: true })).toMatchObject({ w: 100, h: 100 });
    expect(dragBox({ x: 0, y: 0 }, { x: -30, y: 80 }, { shift: true })).toMatchObject({ x: -80, y: 0, w: 80, h: 80 });
    expect(dragBox({ x: 50, y: 50 }, { x: 70, y: 60 }, { alt: true })).toEqual({ x: 30, y: 40, w: 40, h: 20, rotation: 0 });
  });
  it("a press that barely moves is a click", () => {
    expect(isClick({ x: 0, y: 0 }, { x: 2, y: 2 })).toBe(true);
    expect(isClick({ x: 0, y: 0 }, { x: 6, y: 0 })).toBe(false);
  });
  it("a line is a turned box centred on its middle; Shift snaps it to 45°", () => {
    expect(lineBox({ x: 0, y: 0 }, { x: 100, y: 0 })).toEqual({ x: 0, y: -6, w: 100, h: 12, rotation: 0 });
    const d = lineBox({ x: 0, y: 0 }, { x: 0, y: 100 });
    expect(d).toMatchObject({ x: -50, y: 44, w: 100, rotation: 90 });
    const snapped = lineEnd({ x: 0, y: 0 }, { x: 100, y: 90 }, true);
    expect(Math.round(snapped.x)).toBe(Math.round(snapped.y));
  });
  it("converts screen pixels to the artboard and keeps the box inside it", () => {
    expect(scaleBox({ x: 120, y: 60, w: 50, h: 25, rotation: 0 }, 2, 100, 50)).toEqual({ x: 40, y: 20, w: 100, h: 50, rotation: 0 });
    expect(clampBox({ x: 1400, y: -20, w: 200, h: 100.4, rotation: 0 }, { width: 1440, height: 600 })).toEqual({ x: 1240, y: 0, w: 200, h: 100, rotation: 0 });
    expect(clampBox({ x: 2000, y: 10, w: 5000, h: 10, rotation: 0 }, { width: 1440, height: 600 }).w).toBe(1440);
  });
});
