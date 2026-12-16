import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { artSize } from "./art-size";
import { ART_SIZES } from "./art-sizes";

describe("artwork sizes", () => {
  it("knows every picture in /art (run scripts/make-art-sizes.ts after adding one)", () => {
    const files = readdirSync(resolve(__dirname, "../../../art")).filter((f) => /\.(jpe?g|png|webp|avif|svg|gif)$/i.test(f) && !/\.\d+\.webp$/.test(f));
    expect(files.filter((f) => !ART_SIZES[f])).toEqual([]);
  });

  it("gives /art pictures and their resized copies the file's shape, and nothing else a size", () => {
    expect(artSize("/art/tpl_aero_logo.svg")).toEqual({ width: ART_SIZES["tpl_aero_logo.svg"]![0], height: ART_SIZES["tpl_aero_logo.svg"]![1] });
    expect(artSize("/art/aero_dash_size.960.webp")).toEqual(artSize("/art/aero_dash_size.webp"));
    expect(artSize("/art/aero_dash_size.webp").width).toBeGreaterThan(0);
    expect(artSize("/media/upload.jpg")).toEqual({});
    expect(artSize("https://example.com/x.png")).toEqual({});
    expect(artSize(undefined)).toEqual({});
  });
});
