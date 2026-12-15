import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroStepCards } from "./AeroStepCards";

describe("AeroStepCards", () => {
  it("numbers each card and colours it as chosen, with a white button on navy", () => {
    const html = renderNode("AeroStepCards", { ...AeroStepCards.defaults.content });
    expect(html).toContain('class="absc-card absc-navy"');
    expect(html).toContain('class="absc-card absc-pale"');
    expect(html).toContain('<span class="absc-num">3</span>');
    const navy = html.slice(html.indexOf("absc-navy"), html.indexOf("absc-pale"));
    expect(navy).toContain("ab-btn-white");
  });
});
