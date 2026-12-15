import { describe, expect, it } from "vitest";
import type { LinksDoc } from "../model/links";
import { renderLinksPage } from "./links-page";

const doc: LinksDoc = {
  profile: { name: "aoost", bio: "Things I make <sometimes>", avatar: "/media/2026/12/me.jpg" },
  look: { mat: "dark", accent: "neon" },
  socials: [{ network: "instagram", url: "https://instagram.com/aoost" }],
  highlightFirst: true,
  items: [
    { id: "old", kind: "link", title: "Old sale", url: "https://x.co/old", until: "2026-12-01" },
    { id: "soon", kind: "link", title: "Drop", url: "https://x.co/drop", from: "2026-12-24" },
    { id: "shop", kind: "link", title: "Shop", url: "https://x.co/shop", note: "New prints" },
    { id: "h", kind: "heading", title: "Work" },
    { id: "card", kind: "link", title: "Skull planter", url: "/work", image: "/media/2026/12/skull.jpg", imageAlt: "A skull", style: "card" },
    { id: "off", kind: "link", title: "Hidden one", url: "https://x.co/h", hidden: true },
  ],
};

describe("link-in-bio page", () => {
  const html = renderLinksPage(doc, { day: "2026-12-15", origin: "https://alexoostendurp.com", siteName: "alexoostendurp.com", clarity: "abc123xyz" });
  it("leaves out hidden and ended links, and holds back ones still to come", () => {
    expect(html).not.toContain("Hidden one");
    expect(html).not.toContain("Old sale");
    expect(html).toMatch(/<li class="lb-i" data-from="2026-12-24" hidden>/);
    expect(html).toContain("<script>(function(){var d=");
  });
  it("highlights the first link that shows today, not one still to come", () => {
    expect(html).toMatch(/<a class="lb-row is-strong" href="https:\/\/x\.co\/shop" target="_blank" rel="noopener" data-hit="l:shop">/);
    expect(html).not.toMatch(/is-strong" href="https:\/\/x\.co\/drop"/);
  });
  it("draws cards, headings, notes, the profile and escapes text", () => {
    expect(html).toContain('<h2>Work</h2>');
    expect(html).toContain('<a class="lb-card" href="/work" data-hit="l:card">');
    expect(html).toContain('srcset="/media/2026/12/skull.jpg?w=480 480w');
    expect(html).toContain('<span class="lb-note">New prints</span>');
    expect(html).toContain("Things I make &lt;sometimes&gt;");
    expect(html).toContain('aria-label="Instagram"');
    expect(html).toContain('<link rel="canonical" href="https://alexoostendurp.com/links">');
    expect(html).toContain('<meta property="og:image" content="https://alexoostendurp.com/media/2026/12/me.jpg">');
    expect(html).toContain("clarity.ms/tag/");
  });
  it("in the editor's preview: no counting, no indexing, links open in a new tab", () => {
    const p = renderLinksPage(doc, { day: "2026-12-15", preview: true, clarity: "abc123xyz" });
    expect(p).toContain('<meta name="robots" content="noindex">');
    expect(p).toContain('<base target="_blank">');
    expect(p).not.toContain("clarity.ms");
  });

  it("draws the classic theme: solid buttons, chosen font, plain logo and @handle", () => {
    const classic: LinksDoc = {
      ...doc,
      profile: { ...doc.profile, avatarShape: "plain", handle: true },
      look: { theme: "classic", mat: "light", accent: "blue", font: "nunito-sans", button: "#2658CB", background: "#FFFFFF", corners: "rounded" },
    };
    const html = renderLinksPage(classic, { day: "2026-12-15" });
    expect(html).toContain("Nunito+Sans");
    expect(html).toContain('"Nunito Sans"');
    expect(html).not.toContain('"Lexend"');
    expect(html).toContain("#2658CB");
    expect(html).toContain("@aoost");
    expect(html).toContain("is-plain");
    expect(html).toContain('content="#FFFFFF"');
  });

  it("uses Lexend on the mat unless another font is chosen", () => {
    expect(renderLinksPage(doc, { day: "2026-12-15" })).toContain('"Lexend"');
    const inter = renderLinksPage({ ...doc, look: { ...doc.look, font: "inter" } }, { day: "2026-12-15" });
    expect(inter).toContain('"Inter"');
    expect(inter).not.toContain('"Lexend"');
  });
});
