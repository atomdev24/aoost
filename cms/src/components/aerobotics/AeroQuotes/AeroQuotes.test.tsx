import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroQuotes } from "./AeroQuotes";

describe("AeroQuotes", () => {
  it("splits the quotes over two staggered columns, first, third… on the left", () => {
    const html = renderNode("AeroQuotes", { ...AeroQuotes.defaults.content });
    expect(html.match(/<figure class="abu-card"/g)).toHaveLength(3);
    const right = html.slice(html.indexOf("abu-col-b"));
    expect(right.match(/<figure/g)).toHaveLength(1);
  });
  it("leaves out the photo and logo when they're empty", () => {
    const html = renderNode("AeroQuotes", { ...AeroQuotes.defaults.content, quotes: [{ quote: "Q", person: "P", role: "", tag: "", photo: "", logo: "", logoAlt: "" }] });
    expect(html).not.toContain("abu-photo");
    expect(html).not.toContain("abu-logo");
  });
});
