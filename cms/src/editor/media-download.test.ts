import { describe, expect, it } from "vitest";
import { downloadUrl } from "./media";

describe("downloadUrl", () => {
  it("asks for the original as a download", () => {
    expect(downloadUrl({ url: "/media/2026/cover-ab12.png" })).toBe("/media/2026/cover-ab12.png?download");
    expect(downloadUrl({ url: "/media/2026/cover-ab12.png?w=480" })).toBe("/media/2026/cover-ab12.png?download");
  });
});
