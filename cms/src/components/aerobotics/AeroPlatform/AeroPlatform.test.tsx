import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroPlatform, PARTS } from "./AeroPlatform";
import { platformMarkup } from "./markup";

const base = AeroPlatform.defaults.content;

describe("AeroPlatform", () => {
  it("draws every screen, inside the app window or on its own", () => {
    for (const part of PARTS) {
      const shell = renderNode("AeroPlatform", { ...base, part, shell: true });
      expect(shell, part).toContain('class="av-app"');
      expect(shell, part).toContain(`data-part="${part}"`);
      const bare = renderNode("AeroPlatform", { ...base, part, shell: false });
      expect(bare, part).not.toContain('class="av-app"');
      expect(bare, part).toContain("avk-part");
    }
  });

  it("shows each screen's own content", () => {
    expect(platformMarkup("farms", { shell: false, account: "", title: "" })).toContain("Rivierplaas");
    expect(platformMarkup("sizeTable", { shell: false, account: "", title: "" })).toContain("27.4");
    expect(platformMarkup("charts", { shell: false, account: "", title: "" })).toContain("Size structure");
    expect(platformMarkup("yield", { shell: false, account: "", title: "" })).toContain("Grower estimate");
    expect(platformMarkup("map", { shell: false, account: "", title: "" })).toContain("Canopy area");
    expect(platformMarkup("fruit", { shell: false, account: "", title: "" })).toContain("Fruit images");
  });

  it("escapes the account name and title typed in the editor", () => {
    const html = renderNode("AeroPlatform", { ...base, account: '<img src=x onerror="alert(1)">', title: "<script>bad()</script>" });
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<script>bad");
    expect(html).toContain("&lt;script&gt;bad()&lt;/script&gt;");
  });

  it("uses the screen's own title unless one is set", () => {
    expect(platformMarkup("yield", { shell: true, account: "A", title: "" })).toContain("<h3>Yield estimates</h3>");
    expect(platformMarkup("yield", { shell: true, account: "A", title: "Season view" })).toContain("<h3>Season view</h3>");
  });

  it("draws the same picture every time (site build and editor agree)", () => {
    expect(platformMarkup("map", { shell: true, account: "A", title: "" })).toBe(platformMarkup("map", { shell: true, account: "A", title: "" }));
  });

  it("plays in on the live page, and can be switched off", () => {
    expect(renderNode("AeroPlatform", { ...base })).toContain("data-animate");
    const still = renderNode("AeroPlatform", { ...base, animate: false });
    expect(still).not.toContain("data-animate");
    expect(still).not.toContain("avk-anim");
  });
});
