import { describe, expect, it } from "vitest";
import type { Section } from "../schema";
import { groupLayers, groupOf, ungroupLayers } from "./groups";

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
