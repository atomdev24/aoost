// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Site } from "../../schema";

vi.mock("../api", () => ({ ApiError: class extends Error {}, api: { ops: vi.fn(async () => ({ version: 1 })) } }));

import * as store from "../store";
import { orderSelection } from "./actions";

const n = (id: string) => ({ id, type: "Shape", content: {}, style: {} });
const site = () =>
  ({ pages: [{ id: "home", title: "Home", isHome: true, sections: [{ id: "s", kind: "canvas", children: ["a", "b", "c", "d"].map(n), style: {} }], overlays: [] }], globals: [] }) as unknown as Site;
const order = () => store.currentPage(store.getState()).sections[0]!.children.map((x) => x.id).join("");

describe("orderSelection", () => {
  beforeEach(() => store.initStore(site(), false));

  it("brings one layer forward, to the front, back and to the back", () => {
    store.setSelection(["b"]);
    orderSelection("forward");
    expect(order()).toBe("acbd");
    orderSelection("front");
    expect(order()).toBe("acdb");
    orderSelection("back");
    expect(order()).toBe("bacd");
    expect(orderSelection("backward")).toBe(false);
  });

  it("keeps several selected layers in their order", () => {
    store.setSelection(["a", "c"]);
    orderSelection("front");
    expect(order()).toBe("bdac");
    orderSelection("back");
    expect(order()).toBe("acbd");
  });

  it("is one undo step", () => {
    store.setSelection(["a"]);
    orderSelection("front");
    store.undo();
    expect(order()).toBe("abcd");
  });
});
