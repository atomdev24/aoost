import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroIntegrations, ringPosition } from "./AeroIntegrations";

describe("AeroIntegrations", () => {
  it("puts every partner on the ring, with its name when it has no logo", () => {
    const html = renderNode("AeroIntegrations", { ...AeroIntegrations.defaults.content });
    expect(html.match(/<li style=/g)).toHaveLength(8);
    expect(html).toContain("<span>Phytech</span>");
  });
  it("starts the ring at the top and spaces partners evenly", () => {
    expect(ringPosition(0, 4)).toEqual({ left: "50.00%", top: "6.00%" });
    expect(ringPosition(1, 4)).toEqual({ left: "94.00%", top: "50.00%" });
  });
});
