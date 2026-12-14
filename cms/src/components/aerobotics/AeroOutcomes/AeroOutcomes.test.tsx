import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroOutcomes } from "./AeroOutcomes";

describe("AeroOutcomes", () => {
  it("shows photo cards with the number on the photo, and plain stat cards without one", () => {
    const html = renderNode("AeroOutcomes", { ...AeroOutcomes.defaults.content });
    expect(html.match(/abou-card abou-photo/g)).toHaveLength(2);
    expect(html.match(/abou-card abou-stat/g)).toHaveLength(2);
    expect(html.match(/class="abou-play"/g)).toHaveLength(1);
  });
  it("links a card on the site, never in the editor", () => {
    expect(renderNode("AeroOutcomes", { ...AeroOutcomes.defaults.content })).toContain('<a class="abou-card abou-photo" href="https://aerobotics.com/success-stories/southern-cross-testimonial"');
    expect(renderNode("AeroOutcomes", { ...AeroOutcomes.defaults.content }, { editing: true })).not.toContain('<a class="abou-card');
  });
});
