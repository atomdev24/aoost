import { describe, expect, it } from "vitest";
import { resolve } from "../../responsive/resolve";
import { addSectionCss, Sheet } from "../../responsive/css";
import type { Section } from "../../schema";
import { sectionFrameAt, withSectionFrame } from "./section-frame";

const sec = (extra: Partial<Section["layout"]> = {}): Section => ({ id: "s1", kind: "flow", layout: { base: { columns: 1, gap: 0, padding: "0px", background: { image: "/art/a.webp", overlay: "token:ink" } }, ...extra }, children: [] }) as Section;
const FREE = { fit: "free" as const, focalX: 30, focalY: 70, zoom: 1.5, panX: 10, panY: -5 };

describe("section background framing", () => {
  it("is centred and covering until set", () => {
    expect(sectionFrameAt(sec(), "desktop")).toEqual({ fit: "fill", focalX: 50, focalY: 50, zoom: 1, panX: 0, panY: 0 });
  });
  it("sets the frame at one size only and keeps the rest of the background", () => {
    const s = withSectionFrame(sec(), "desktop", FREE);
    expect(sectionFrameAt(s, "desktop")).toEqual(FREE);
    expect(sectionFrameAt(s, "mobile").fit).toBe("fill");
    expect(resolve(s.layout, "desktop").background).toMatchObject({ image: "/art/a.webp", overlay: "token:ink" });
  });
  it("on phones, desktop keeps what it showed", () => {
    const s = withSectionFrame(withSectionFrame(sec(), "desktop", FREE), "mobile", { ...FREE, fit: "fill", focalX: 10 });
    expect(sectionFrameAt(s, "mobile").focalX).toBe(10);
    expect(sectionFrameAt(s, "desktop")).toEqual(FREE);
  });
  it("writes CSS for the background picture at each size", () => {
    const sheet = new Sheet();
    addSectionCss(sheet, withSectionFrame(withSectionFrame(sec(), "mobile", { ...FREE, fit: "fill", focalX: 10, focalY: 20 }), "desktop", FREE));
    const css = sheet.toString();
    expect(css).toContain(".s-s1>.s-bg img");
    expect(css).toContain("object-position:10% 20%");
    expect(css).toMatch(/@media[^{]*\{[^}]*\.s-s1>\.s-bg img\{[^}]*translate\(10%, -5%\) scale\(1\.5\)/);
  });
});
