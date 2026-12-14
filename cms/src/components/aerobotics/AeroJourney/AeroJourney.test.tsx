import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroJourney } from "./AeroJourney";

describe("AeroJourney", () => {
  it("shows a numbered photo card per stage under the heading", () => {
    const html = renderNode("AeroJourney", { ...AeroJourney.defaults.content });
    expect(html.match(/class="abjr-num"/g)).toHaveLength(3);
    expect(html).toContain("<h3>Check at intake</h3>");
  });
});
