import { describe, expect, it } from "vitest";
import { demoSite } from "../demo/site";
import type { Site } from "../schema";
import { daysBefore, eventNews, featureInLinks, pageSchedule, windowAnswer } from "./events";
import { starterLinks } from "./links";

const withEvent = (extra: Record<string, unknown>): Site => ({
  ...demoSite(),
  pages: [...demoSite().pages, { ...demoSite().pages[0]!, id: "expo", slug: "/expo", title: "Fruit Logistica", isHome: false, status: "published", kind: "campaign", sections: [], overlays: [], translations: undefined, ...extra } as Site["pages"][number]],
});

describe("event pages", () => {
  it("writes each campaign's window", () => {
    expect(pageSchedule(withEvent({ publishAt: "2027-01-29", unpublishAt: "2027-02-06", afterEnd: "/thanks" }))["/expo"]).toEqual({ from: "2027-01-29", until: "2027-02-06", then: "/thanks" });
    expect(pageSchedule(withEvent({}))["/expo"]).toBeUndefined();
  });

  it("answers by the day", () => {
    const w = { from: "2027-01-29", until: "2027-02-06", then: "/thanks" };
    expect(windowAnswer(w, "2027-01-28")).toBe("early");
    expect(windowAnswer(w, "2027-01-29")).toBeNull();
    expect(windowAnswer(w, "2027-02-06")).toBeNull();
    expect(windowAnswer(w, "2027-02-07")).toEqual({ redirect: "/thanks" });
    expect(windowAnswer({ until: "2027-02-06" }, "2027-02-07")).toBe("gone");
    // Files written before windows: just the end day.
    expect(windowAnswer("2027-02-06", "2027-02-07")).toBe("gone");
  });

  it("puts the event first in the link in bio, once", () => {
    const page = { id: "expo", title: "Fruit Logistica", slug: "/expo", publishAt: "2027-01-29", unpublishAt: "2027-02-06" };
    let doc = featureInLinks(starterLinks("x", []), page);
    expect(doc.items[0]).toMatchObject({ id: "event-expo", url: "/expo", from: "2027-01-29", until: "2027-02-06" });
    doc = featureInLinks({ ...doc, items: [...doc.items.slice(1), { ...doc.items[0]!, title: "Meet us in Berlin" } as (typeof doc.items)[number]] }, { ...page, unpublishAt: "2027-02-07" });
    expect(doc.items.filter((i) => i.id === "event-expo")).toHaveLength(1);
    expect(doc.items[0]).toMatchObject({ title: "Meet us in Berlin", until: "2027-02-07" });
  });

  it("tells on the go-live day and the day after the end", () => {
    const site = withEvent({ publishAt: "2027-01-29", unpublishAt: "2027-02-06", afterEnd: "/thanks" });
    expect(eventNews(site, "2027-01-29").map((n) => n.title)).toEqual(["Fruit Logistica is live"]);
    expect(eventNews(site, "2027-02-07")[0]).toMatchObject({ title: "Fruit Logistica has ended", url: "/thanks" });
    expect(eventNews(site, "2027-02-01")).toEqual([]);
    expect(daysBefore("2027-02-05", 7)).toBe("2027-01-29");
  });
});
