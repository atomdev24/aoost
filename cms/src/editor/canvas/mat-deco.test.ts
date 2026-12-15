import { describe, expect, it } from "vitest";
import { angleSvg, matDecoCss, rulerSvg } from "./mat-deco";

describe("cutting mat marks in the editing frame", () => {
  it("draws the live ruler: a tick every 20px, a number every 100px", () => {
    const svg = rulerSvg("#000");
    expect(svg).toContain('<rect x="20" y="0" width="1" height="7"/>');
    expect(svg).toContain('<rect x="100" y="0" width="1" height="12"/><text x="104" y="15">1</text>');
    expect(svg).not.toContain('<text x="4"');
  });
  it("puts the ruler on the first block of a band and the angle guide on the last", () => {
    expect(angleSvg("#123456")).toContain('stroke="#123456"');
    expect(matDecoCss).toContain('.ao .ao-b[data-mat="light"][data-band="first"]::before');
    expect(matDecoCss).toContain('.ao .ao-b[data-mat="dark"][data-band="last"]::after');
    expect(matDecoCss).not.toMatch(/url\("data:image\/svg\+xml,[^)]*"[^)]*"\)/);
  });
});
