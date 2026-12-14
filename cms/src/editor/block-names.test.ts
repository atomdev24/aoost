import { describe, expect, it } from "vitest";
import type { Section } from "../schema";
import { blockHint, blockName, sectionName } from "./block-names";

const sec = (children: unknown[], name?: string) => ({ id: "s", kind: "stack", children, name }) as unknown as Section;

describe("block names", () => {
  it("splits 'Short: what it is' into a name and a hint", () => {
    expect(blockName("Cards: a row of matching cards")).toBe("Cards");
    expect(blockHint("Cards: a row of matching cards")).toBe("A row of matching cards");
    expect(blockName("Text")).toBe("Text");
    expect(blockHint("Text")).toBe("");
    expect(blockName("aoost · Marquee")).toBe("Marquee");
  });

  it("names a section after its first heading", () => {
    expect(sectionName(sec([{ id: "a", type: "Image", content: {} }, { id: "b", type: "Text", content: { text: "**Product** catalogues", styleId: "h2", tag: "h2" } }]), 1)).toBe("Product catalogues");
    expect(sectionName(sec([{ id: "a", type: "AeroCards", content: { title: "<p>See it at work</p>" } }]), 0)).toBe("See it at work");
  });

  it("keeps a given name, skips body text, clips long headings and falls back to Section N", () => {
    expect(sectionName(sec([{ id: "b", type: "Text", content: { text: "Hi", styleId: "h1", tag: "h1" } }], "Intro"), 0)).toBe("Intro");
    expect(sectionName(sec([{ id: "b", type: "Text", content: { text: "Body copy", styleId: "body", tag: "p" } }]), 2)).toBe("Section 3");
    const long = sectionName(sec([{ id: "b", type: "Text", content: { text: "A very long heading that goes on and on forever", styleId: "h2", tag: "h2" } }]), 0);
    expect(long.length).toBeLessThanOrEqual(32);
    expect(long.endsWith("…")).toBe(true);
  });
});
