import { describe, expect, it } from "vitest";
import { orderIndex } from "./arrange";

describe("orderIndex", () => {
  it("moves a layer forward, back, to the front or to the back", () => {
    expect(orderIndex(1, 4, "forward")).toBe(2);
    expect(orderIndex(1, 4, "backward")).toBe(0);
    expect(orderIndex(1, 4, "front")).toBe(3);
    expect(orderIndex(1, 4, "back")).toBe(0);
    expect(orderIndex(3, 4, "forward")).toBeNull();
    expect(orderIndex(0, 4, "back")).toBeNull();
  });
});
