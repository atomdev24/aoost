import { describe, expect, it } from "vitest";
import { focusStyle } from "./focus.js";

describe("focusStyle (calmer focus)", () => {
  it("leaves the section in focus untouched", () => {
    expect(focusStyle(0)).toEqual({ transform: "", filter: "" });
  });
  it("only shrinks a touch and dims sections out of focus, with no blur, grey or fade", () => {
    const s = focusStyle(1);
    expect(s).toEqual({ transform: "scale(0.9750)", filter: "brightness(0.650)" });
    expect(s.filter).not.toMatch(/blur|grayscale/);
    expect(s).not.toHaveProperty("opacity");
  });
});
