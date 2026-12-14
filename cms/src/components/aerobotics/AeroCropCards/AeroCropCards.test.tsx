import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroCropCards } from "./AeroCropCards";

describe("AeroCropCards", () => {
  it("shows a named card per crop in a row you can reach with the keyboard", () => {
    const html = renderNode("AeroCropCards", { ...AeroCropCards.defaults.content });
    expect(html).toMatch(/<ul class="abcc-row" tabindex="0" aria-label="Crops">/);
    expect(html.match(/<li>/g)).toHaveLength(5);
    expect(html).toContain("<b>Table grapes</b>");
  });
});
