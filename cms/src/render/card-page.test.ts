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
    expect(html).not.toContain("NFC tag");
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

describe("two languages (the switch)", () => {
  const two: CardsDoc = { ...doc, languages: ["en", "es"], people: [{ ...alex, role: "Head of Sales", translations: { es: { role: "Director de Ventas" } } }] };
  const p2 = two.people[0]!;

  it("has a switch, both languages' words, and starts in the main one", () => {
    const html = renderCardPage(two, p2, { origin: "https://example.com" });
    expect(html).toContain('<html lang="en" data-lang="en">');
    expect(html).toContain('data-set="es"');
    expect(html).toContain('<span data-l="es" lang="es">Guardar contacto</span>');
    expect(html).toContain('<span data-l="es" lang="es">Director de Ventas · Aerobotics</span>');
    expect(html).toContain('html[data-lang="es"] [data-l]:not([data-l="es"])');
    expect(html).toContain("navigator.languages");
  });

  it("falls back to the main job title when a translation is blank", () => {
    const html = renderCardPage({ ...two, people: [{ ...p2, translations: undefined }] }, { ...p2, translations: undefined });
    expect(html).toContain('<span data-l="es" lang="es">Head of Sales · Aerobotics</span>');
  });

  it("the editor's preview can show the second language", () => {
    expect(renderCardPage(two, p2, { preview: true, lang: "es" })).toContain('<html lang="es" data-lang="es">');
  });

  it("one language: plain words, no switch", () => {
    const html = renderCardPage(doc, alex);
    expect(html).not.toContain(`class="cd-langs"`);
    expect(html).not.toContain("data-l=");
  });
});

describe("many languages (the menu)", () => {
  const all: CardsDoc = { ...doc, languages: ["en", "es", "pt", "fr", "it", "de", "pl", "tr", "ar", "zh"], people: [{ ...alex, role: "Business Development Manager: Turkey", phone: "+90 541 807 08 30", translations: { tr: { role: "İş Geliştirme Müdürü: Türkiye" }, ar: { role: "مدير تطوير الأعمال: تركيا" } } }] };
  const p = all.people[0]!;

  it("past three languages, a menu with each language in its own words", () => {
    const html = renderCardPage(all, p, { origin: "https://example.com" });
    expect(html).toContain('<select id="cd-lang"');
    expect(html).toContain('<option value="tr" lang="tr">Türkçe</option>');
    expect(html).toContain('<option value="zh" lang="zh-Hant">中文</option>');
    expect(html).not.toContain('data-set="es"');
    expect(html).toContain('<span data-l="tr" lang="tr">İş Geliştirme Müdürü: Türkiye · Aerobotics</span>');
    expect(html).toContain('<span data-l="zh" lang="zh-Hant">儲存聯絡人</span>');
  });

  it("Arabic reads right to left, with numbers still left to right", () => {
    const html = renderCardPage(all, p, { preview: true, lang: "ar" });
    expect(html).toContain('<html lang="ar" data-lang="ar" dir="rtl">');
    expect(html).toContain('<span data-l="ar" lang="ar" dir="rtl">حفظ جهة الاتصال</span>');
    expect(html).toContain('<bdi dir="ltr">+90 541 807 08 30</bdi>');
  });
});
