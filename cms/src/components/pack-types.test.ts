// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { PACK_TYPES, packOf, packsIn } from "./pack-types";
import { trueFruitComponents } from "./TrueFruitSeason/pack";
import { aoostComponents } from "./aoost/pack";
import { aeroboticsComponents } from "./aerobotics";
import { trueFruitFields } from "./TrueFruitSeason/pack.fields";
import { aoostFields } from "./aoost/pack.fields";
import { aeroboticsFields } from "./aerobotics/fields";
import { components } from "./registry";

describe("block packs", () => {
  it("lists exactly the types each pack brings", () => {
    expect(PACK_TYPES.truefruit).toEqual(trueFruitComponents.map((c) => c.type));
    expect(PACK_TYPES.aoost).toEqual(aoostComponents.map((c) => c.type));
    expect(PACK_TYPES.aerobotics).toEqual(aeroboticsComponents.map((c) => c.type));
  });

  it("has fields for every pack block", () => {
    const fields: Record<string, unknown> = { ...trueFruitFields, ...aoostFields, ...aeroboticsFields };
    for (const types of Object.values(PACK_TYPES)) for (const t of types) expect(fields[t], t).toBeTruthy();
  });

  it("leaves every other registered block in the always-there set", () => {
    const packed = new Set(Object.values(PACK_TYPES).flat());
    const core = components.filter((c) => !packed.has(c.type));
    expect(core.every((c) => c.category !== "aoost" && c.category !== "aerobotics")).toBe(true);
    expect(core.map((c) => c.type)).toContain("FruitReading");
  });

  it("finds the packs a piece of content uses", () => {
    expect(packOf("Text")).toBeUndefined();
    expect(packOf("AeroHero")).toBe("aerobotics");
    const page = { sections: [{ children: [{ id: "a", type: "AoostHero" }, { id: "b", type: "Text" }] }], overlays: [{ node: { type: "TrueFruitSeason" } }] };
    expect(packsIn(page).sort()).toEqual(["aoost", "truefruit"]);
    expect(packsIn({ pages: [] })).toEqual([]);
  });
});
