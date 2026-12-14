import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroStatement, paragraphs } from "./AeroStatement";
import { css } from "./AeroStatement.styles";

describe("AeroStatement", () => {
  it("splits paragraphs on blank lines and makes the one starting with > blue", () => {
    expect(paragraphs("One\n\n> Two\n\nThree")).toEqual([{ text: "One", accent: false }, { text: "Two", accent: true }, { text: "Three", accent: false }]);
    const html = renderNode("AeroStatement", { ...AeroStatement.defaults.content });
    expect(html).toContain('<p class="abss-accent">How would that change your season?</p>');
  });
  it("numbers the outcome cards", () => {
    const html = renderNode("AeroStatement", { ...AeroStatement.defaults.content });
    expect(html.match(/<li>/g)).toHaveLength(6);
    expect(html).toContain('<span class="abss-num">06</span>');
  });
  it("only animates where scroll-driven animation is supported and motion is welcome", () => {
    expect(css).toContain("@supports (animation-timeline:view())");
    expect(css).toContain("prefers-reduced-motion:no-preference");
  });
});
