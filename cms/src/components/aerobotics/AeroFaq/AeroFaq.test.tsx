import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroFaq } from "./AeroFaq";

describe("AeroFaq", () => {
  it("opens each question to its answer", () => {
    const html = renderNode("AeroFaq", { ...AeroFaq.defaults.content });
    expect(html).toContain("<details>");
    expect(html).toContain("<summary>What is TrueFruit?</summary>");
  });
});

describe("AeroFaq beside its title", () => {
  it("puts the title beside the questions and shows the line under them", () => {
    const html = renderNode("AeroFaq", { ...AeroFaq.defaults.content, layout: "side", note: "Still have questions?" });
    expect(html).toContain("abq abq-side");
    expect(html).toContain('<p class="abq-note">Still have questions?</p>');
  });
  it("stays centred for FAQs saved before the setting existed", () => {
    const { layout: _l, note: _n, ...old } = AeroFaq.defaults.content;
    expect(renderNode("AeroFaq", old)).not.toContain("abq-side");
  });
});
