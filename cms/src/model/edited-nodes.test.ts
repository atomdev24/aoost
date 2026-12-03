import { describe, expect, it } from "vitest";
import { demoSite } from "../demo/site";
import { editedNodeIds } from "./edited-nodes";

describe("editedNodeIds", () => {
  const site = structuredClone(demoSite);
  const page = site.pages.find((p) => p.id === "about-us")!;
  const s0 = page.sections[0]!;
  const n0 = s0.children[0]!;

  it("names only the block that changed in a whole-page save", () => {
    const next = structuredClone(page);
    next.sections[0]!.children[0] = { ...n0, content: { ...n0.content, x: "changed" } };
    expect(editedNodeIds(site, [{ op: "putPage", page: next }])).toEqual([n0.id]);
  });
  it("names a section whose own settings changed, not its blocks", () => {
    const next = structuredClone(page);
    next.sections[0]!.name = "Renamed";
    expect(editedNodeIds(site, [{ op: "putPage", page: next }])).toEqual([s0.id]);
  });
  it("names new blocks, and nothing for an unchanged page or other ops", () => {
    const next = structuredClone(page);
    next.sections[0]!.children.push({ ...n0, id: "brand-new" });
    expect(editedNodeIds(site, [{ op: "putPage", page: next }])).toEqual(["brand-new"]);
    expect(editedNodeIds(site, [{ op: "putPage", page }, { op: "deletePage", pageId: "pricing" }])).toEqual([]);
  });
  it("names every part of a new page", () => {
    const fresh = { ...structuredClone(page), id: "new-page" };
    expect(editedNodeIds(site, [{ op: "putPage", page: fresh }]).length).toBeGreaterThan(1);
  });
});
