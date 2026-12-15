import { describe, expect, it } from "vitest";
import { smallest, sources } from "./sources.js";

describe("sources", () => {
  it("gives uploads a WebP srcset and a 960 px default", () => {
    const s = sources("/media/2026/hero-ab12.png");
    expect(s.src).toBe("/media/2026/hero-ab12.png?w=960");
    expect(s.srcset).toContain("/media/2026/hero-ab12.png?w=480 480w");
  });
  it("leaves other addresses alone", () => {
    expect(sources("https://example.com/a.png")).toEqual({ src: "https://example.com/a.png" });
  });
  it("picks the smallest copy for colour sampling", () => {
    expect(smallest("/media/2026/hero-ab12.png")).toBe("/media/2026/hero-ab12.png?w=480");
    expect(smallest("/art/storefront.png")).toBe("/art/storefront.480.webp");
    expect(smallest("https://example.com/a.png")).toBe("https://example.com/a.png");
  });
});
