import { describe, expect, it } from "vitest";
import { autoSlots, frameKey, slotsFor } from "./pic-frames";

describe("automatic picture slots", () => {
  it("finds pictures at the top, in lists and in nested items, with the frame kept beside each field", () => {
    const f = { base: { fit: "free" as const, focalX: 20, focalY: 30, zoom: 1.5, panX: 0, panY: 0 } };
    const slots = autoSlots({ image: "/art/a.webp", imageFrame: f, title: "Hi", cards: [{ image: "/media/b.jpg?v=2" }, { text: "no picture" }], note: { logo: "https://x.test/l.png" } });
    expect(slots.map((s) => [s.path, s.key, s.selector])).toEqual([
      [[], "imageFrame", '[data-pic="image"]'],
      [["cards", 0], "imageFrame", '[data-pic="cards.0.image"]'],
      [["note"], "logoFrame", '[data-pic="note.logo"]'],
    ]);
    expect(slots[0]!.frame).toBe(f);
    expect(slots[0]!.label).toBe("Image");
    expect(slots[1]!.label).toBe("Image, item 1");
  });
  it("ignores text, links and the frames themselves", () => {
    expect(autoSlots({ url: "https://aerobotics.com/pricing", text: "photo.jpg is great", imageFrame: { base: {} } })).toEqual([]);
  });
  it("keeps several pictures on one item apart", () => {
    expect(autoSlots({ quotes: [{ photo: "/art/p.webp", logo: "/art/l.webp" }] }).map((s) => s.key)).toEqual([frameKey("photo"), frameKey("logo")]);
  });
  it("only for blocks that opt in, and a block's own list wins", () => {
    expect(slotsFor({}, { image: "/art/a.webp" })).toEqual([]);
    expect(slotsFor({ autoFrames: true }, { image: "/art/a.webp" })).toHaveLength(1);
    expect(slotsFor({ autoFrames: true, frames: () => [] }, { image: "/art/a.webp" })).toEqual([]);
  });
});
