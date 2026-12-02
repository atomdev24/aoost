import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast, GENERATED, oklch, ramp, selectionTs, themesCss, tokens } from "./theme-gen";

describe("generated themes", () => {
  it("the committed CSS matches the generator (run npx tsx scripts/make-themes.ts)", () => {
    expect(readFileSync(new URL("./themes.generated.css", import.meta.url), "utf8")).toBe(themesCss());
    expect(readFileSync(new URL("./themes.generated.ts", import.meta.url), "utf8")).toBe(selectionTs());
  });
  it("OKLCH converts as expected", () => {
    expect(oklch(1, 0, 0)).toBe("#ffffff");
    expect(oklch(0, 0, 0)).toBe("#000000");
  });
  for (const t of GENERATED) {
    it(`${t.id}: words are readable on its panels and canvas`, () => {
      const k = tokens(t);
      const panel = ramp(t)[t.mode === "dark" ? 2 : 0]!;
      for (const bg of [k["--ed-canvas"]!, panel]) {
        expect(contrast(k["--ed-text"]!, bg)).toBeGreaterThanOrEqual(t.contrast === "high" ? 12 : 10);
        expect(contrast(k["--ed-sub"]!, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(k["--ed-hint"]!, bg)).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast("#ffffff", k["--ed-accent-fill"]!)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
