import { describe, expect, it } from "vitest";
import { applyPreset, LINK_PRESETS, presetOf, textOn, linksToFile, moveItem, newLinkId, scheduleNote, showsOn, starterLinks, validateLinks, type LinksDoc } from "./links";

const doc = (): LinksDoc => ({
  profile: { name: "aoost" },
  look: { mat: "light", accent: "blue" },
  socials: [],
  items: [
    { id: "a", kind: "link", title: "Shop", url: "https://shop.example" },
    { id: "h", kind: "heading", title: "Work" },
    { id: "b", kind: "link", title: "Diary", url: "/diary" },
  ],
});

describe("link in bio", () => {
  it("accepts a good page and refuses bad addresses, repeated ids and backwards dates", () => {
    expect(validateLinks(doc()).ok).toBe(true);
    const bad = doc();
    bad.items[0] = { id: "a", kind: "link", title: "x", url: "javascript:alert(1)" };
    expect(validateLinks(bad)).toMatchObject({ ok: false });
    const twice = doc();
    twice.items.push({ id: "a", kind: "heading", title: "again" });
    expect(validateLinks(twice)).toMatchObject({ ok: false, issues: [{ message: "Two items share the id a." }] });
    const backwards = doc();
    backwards.items[0] = { id: "a", kind: "link", title: "Sale", url: "https://x.co", from: "2026-12-20", until: "2026-12-10" };
    expect(validateLinks(backwards)).toMatchObject({ ok: false });
    const picture = doc();
    picture.items[0] = { id: "a", kind: "link", title: "x", url: "https://x.co", image: "data:image/png;base64,AAA" };
    expect(validateLinks(picture).ok).toBe(false);
  });
  it("shows a link only inside its dates, and never when hidden", () => {
    const sale = { id: "s", kind: "link" as const, title: "Sale", url: "https://x.co", from: "2026-12-20", until: "2026-12-24" };
    expect(showsOn(sale, "2026-12-19")).toBe(false);
    expect(showsOn(sale, "2026-12-20")).toBe(true);
    expect(showsOn(sale, "2026-12-24")).toBe(true);
    expect(showsOn(sale, "2026-12-25")).toBe(false);
    expect(showsOn({ ...sale, from: undefined, until: undefined, hidden: true }, "2026-12-20")).toBe(false);
    expect(scheduleNote(sale, "2026-12-15")).toBe("Shows 20 Dec to 24 Dec");
    expect(scheduleNote(sale, "2026-12-22")).toBe("Until 24 Dec");
    expect(scheduleNote(sale, "2026-12-30")).toBe("Ended 24 Dec");
  });
  it("moves items, makes fresh ids and writes a stable file", () => {
    expect(moveItem(doc(), 2, 0).items.map((i) => i.id)).toEqual(["b", "a", "h"]);
    expect(moveItem(doc(), 0, 9).items.map((i) => i.id)).toEqual(["h", "b", "a"]);
    const seq = [0, 0.5];
    const d = doc();
    d.items[0]!.id = "l00000";
    expect(newLinkId(d, () => seq.shift() ?? 0.7)).not.toBe("l00000");
    expect(linksToFile(doc()).endsWith("}\n")).toBe(true);
  });
  it("starts from the site's name and the profiles it knows", () => {
    const s = starterLinks("aoost", [
      { network: "instagram", url: "https://instagram.com/aoost" },
      { network: "myspace", url: "https://myspace.com/x" },
    ]);
    expect(s.profile.name).toBe("aoost");
    expect(s.socials).toEqual([{ network: "instagram", url: "https://instagram.com/aoost" }]);
    expect(validateLinks(s).ok).toBe(true);
  });
});

describe("picture frames", () => {
  it("writes the CSS for zoom, position and fit, and nothing for the default", async () => {
    const { frameStyle } = await import("./links");
    expect(frameStyle(undefined)).toBe("");
    expect(frameStyle({ zoom: 1, x: 50, y: 50 })).toBe("");
    expect(frameStyle({ fit: "whole", zoom: 0.72, x: 50, y: 50 })).toBe("object-fit:contain;transform:scale(0.72);transform-origin:50% 50%");
    expect(frameStyle({ zoom: 2, x: 30, y: 10 })).toBe("object-position:30% 10%;transform:scale(2);transform-origin:30% 10%");
  });
  it("the demo's Aerobotics page is valid", async () => {
    const { DEMO_LINKS } = await import("../demo/links");
    expect(validateLinks(DEMO_LINKS).ok).toBe(true);
    expect(validateLinks({ ...DEMO_LINKS, profile: { ...DEMO_LINKS.profile, avatarFrame: { zoom: 9, x: 50, y: 50 } } }).ok).toBe(false);
  });

  it("applies a theme to the look and the picture, and keeps the content", () => {
    const d = applyPreset(doc(), "aerobotics");
    expect(d.look).toMatchObject({ theme: "classic", font: "nunito-sans", button: "#2658CB", background: "#FFFFFF" });
    expect(d.profile).toMatchObject({ name: "aoost", avatarShape: "plain", handle: true });
    expect(d.items).toEqual(doc().items);
    expect(presetOf(d)).toBe("aerobotics");
    expect(presetOf({ ...d, look: { ...d.look, button: "#000000" } })).toBe(null);
    expect(presetOf(applyPreset(d, "aoost-light"))).toBe("aoost-light");
    expect(presetOf(doc())).toBe("aoost-light");
    expect(applyPreset(d, "nope")).toBe(d);
    for (const p of LINK_PRESETS) expect(validateLinks(applyPreset(doc(), p.id)).ok).toBe(true);
    expect(validateLinks({ ...d, look: { ...d.look, button: "blue" } }).ok).toBe(false);
  });

  it("picks readable text for a button colour", () => {
    expect(textOn("#2658CB")).toBe("#FFFFFF");
    expect(textOn("#141516")).toBe("#FFFFFF");
    expect(textOn("#F4F4F0")).toBe("#141516");
    expect(textOn("#FFD400")).toBe("#141516");
  });
});
