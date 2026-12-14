import { describe, expect, it } from "vitest";
import { renderNode } from "../test-utils";
import { Shape, SHAPE_KINDS } from "./Shape";

describe("Shape", () => {
  it("draws every kind", () => {
    for (const kind of SHAPE_KINDS) expect(renderNode("Shape", { ...Shape.defaults.content, kind }), kind).toContain(`shape-${kind}`);
  });
  it("draws triangles and stars as outlines that keep their thickness at any size", () => {
    const html = renderNode("Shape", { ...Shape.defaults.content, kind: "star", stroke: "#111111", strokeWidth: 3 });
    expect(html).toContain("<polygon");
    expect(html).toContain('vector-effect="non-scaling-stroke"');
  });
  it("gives an arrow a head in the line's colour", () => {
    const html = renderNode("Shape", { ...Shape.defaults.content, kind: "arrow", fill: "", stroke: "#ff0000", strokeWidth: 2 });
    expect(html).toContain("border-left-color:#ff0000");
  });
});
