import { describe, expect, it } from "vitest";
import { addNotice, cleanSettings, MAX_NOTICES, markRead, noticeEmail, unreadCount, type Notice } from "./notify";

const n = (id: string, read = false): Notice => ({ id, at: 1, kind: "release", title: id, level: "info", read });

describe("notify", () => {
  it("adds at the top, replaces the same id and keeps the newest", () => {
    let list: Notice[] = [];
    for (let i = 0; i < MAX_NOTICES + 5; i++) list = addNotice(list, n(`n${i}`));
    expect(list).toHaveLength(MAX_NOTICES);
    expect(list[0]!.id).toBe(`n${MAX_NOTICES + 4}`);
    expect(addNotice([n("a"), n("b")], { ...n("b"), title: "new" }).map((x) => x.title)).toEqual(["new", "a"]);
  });

  it("marks some or all as read", () => {
    const list = [n("a"), n("b"), n("c")];
    expect(unreadCount(markRead(list, ["a"]))).toBe(2);
    expect(unreadCount(markRead(list))).toBe(0);
  });

  it("cleans settings: unknown kinds dropped, missing ones on", () => {
    const s = cleanSettings({ release: { push: false }, junk: { push: false } });
    expect(s.release).toEqual({ push: false, email: true });
    expect(s.health).toEqual({ push: true, email: true });
    expect("junk" in s).toBe(false);
    expect(cleanSettings(null).report.email).toBe(true);
  });

  it("escapes the email and makes links absolute", () => {
    const e = noticeEmail({ title: "<b>x</b>", body: "a & b", url: "/admin/" }, "https://example.com");
    expect(e.html).toContain("&lt;b&gt;x&lt;/b&gt;");
    expect(e.html).toContain("a &amp; b");
    expect(e.text).toContain("https://example.com/admin/");
  });

  it("lays out report rows in the email", () => {
    const e = noticeEmail({ title: "Week", body: "Visits: 24\n  /  23\n  /about  1" }, "https://example.com");
    expect(e.html).toContain("<span>/about</span>");
    expect(e.html).toContain(">23</span>");
  });
});
