import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroDuo } from "./AeroDuo";

describe("AeroDuo", () => {
  it("puts each product's picture beside its title, text and link", () => {
    const html = renderNode("AeroDuo", { ...AeroDuo.defaults.content });
    expect(html.match(/class="abd-item"/g)).toHaveLength(2);
    expect(html).toContain("Explore TrueFruit Bin Scan");
  });
});
