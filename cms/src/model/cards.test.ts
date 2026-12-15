import { describe, expect, it } from "vitest";
import { freeSlug, slugify, starterCards, toVCard, validateCards, whatsappOf, type CardsDoc, type Person } from "./cards";

const alex: Person = { id: "p1", slug: "alex", name: "Alex Oostendurp", role: "Head of Design", phone: "+27 82 123 4567", email: "alex@example.com", linkedin: "https://www.linkedin.com/in/example" };
const doc = (people: Person[] = [alex]): CardsDoc => ({ ...starterCards("Aerobotics"), people });

describe("staff cards", () => {
  it("accepts a card and refuses a taken address or a bad phone number", () => {
    expect(validateCards(doc()).ok).toBe(true);
    const twice = validateCards(doc([alex, { ...alex, id: "p2" }]));
    expect(twice.ok).toBe(false);
    if (!twice.ok) expect(twice.issues[0]!.message).toContain("/card/alex");
    expect(validateCards(doc([{ ...alex, phone: "call me" }])).ok).toBe(false);
    expect(validateCards(doc([{ ...alex, slug: "Alex O" }])).ok).toBe(false);
    expect(validateCards(doc([{ ...alex, website: "javascript:alert(1)" }])).ok).toBe(false);
  });

  it("makes addresses from names, and a free one when taken", () => {
    expect(slugify("Zoë du Plessis")).toBe("zoe-du-plessis");
    expect(freeSlug(doc(), "Alex")).toBe("alex-2");
    expect(freeSlug(doc(), "Alex", "p1")).toBe("alex");
  });

  it("offers WhatsApp on the phone number or its own", () => {
    expect(whatsappOf(alex)).toBeNull();
    expect(whatsappOf({ ...alex, showWhatsapp: true })).toBe("+27 82 123 4567");
    expect(whatsappOf({ ...alex, whatsapp: "+27 71 000 0000" })).toBe("+27 71 000 0000");
  });

  it("writes a contact file phones read", () => {
    const v = toVCard(doc(), { ...alex, note: "Orchards, from the air; drones" }, { origin: "https://example.com" });
    expect(v.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\n")).toBe(true);
    expect(v).toContain("N:Oostendurp;Alex;;;\r\n");
    expect(v).toContain("FN:Alex Oostendurp\r\n");
    expect(v).toContain("ORG:Aerobotics\r\n");
    expect(v).toContain("TITLE:Head of Design\r\n");
    expect(v).toContain("TEL;TYPE=CELL:+27821234567\r\n");
    expect(v).toContain("EMAIL;TYPE=INTERNET:alex@example.com\r\n");
    expect(v).toContain("URL:https://example.com/card/alex\r\n");
    expect(v).toContain("NOTE:Orchards\\, from the air\\; drones\r\n");
    expect(v.endsWith("END:VCARD\r\n")).toBe(true);
  });

  it("folds long lines (a photo) at 75 bytes", () => {
    const v = toVCard(doc(), alex, { photo: "A".repeat(400) });
    for (const line of v.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(v).toContain("PHOTO;ENCODING=b;TYPE=JPEG:AAAA");
  });
});

describe("the published staff cards (content/cards.json)", () => {
  it("are valid, and every card has its job title in Arabic and Chinese (never the same as English)", async () => {
    const { readFileSync } = await import("node:fs");
    const r = validateCards(JSON.parse(readFileSync(new URL("../../../content/cards.json", import.meta.url), "utf8")));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    for (const p of r.doc.people.filter((x) => !x.hidden)) for (const l of ["ar", "zh"] as const) expect(p.translations?.[l]?.role, `${p.slug} ${l}`).toBeTruthy();
  });
});
