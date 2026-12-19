import { describe, expect, it } from "vitest";
import { defaultView, LOOKS, MODELS, newViewId, panBy, panLimit, PoseView, validatePoses, VIEWS, wrapAngle } from "./poses";

describe("poses", () => {
  it("a fresh view of every model is valid", () => {
    for (const m of MODELS) expect(PoseView.safeParse(defaultView(m)).success).toBe(true);
  });
  it("every look and quick view gives a valid view", () => {
    for (const l of LOOKS) expect(PoseView.safeParse({ ...defaultView(), ...l.patch }).success).toBe(true);
    for (const q of VIEWS) expect(PoseView.safeParse({ ...defaultView(), ...q }).success).toBe(true);
  });
  it("refuses two views with one id, and bad colours", () => {
    const v = { ...defaultView(), id: "view-1" };
    expect(validatePoses({ views: [v, v] }).ok).toBe(false);
    expect(validatePoses({ views: [{ ...v, ink: "black" }] }).ok).toBe(false);
    expect(validatePoses({ views: [v] }).ok).toBe(true);
  });
  it("new ids skip taken ones", () => {
    expect(newViewId({ views: [{ ...defaultView(), id: "view-2" }] })).toBe("view-3");
    expect(newViewId({ views: [] })).toBe("view-1");
  });
  it("wraps angles into -180..180", () => {
    expect(wrapAngle(190)).toBe(-170);
    expect(wrapAngle(-190)).toBe(170);
    expect(wrapAngle(180)).toBe(180);
    expect(wrapAngle(-180)).toBe(180);
    expect(wrapAngle(45)).toBe(45);
  });
  it("moves further off centre when zoomed in", () => {
    expect(panLimit(0.5)).toBe(1);
    expect(panLimit(2.5)).toBe(2.5);
    expect(panBy({ x: 0.9, y: 0, zoom: 1 }, 0.5, -0.2)).toEqual({ x: 1, y: -0.2 });
    expect(panBy({ x: 0.9, y: 0, zoom: 3 }, 0.5, 0)).toEqual({ x: 1.4, y: 0 });
    expect(PoseView.safeParse({ ...defaultView(), zoom: 4, x: 4, y: -4 }).success).toBe(true);
  });
});
