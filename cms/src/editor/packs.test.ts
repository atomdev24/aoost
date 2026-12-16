// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { contentFields } from "../components/fields";
import { getComponent, registerComponents } from "../components/registry";
import { defineComponent } from "../components/types";
import { CATALOG } from "./insert/catalog";
import { loadPack, loadPacksFor, sitePacks } from "./packs";
import { puckConfig } from "./puck/config";

describe("block packs in the editor", () => {
  it("loads the open site's pack and the packs its content uses", async () => {
    expect(sitePacks()).toEqual(["aoost"]);
    await loadPacksFor({ pages: [{ sections: [{ children: [{ type: "AeroHero" }] }] }] });
    expect(getComponent("AoostHero")).toBeTruthy();
    expect(getComponent("AeroHero")).toBeTruthy();
    expect(contentFields.AeroHero).toBeTruthy();
    await expect(loadPack("truefruit")).resolves.toBeUndefined();
  });

  it("adds blocks that arrive later to the Puck config and the Insert list", () => {
    const Late = defineComponent<{ v: string }>({ type: "LateBlock", label: "Late block", category: "basic", schema: z.object({ v: z.string() }), defaults: { content: { v: "" } }, css: "", Render: () => null });
    expect(puckConfig.components.LateBlock).toBeUndefined();
    registerComponents([Late]);
    expect(getComponent("LateBlock")).toBe(Late);
    expect(puckConfig.components.LateBlock).toBeTruthy();
    expect(puckConfig.categories?.basic?.components).toContain("LateBlock");
    expect(CATALOG.some((e) => e.type === "LateBlock")).toBe(true);
  });
});
