import { describe, expect, it } from "vitest";
import { ACTIONS } from "../commands/registry";
import { BLOCK_ITEMS, BOARD_ITEMS, clampCentre, wedgeAt, wedgeSpot } from "./radial";

describe("radial menu", () => {
  it("has eight real actions in each ring, Delete only with a block and never at the top", () => {
    for (const ring of [BLOCK_ITEMS, BOARD_ITEMS]) {
      expect(ring).toHaveLength(8);
      for (const item of ring) expect(ACTIONS.some((a) => a.id === item.id)).toBe(true);
    }
    expect(BOARD_ITEMS.some((i) => i.id === "block.delete")).toBe(false);
    expect(BLOCK_ITEMS.findIndex((i) => i.danger)).toBe(4); // straight down, furthest from a slip
  });
  it("finds the wedge clockwise from the top, and none in the middle", () => {
    expect(wedgeAt(0, -60)).toBe(0);
    expect(wedgeAt(60, 0)).toBe(2);
    expect(wedgeAt(0, 60)).toBe(4);
    expect(wedgeAt(-60, 0)).toBe(6);
    expect(wedgeAt(50, -50)).toBe(1);
    expect(wedgeAt(-50, -50)).toBe(7);
    expect(wedgeAt(5, 5)).toBeNull();
  });
  it("puts each label in its wedge", () => {
    for (let i = 0; i < 8; i++) {
      const p = wedgeSpot(i);
      expect(wedgeAt(p.x, p.y)).toBe(i);
    }
  });
  it("keeps the ring on screen near the edges", () => {
    const c = clampCentre(4, 4, 1440, 900);
    expect(c.x).toBeGreaterThanOrEqual(104);
    expect(c.y).toBeGreaterThanOrEqual(104);
    expect(clampCentre(700, 450, 1440, 900)).toEqual({ x: 700, y: 450 });
  });
});
