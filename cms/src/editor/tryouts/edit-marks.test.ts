// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { demoSite } from "../../demo/site";
import { markLabel } from "./EditMarks";
import { clearEditMarks, getEditMarks, liveMarks, MARK_LIFE_MS, noteEdit, useEditMarks, whoIs } from "./edit-marks";

describe("others' edits", () => {
  const page = demoSite().pages.find((p) => p.id === "about-us")!;
  const block = page.sections[0]!.children[0]!.id;
  it("names Claude in Claude's colour, and someone unknown plainly", () => {
    expect(whoIs("mcp")).toEqual({ name: "Claude", color: "#D97757" });
    expect(whoIs("nobody-here").name).toBe("Someone");
  });
  it("marks changed blocks on their page, newest edit wins, and lets old marks fall away", () => {
    clearEditMarks();
    noteEdit("mcp", [block, "not-on-any-page"], [page], 1000);
    noteEdit("other", [block], [page], 2000);
    const marks = getEditMarks();
    expect(marks).toHaveLength(1);
    expect(marks[0]).toMatchObject({ id: block, pageId: "about-us", name: "Someone", at: 2000 });
    expect(liveMarks(marks, 2000 + MARK_LIFE_MS - 1)).toHaveLength(1);
    expect(liveMarks(marks, 2000 + MARK_LIFE_MS)).toHaveLength(0);
  });
  it("says how long ago", () => {
    expect(markLabel("Priya", 0, 20_000)).toBe("Priya · just now");
    expect(markLabel("Priya", 0, 3 * 60_000 + 5)).toBe("Priya · 3 min ago");
  });
  void useEditMarks;
});
