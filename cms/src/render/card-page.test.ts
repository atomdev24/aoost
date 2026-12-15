import { describe, expect, it } from "vitest";
import { starterCards, type CardsDoc, type Person } from "../model/cards";
import { buildCards, qrSvg, renderCardPage } from "./card-page";

const alex: Person = { id: "p1", slug: "alex", name: "Alex <O>", role: "Design", phone: "+27 82 123 4567", showWhatsapp: true, email: "alex@example.com" };
const doc: CardsDoc = { ...starterCards("Aerobotics"), people: [alex, { id: "p2", slug: "gone", name: "Gone", hidden: true }] };

describe("card page", () => {
  it("has save contact, call, WhatsApp and email, escaped", () => {
    const html = renderCardPage(doc, alex, { origin: "https://example.com" });
    expect(html).toContain('href="/card/alex.vcf" download="Alex O.vcf"');
    expect(html).toContain('href="tel:+27821234567"');
    expect(html).toContain('href="https://wa.me/27821234567"');
    expect(html).toContain('href="mailto:alex@example.com"');
    expect(html).toContain("Alex &lt;O&gt;");
    expect(html).not.toContain("Alex <O>");
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).toContain("Write to NFC tag");
    expect(html).toContain('data-url="https://example.com/card/alex"');
  });

  it("draws a QR code for the card's address", () => {
    const html = renderCardPage(doc, alex, { origin: "https://example.com" });
    expect(html).toContain('<figure class="cd-qr"><svg');
    expect(renderCardPage(doc, alex)).not.toContain('class="cd-qr"');
    const svg = qrSvg("https://example.com/card/alex");
    expect(svg).toMatch(/^<svg [^>]*viewBox="0 0 (\d+) \1"/);
  });

  it("builds a page and a contact file per visible card", () => {
    const files = buildCards(doc, { origin: "https://example.com" });
    expect(Object.keys(files).sort()).toEqual(["/card/alex", "/card/alex.vcf"]);
    expect(files["/card/alex.vcf"]).toContain("FN:Alex <O>");
  });

  it("keeps the vCard script data from closing its tag", () => {
    const html = renderCardPage(doc, { ...alex, note: "</script><b>" }, { origin: "https://example.com" });
    expect(html).not.toContain("</script><b>");
  });

  it("the preview leaves out the scripts and opens the share panel", () => {
    const html = renderCardPage(doc, alex, { preview: true, origin: "https://example.com" });
    expect(html).not.toContain("NDEFReader");
    expect(html).toContain('<details class="cd-share" open>');
  });
});

describe("cards under a base path (the demo's samples)", () => {
  it("points the QR code, the contact file and the share link at /demo/card/…", () => {
    const html = renderCardPage(doc, alex, { origin: "https://example.com", base: "/demo" });
    expect(html).toContain('href="/demo/card/alex.vcf"');
    expect(html).toContain('data-url="https://example.com/demo/card/alex"');
    expect(html).toContain("example.com/demo/card/alex</figcaption>");
  });

  it("starts new cards on the clean white look, with no grid", () => {
    expect(starterCards().look.theme).toBe("classic");
    expect(renderCardPage(starterCards(), alex)).not.toContain("data:image/svg+xml");
  });

  it("draws a logo as it is (no circle)", () => {
    expect(renderCardPage(doc, { ...alex, avatar: "/art/mark.svg", avatarShape: "plain" })).toContain('class="lb-avatar is-plain"');
  });
});
