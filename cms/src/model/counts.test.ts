import { describe, expect, it } from "vitest";
import { hitKey, reportWeeks, scanKey, sumCounts, weeklyReport } from "./counts";

describe("counts", () => {
  it("takes only known keys", () => {
    expect(hitKey("l:abc-1")).toBe("l:abc-1");
    expect(hitKey("c:jess-smith")).toBe("c:jess-smith");
    expect(hitKey("x:1")).toBeNull();
    expect(hitKey("l:" + "a".repeat(41))).toBeNull();
    expect(hitKey(5)).toBeNull();
  });

  it("keys scans by page", () => {
    expect(scanKey("/card/jess/", "qr")).toBe("q:/card/jess");
    expect(scanKey("/links", "nfc")).toBe("n:/links");
    expect(scanKey("/links", "email")).toBeNull();
    expect(scanKey("/<x>", "qr")).toBeNull();
  });

  it("reports on last Monday to Sunday", () => {
    // Monday 15 Dec 2026, 08:00 in Cape Town.
    const { week, before } = reportWeeks(Date.parse("2026-12-15T06:00:00Z") - 86_400_000);
    expect(week[0]).toBe("2026-12-07");
    expect(week[6]).toBe("2026-12-13");
    expect(before[0]).toBe("2026-11-30");
  });

  it("writes the report with changes against the week before", () => {
    const r = weeklyReport({
      week: ["2026-12-07", "", "", "", "", "", "2026-12-13"],
      visits: [{ path: "/", sessions: 120, scroll: null, activeTime: null, rageClicks: 0, deadClicks: 0, quickBacks: 0, trend: [] }],
      visitsBefore: [{ path: "/", sessions: 100, scroll: null, activeTime: null, rageClicks: 0, deadClicks: 0, quickBacks: 0, trend: [] }],
      counts: sumCounts([{ "l:a": 3, "q:/card/jess": 2 }, { "l:a": 1, "c:jess": 1 }]),
      countsBefore: { "l:a": 2 },
      linkTitles: { a: "Shop" },
      cardNames: { jess: "Jess" },
    });
    expect(r.title).toBe("Week of 07–13 Dec: 120 visits");
    expect(r.body).toContain("Visits: 120 (+20%)");
    expect(r.body).toContain("Link-in-bio clicks: 4 (+100%)");
    expect(r.body).toContain("  Shop  4");
    expect(r.body).toContain("QR scans: 2 (new)");
    expect(r.body).toContain("  Jess  1");
  });
});
