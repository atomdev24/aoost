import { describe, expect, it } from "vitest";
import type { Section } from "../schema";
import { groupLayers, groupOf, scaleBoxes, ungroupLayers, unionBox, wholeGroup } from "./groups";

const sec = () => ({ id: "s", kind: "canvas", style: {}, children: ["a", "b", "c", "d"].map((id) => ({ id, type: "Shape", content: {}, style: {} })) }) as unknown as Section;
const ids = (s: Section) => s.children.map((n) => n.id).join("");

describe("groups", () => {
  it("groups layers next to each other at the topmost one's place", () => {
    const g = groupLayers(sec(), ["a", "c"], "g1");
    expect(ids(g)).toBe("bacd");
    expect(g.children.filter((n) => n.group === "g1").map((n) => n.id)).toEqual(["a", "c"]);
    expect(groupOf(g, "a")).toEqual(["a", "c"]);
    expect(groupOf(g, "b")).toEqual(["b"]);
  });

  it("needs two layers, and ungroups the whole group", () => {
    expect(groupLayers(sec(), ["a"], "g1")).toEqual(sec());
    const g = groupLayers(sec(), ["a", "b", "c"], "g1");
    const u = ungroupLayers(g, ["b"]);
    expect(u.children.every((n) => !("group" in n))).toBe(true);
  });
});

describe("resizing a group as one", () => {
  it("keeps each layer's place and size in proportion to the group's box", () => {
    const boxes = { a: { x: 100, y: 100, w: 100, h: 50 }, b: { x: 250, y: 150, w: 50, h: 100 } };
    const from = unionBox(Object.values(boxes));
    expect(from).toEqual({ x: 100, y: 100, w: 200, h: 150 });
    const to = { x: 100, y: 100, w: 400, h: 300 };
    expect(scaleBoxes(boxes, from, to)).toEqual({ a: { x: 100, y: 100, w: 200, h: 100 }, b: { x: 400, y: 200, w: 100, h: 200 } });
    // moved and squashed: still lines up with the new box
    const moved = scaleBoxes(boxes, from, { x: 0, y: 0, w: 100, h: 150 });
    expect(unionBox(Object.values(moved))).toEqual({ x: 0, y: 0, w: 100, h: 150 });
  });

  it("knows when the picked layers are exactly one whole group", () => {
    const g = groupLayers(sec(), ["a", "c"], "g1");
    expect(wholeGroup(g, ["a", "c"])).toBe("g1");
    expect(wholeGroup(g, ["c", "a"])).toBe("g1");
    expect(wholeGroup(g, ["a"])).toBeNull();
    expect(wholeGroup(g, ["a", "b"])).toBeNull();
    expect(wholeGroup(g, ["a", "b", "c"])).toBeNull();
  });
});
