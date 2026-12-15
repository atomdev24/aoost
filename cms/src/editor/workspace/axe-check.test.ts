import { describe, expect, it } from "vitest";
import type { Result } from "axe-core";
import { summarise } from "./axe-check";

const v = (id: string, impact: Result["impact"], n: number, help = id): Result => ({ id, impact, help, description: "", helpUrl: "", tags: [], nodes: Array.from({ length: n }, () => ({ target: ["p"], html: "", any: [], all: [], none: [] })) }) as unknown as Result;

describe("axe summary", () => {
  it("passes with no violations", () => {
    expect(summarise([], () => "").ok).toBe(true);
  });
  it("counts every element, worst first, in plain words", () => {
    const c = summarise([v("heading-order", "moderate", 1), v("color-contrast", "serious", 3)], () => "Hero");
    expect(c.ok).toBe(false);
    expect(c.title).toBe("4 accessibility problems");
    expect(c.detail.startsWith("Text with too little contrast against its background (3: Hero)")).toBe(true);
  });
  it("falls back to axe's own wording", () => {
    expect(summarise([v("some-rule", "minor", 1, "Axe says so")], () => "").detail).toBe("Axe says so (1)");
  });
});
