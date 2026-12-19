import { describe, expect, it } from "vitest";
import { addObject, backdropRect, panBackdrop, applyPatch, defaultView, objectNames, objectsOf, removeObject, LOOKS, MODELS, newViewId, panBy, panLimit, PoseView, validatePoses, VIEWS, wrapAngle } from "./poses";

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
  it("holds several models, each posed on its own", () => {
    let v = defaultView("skull");
    expect(objectsOf(v)).toHaveLength(1);
    let r = addObject(v, 0);
    v = r.view;
    expect(r.index).toBe(1);
    expect(v.zoom).toBe(0.5);
    r = addObject(v, 1);
    v = r.view;
    expect(v.zoom).toBe(0.35);
    const xs = objectsOf(v).map((o) => o.x);
    expect(new Set(xs).size).toBe(3);
    expect(objectNames(v)).toEqual(["Skull 1", "Skull 2", "Skull 3"]);
    expect(PoseView.safeParse(v).success).toBe(true);
    // A pose change goes to one model; zoom goes to the view.
    v = applyPatch(v, 2, { turn: 90, zoom: 0.3 });
    expect(objectsOf(v).map((o) => o.turn)).toEqual([-30, -30, 90]);
    expect(v.zoom).toBe(0.3);
    v = applyPatch(v, 1, { model: "clover" });
    expect(objectNames(v)).toEqual(["Skull 1", "Clover", "Skull 2"]);
    // Removing the first one moves the next into its place.
    v = removeObject(v, 0);
    expect(objectsOf(v).map((o) => o.model)).toEqual(["clover", "skull"]);
    expect(removeObject(removeObject(v, 1), 0).more).toEqual([]);
  });
  it("places a backdrop picture like object-fit cover, and pans it within its edges", () => {
    const b = { url: "/m/a.jpg", x: 50, y: 50, zoom: 1 };
    expect(backdropRect(b, 2000, 1000, 100, 100)).toEqual({ x: -50, y: 0, w: 200, h: 100 });
    expect(panBackdrop(b, 50, 0, 2000, 1000, 100, 100)).toEqual({ x: 0, y: 50 });
    expect(panBackdrop(b, -500, 0, 2000, 1000, 100, 100)).toEqual({ x: 100, y: 50 });
    expect(PoseView.safeParse({ ...defaultView(), backdrop: b, shadow: "drop", shadowStrength: 0.5 }).success).toBe(true);
  });
});
