import { describe, expect, it } from "vitest";
import { bannerNote, currentBanner, newBannerId, starterSignature, templateSnippet, validateSignature, type SignatureDoc } from "./signature";

const doc = (): SignatureDoc => ({
  fallback: { image: "/media/default.png", link: "https://www.aerobotics.com", alt: "Aerobotics" },
  banners: [
    { id: "fl", name: "Fruit Logistica", image: "/media/fl.png", link: "https://www.aerobotics.com/events/fl", from: "2027-01-20", until: "2027-02-06" },
    { id: "always", name: "TrueFruit", image: "/media/tf.jpg" },
  ],
});

describe("signature banner", () => {
  it("validates a starter and a full document", () => {
    expect(validateSignature(starterSignature()).ok).toBe(true);
    expect(validateSignature(doc()).ok).toBe(true);
  });

  it("refuses pictures email programs can't show, and plain http links", () => {
    const d = doc();
    d.banners[0]!.image = "/media/fl.webp";
    expect(validateSignature(d)).toMatchObject({ ok: false });
    const e = doc();
    e.fallback.link = "http://example.com";
    expect(validateSignature(e)).toMatchObject({ ok: false });
  });

  it("refuses a banner that ends before it starts, or has no picture", () => {
    const d = doc();
    d.banners[0]!.until = "2027-01-01";
    expect(validateSignature(d)).toMatchObject({ ok: false, issues: [{ message: "Fruit Logistica ends before it starts." }] });
    const e = doc();
    delete e.banners[1]!.image;
    expect(validateSignature(e)).toMatchObject({ ok: false });
  });

  it("picks the first banner that is on, in list order", () => {
    expect(currentBanner(doc(), "2027-01-25").from).toBe("fl");
    expect(currentBanner(doc(), "2027-02-06").from).toBe("fl");
    expect(currentBanner(doc(), "2027-02-07").from).toBe("always");
    expect(currentBanner(doc(), "2026-12-15").image).toBe("/media/tf.jpg");
  });

  it("falls back when nothing is on", () => {
    const d = doc();
    d.banners[1]!.off = true;
    expect(currentBanner(d, "2026-12-15")).toMatchObject({ from: "fallback", image: "/media/default.png" });
    expect(currentBanner(starterSignature(), "2026-12-15")).toEqual({ from: "fallback" });
  });

  it("says what the schedule means", () => {
    const [fl, tf] = doc().banners;
    expect(bannerNote(fl!, "2026-12-15")).toBe("From 2027-01-20 to 2027-02-06");
    expect(bannerNote(fl!, "2027-01-25")).toBe("On until 2027-02-06");
    expect(bannerNote(fl!, "2027-03-01")).toBe("Ended 2027-02-06");
    expect(bannerNote(tf!, "2027-03-01")).toBe("On");
    expect(bannerNote({ ...tf!, off: true }, "2027-03-01")).toBe("Off");
  });

  it("makes fresh ids and an escaped template snippet", () => {
    expect(newBannerId(doc())).toBe("b3");
    const s = templateSnippet("https://www.aerobotics.com", 'A "quote" <b>');
    expect(s).toContain('href="https://www.aerobotics.com/sig/link"');
    expect(s).toContain('src="https://www.aerobotics.com/sig/banner"');
    expect(s).toContain("A &quot;quote&quot; &lt;b>");
  });
});
