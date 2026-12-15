import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroPaths } from "./AeroPaths";

describe("AeroPaths", () => {
  it("shows the headline and a photo card with a pill link per audience", () => {
    const html = renderNode("AeroPaths", { ...AeroPaths.defaults.content });
    expect(html).toContain("<h1");
    expect(html.match(/class="abpt-card"/g)).toHaveLength(2);
    expect(html).toContain('href="https://aerobotics.com/true-fruit-size"');
  });
  it("leaves out the button when it has no label", () => {
    expect(renderNode("AeroPaths", { ...AeroPaths.defaults.content })).not.toContain("ab-btn-blue");
  });
});
