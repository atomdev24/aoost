import { describe, expect, it } from "vitest";
import { needsSizes, phoneVariant, sizedImage } from "./media";

describe("phoneVariant", () => {
  it("picks the 960 px copy when there is one", () => {
    expect(phoneVariant("/art/shadow-window-sun.webp")).toBe("/art/shadow-window-sun.960.webp");
    expect(phoneVariant("/media/2026/a.jpg")).toBe("/media/2026/a.jpg?w=960");
    expect(phoneVariant("/art/x.960.webp")).toBe("/art/x.960.webp");
    expect(phoneVariant("/art/logo.svg")).toBe("/art/logo.svg");
    expect(phoneVariant("https://x.com/a.jpg")).toBe("https://x.com/a.jpg");
  });
});

describe("needsSizes", () => {
  it("is satisfied when a big picture has every size", () => {
    expect(needsSizes(4000, [480, 960, 1600, 2400])).toBe(false);
  });
  it("wants the own-width copy a picture narrower than a size gets", () => {
    expect(needsSizes(867, [480])).toBe(true);
    expect(needsSizes(867, [480, 960])).toBe(false);
    expect(needsSizes(300, [])).toBe(true);
  });
  it("wants copies when there are none, even with no known width", () => {
    expect(needsSizes(undefined, [])).toBe(true);
    expect(needsSizes(undefined, [480, 960, 1600, 2400])).toBe(false);
  });
});

describe("sizedImage", () => {
  it("matches the site script's choice (runtime/sources.js sized)", () => {
    expect(sizedImage("/media/2026/cover-ab12.png", 1600)).toBe("/media/2026/cover-ab12.png?w=1600");
    expect(sizedImage("/media/2026/cover-ab12.png", 1200)).toBe("/media/2026/cover-ab12.png?w=1600");
    expect(sizedImage("/art/j-star1.jpg", 1600)).toBe("/art/j-star1.1600.webp");
    expect(sizedImage("/art/sticker.gif", 1600)).toBe("/art/sticker.gif");
  });
});
