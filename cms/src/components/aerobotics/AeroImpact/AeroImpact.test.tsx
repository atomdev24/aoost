import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroImpact } from "./AeroImpact";

describe("AeroImpact", () => {
  it("shows each number, and the customer's logo or, without one, their name", () => {
    const html = renderNode("AeroImpact", { ...AeroImpact.defaults.content });
    expect(html).toContain("<b>Up to 5%</b>");
    expect(html).toContain('<span class="abi-name">Unifrutti</span>');
    expect(html).toContain('<span class="abi-name">Southern Cross Farms</span>');
    const withLogo = renderNode("AeroImpact", { ...AeroImpact.defaults.content, items: [{ value: "1", text: "", logo: "/art/x.webp", logoAlt: "X" }] });
    expect(withLogo).toContain('alt="X"');
    expect(withLogo).not.toContain("abi-name");
  });
});
