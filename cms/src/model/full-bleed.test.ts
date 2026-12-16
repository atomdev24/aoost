import { describe, expect, it } from "vitest";
import { createNode, createSection, sectionForBlock } from "./page-ops";
import { fullBleedOwnSections } from "./full-bleed";
import type { Page } from "../schema";

const pg = (sections: Page["sections"]): Page => ({ id: "p", title: "P", slug: "/p", template: "blank", status: "draft", sections, overlays: [], seo: {} }) as unknown as Page;

describe("full-width blocks dragged into a section", () => {
  it("move into a section of their own at that spot, around the blocks already there", () => {
    const a = createNode("Text", { id: "a" });
    const b = createNode("Text", { id: "b" });
    const s = createSection("flow", { id: "s1", children: [a, b] });
    const before = pg([s]);
    const band = createNode("AeroCta", { id: "band" });
    const after = pg([{ ...s, children: [a, band, b] }]);
    const out = fullBleedOwnSections(before, after);
    expect(out.sections.map((x) => x.children.map((n) => n.id))).toEqual([["a"], ["band"], ["b"]]);
    expect(out.sections[0]!.id).toBe("s1");
    expect((out.sections[1]!.layout.base as { padding?: string }).padding).toBe("0px");
    expect(out.sections[2]!.id).not.toBe("s1");
  });

  it("dropped at the top of a section, it goes above it and the section keeps its id", () => {
    const a = createNode("Text", { id: "a" });
    const s = createSection("flow", { id: "s1", children: [a] });
    const band = createNode("AeroCta", { id: "band" });
    const out = fullBleedOwnSections(pg([s]), pg([{ ...s, children: [band, a] }]));
    expect(out.sections.map((x) => [x.id === "s1", x.children.map((n) => n.id)])).toEqual([[false, ["band"]], [true, ["a"]]]);
  });

  it("alone in a padded section, the section takes the band's layout", () => {
    const s = createSection("flow", { id: "s1", children: [] });
    const band = createNode("AeroCta", { id: "band" });
    const out = fullBleedOwnSections(pg([s]), pg([{ ...s, children: [band] }]));
    expect(out.sections).toHaveLength(1);
    expect(out.sections[0]!.id).toBe("s1");
    expect((out.sections[0]!.layout.base as { padding?: string }).padding).toBe("0px");
  });

  it("leaves bands that were already there, ordinary blocks and bands in their own section alone", () => {
    const band = createNode("AeroCta", { id: "band" });
    const a = createNode("Text", { id: "a" });
    const mixed = createSection("flow", { id: "s1", children: [a, band] });
    const page = pg([mixed]);
    expect(fullBleedOwnSections(page, page)).toBe(page);
    const own = sectionForBlock(createNode("AeroCta", { id: "b2" }));
    expect(fullBleedOwnSections(pg([]), pg([own]))).toEqual(pg([own]));
    const t = createNode("Text", { id: "t" });
    const after = pg([{ ...mixed, children: [a, band, t] }]);
    expect(fullBleedOwnSections(page, after)).toBe(after);
  });
});
