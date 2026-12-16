import { describe, expect, it } from "vitest";
import { cropOf, frameRatio, imgStyle, isPlain, panBy } from "./crop.js";

describe("journal picture crop", () => {
  it("fills in and clamps values", () => {
    expect(cropOf(undefined)).toEqual({ x: 50, y: 50, zoom: 1, shape: "photo", ar: 0 });
    expect(cropOf({ x: -5, y: 140, zoom: 9, shape: "oval", ar: "x" })).toEqual({ x: 0, y: 100, zoom: 4, shape: "photo", ar: 0 });
  });
  it("is plain (no change to the page) when centred at 100% in the photo's own shape", () => {
    expect(isPlain(undefined)).toBe(true);
    expect(isPlain({ x: 50, y: 50, zoom: 1, ar: 1.5 })).toBe(true);
    expect(isPlain({ zoom: 1.2 })).toBe(false);
    expect(isPlain({ shape: "square" })).toBe(false);
    expect(imgStyle({})).toBe("");
  });
  it("positions and zooms around the same point", () => {
    expect(imgStyle({ x: 20, y: 70 })).toBe("object-position:20% 70%");
    expect(imgStyle({ x: 20, y: 70, zoom: 2 })).toBe("object-position:20% 70%;transform:scale(2);transform-origin:20% 70%");
  });
  it("gives a frame shape only when the photo is cropped", () => {
    expect(frameRatio({})).toBe(0);
    expect(frameRatio({ shape: "square" })).toBe(1);
    expect(frameRatio({ shape: "tall" })).toBe(0.8);
    expect(frameRatio({ zoom: 2 })).toBe(0); // its own shape, but not known
    expect(frameRatio({ zoom: 2, ar: 1.5 })).toBe(1.5);
  });
  it("pans with the pointer and stops at the picture's edges", () => {
    // a 200×100 picture in a 100×100 frame: 100 px to spare across, none down
    const box = { w: 100, h: 100 }, nat = { w: 200, h: 100 };
    expect(panBy({}, 25, 40, box, nat)).toEqual({ x: 25, y: 50 }); // dragged right: shows more of the left
    expect(panBy({}, -500, 0, box, nat)).toEqual({ x: 100, y: 50 });
    // zoomed 2×: 300 px to spare across, 100 down
    expect(panBy({ zoom: 2 }, 30, -10, box, nat)).toEqual({ x: 40, y: 60 });
  });
});
