import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderNode } from "../../test-utils";
import { AoostNursery } from "./AoostNursery";

const d = AoostNursery.defaults.content;

describe("AoostNursery", () => {
  it("gives the scene its stage and the page its words", () => {
    const html = renderNode("AoostNursery", d);
    expect(html).toContain('<div id="stage">');
    expect(html).toContain('<div id="labels"></div>');
    expect(html).toContain('<div id="loading">loading plants</div>');
    expect(html).toContain('<span class="hint">drag to turn · esc or tap outside to put it back</span>');
    expect(html).toContain("<h1>nursery</h1>");
    expect(html).toContain("<p>I love plants.");
  });
  it("hands the plant words to the scene's script as JSON, safely", () => {
    const html = renderNode("AoostNursery", { ...d, plants: [{ no: "01", name: "</script><b>x", latin: "", status: "gone", scanned: "" }] });
    expect(html).toContain('<script type="application/json" id="nursery-data">{"plants":[{"no":"01","name":"\\u003c/script>\\u003cb>x"');
    expect(html).not.toContain("</script><b>");
  });
  it("shows the resting render with the labels in the editor, which runs no scripts", () => {
    const html = renderNode("AoostNursery", { ...d, plants: [d.plants[0]!, { ...d.plants[1]!, name: "Aloe", status: "gone" }] }, { editing: true });
    expect(html).toContain('<div id="stage" class="still">');
    expect(html).toContain('<span class="nm">Spekboom</span>');
    expect(html).toContain('<span class="nm">Aloe</span>');
    expect(html).toContain('<span class="st gone"><i></i>gone</span>');
    expect(html).not.toContain('id="loading"');
  });
  it("leaves out an empty title and text", () => {
    const html = renderNode("AoostNursery", { ...d, heading: "", intro: "" });
    expect(html).not.toContain("<h1");
    expect(html).not.toContain("<p>");
  });
  it("the scene reads the words from the page and writes them as text, never HTML", () => {
    const app = readFileSync(resolve(__dirname, "../../../../../nursery/app.js"), "utf8");
    expect(app).toContain("getElementById('nursery-data')");
    expect(app).not.toMatch(/innerHTML\s*=\s*`[^`]*\$\{/);
  });
});
