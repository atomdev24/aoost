import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AeroTabs } from "./AeroTabs";
import { css, MAX_TABS } from "./AeroTabs.styles";

describe("AeroTabs", () => {
  it("makes a radio and a label per tab, named for the block so two blocks on a page don't share tabs", () => {
    const html = renderNode("AeroTabs", { ...AeroTabs.defaults.content }, { node: { id: "n_x" } });
    expect(html.match(/type="radio"/g)).toHaveLength(4);
    expect(html).toContain('name="abtb-n_x"');
    expect(html).toContain('for="abtb-n_x-0"');
    expect(html).toMatch(/id="abtb-n_x-0"[^>]*checked/);
  });
  it("has a CSS rule for every tab it can show, and shows no more than that", () => {
    expect(css).toContain(`nth-of-type(${MAX_TABS}):checked`);
    const tabs = Array.from({ length: MAX_TABS + 2 }, (_, i) => ({ ...AeroTabs.defaults.content.tabs[0]!, tab: `T${i}` }));
    expect(renderNode("AeroTabs", { ...AeroTabs.defaults.content, tabs }).match(/type="radio"/g)).toHaveLength(MAX_TABS);
  });
  it("shows the reading card only when it has a value", () => {
    const html = renderNode("AeroTabs", { ...AeroTabs.defaults.content });
    expect(html.match(/class="abtb-reading"/g)).toHaveLength(1);
  });
});
