import { describe, expect, it } from "vitest";
import { popoverPlace } from "./Popover";

const view = { w: 1280, h: 600 };

describe("popover placement", () => {
  it("opens to the left of a row in the side panel", () => {
    expect(popoverPlace({ x: 1000, y: 100, w: 200, h: 30 }, { w: 260, h: 300 }, "left", view)).toMatchObject({ left: 732, top: 100 });
  });
  it("moves up when it would run off the bottom", () => {
    const p = popoverPlace({ x: 1000, y: 500, w: 200, h: 30 }, { w: 260, h: 300 }, "left", view);
    expect(p.top + 300).toBe(view.h - 8);
  });
  it("is never taller than the window and starts at the top margin when it would be", () => {
    const p = popoverPlace({ x: 1000, y: 500, w: 200, h: 30 }, { w: 260, h: 900 }, "left", view);
    expect(p).toMatchObject({ top: 8, maxHeight: view.h - 16 });
  });
  it("stays inside the window sideways", () => {
    expect(popoverPlace({ x: 20, y: 10 }, { w: 260, h: 100 }, "left", view).left).toBe(8);
    expect(popoverPlace({ x: 1200, y: 10, w: 40, h: 20 }, { w: 260, h: 100 }, "below", view)).toMatchObject({ left: 1012, origin: "top right" });
  });
});
