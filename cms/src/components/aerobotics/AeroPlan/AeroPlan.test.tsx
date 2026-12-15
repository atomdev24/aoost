import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroPlan } from "./AeroPlan";

describe("AeroPlan", () => {
  it("shows the offer's paragraphs, both buttons and a ticked point per line", () => {
    const html = renderNode("AeroPlan", { ...AeroPlan.defaults.content });
    expect(html.match(/<p class="ab-text">/g)).toHaveLength(2);
    expect(html).toContain("Request a quote");
    expect(html).toContain("See pricing");
    expect(html.match(/<li>/g)).toHaveLength(4);
  });
});
