import { describe, expect, it } from "vitest";
import "../../components/registry";
import type { Node } from "../../schema";
import { nodeSlots, slotOf, slotOfField, withSlotFrame } from "./slots";

const hero = (content: Record<string, unknown> = {}): Node => ({ id: "n1", type: "AeroHero", content, style: { base: {} } });
const quotes = (content: Record<string, unknown> = {}): Node => ({ id: "n2", type: "AeroQuotes", content, style: { base: {} } });
const F = { base: { fit: "fill" as const, focalX: 10, focalY: 90, zoom: 1, panX: 0, panY: 0 } };

describe("framing pictures in Aerobotics blocks", () => {
  it("finds a top-level picture from its inspector field, and a list item's from its own", () => {
    expect(slotOfField(hero(), "image")?.key).toBe("imageFrame");
    expect(slotOfField(quotes(), "quotes[0].photo")?.key).toBe("photoFrame");
    expect(slotOfField(quotes(), "quotes[0].logo")).toBeNull(); // the default first quote has no logo
    expect(slotOfField(hero(), "title")).toBeNull();
  });
  it("stores the frame beside the picture, writing out defaults the block still relies on", () => {
    const n = withSlotFrame(quotes(), ["quotes", 0], F, "photoFrame");
    const q = (n.content.quotes as Record<string, unknown>[])[0]!;
    expect(q.photoFrame).toEqual(F);
    expect(q.quote).toBeTruthy();
    expect(slotOf(n, ["quotes", 0], "photoFrame")?.frame).toEqual(F);
  });
  it("frames a top-level picture without touching the rest, and removes it again", () => {
    const n = withSlotFrame(hero({ title: "Hi" }), [], F, "imageFrame");
    expect(n.content).toEqual({ title: "Hi", imageFrame: F });
    expect(withSlotFrame(n, [], undefined, "imageFrame").content).toEqual({ title: "Hi" });
  });
  it("leaves blocks with their own framing (aoost) and node-framed blocks (Image) as they were", () => {
    expect(nodeSlots({ id: "i", type: "Image", content: { src: "/art/a.webp", alt: "" }, style: { base: {} } })).toEqual([]);
  });
});

describe("the page's CSS for a framed picture", () => {
  it("writes the focal point, zoom and pan for the marked picture, per screen size", async () => {
    const { pageCss } = await import("../../render/document");
    const { Site } = await import("../../schema");
    const { fixtureSite } = await import("../../seed/fixture");
    const site = Site.parse(fixtureSite);
    const frame = { base: { fit: "fill" as const, focalX: 60, focalY: 40, zoom: 1, panX: 0, panY: 0 }, desktop: { fit: "free" as const, focalX: 25, focalY: 75, zoom: 1.4, panX: 5, panY: -10 } };
    const page = { ...site.pages[0]!, sections: [{ id: "s1", kind: "flow" as const, layout: { base: { columns: 1, gap: 0, padding: "0px" } }, children: [{ id: "nq", type: "AeroQuotes", content: { quotes: [{ quote: "Q", person: "P", role: "", tag: "", photo: "/art/aero_person_claude.webp", photoFrame: frame, logo: "", logoAlt: "" }] }, style: { base: {} } }] }] };
    const css = pageCss({ ...site, pages: [page] }, page);
    expect(css).toContain('.n-nq [data-pic="quotes.0.photo"]');
    expect(css).toMatch(/translate\(5%, -10%\) scale\(1\.4\)/);
    expect(css).toContain("object-position:60% 40%");
  });
});
