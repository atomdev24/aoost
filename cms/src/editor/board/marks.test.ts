import { describe, expect, it } from "vitest";
import { hiddenList, marksFrom } from "./marks";

describe("board marks", () => {
  it("keeps everything on unless switched off; edit outlines show on hover by default", () => {
    expect(marksFrom(null)).toEqual({ comments: true, changes: true, motion: true, edits: true, editsAlways: false });
    expect(marksFrom({ motion: false, junk: 1 })).toEqual({ comments: true, changes: true, motion: false, edits: true, editsAlways: false });
    expect(marksFrom({ editsAlways: true }).editsAlways).toBe(true);
  });
  it("lists what's hidden for the frames", () => {
    expect(hiddenList({ comments: true, changes: false, motion: false, edits: true, editsAlways: false })).toBe("changes motion editsAlways");
  });
});
