import { describe, expect, it } from "vitest";
import { demoSite } from "../demo/site";
import type { Site } from "../schema";
import { createNode, createSection } from "./page-ops";
import { dismiss, staleSummary, watch, type WatchState } from "./translation-watch";

const site = (en: string, es?: string, fr?: string): Site => ({
  ...demoSite(),
  pages: [
    {
      ...demoSite().pages[0]!,
      id: "home",
      title: "Home",
      sections: [createSection("flow", { children: [createNode("Text", { id: "t", content: { text: en } })] })],
      overlays: [],
      translations: {
        ...(es ? { es: { status: "published" as const, content: { t: { text: es } } } } : {}),
        ...(fr ? { fr: { status: "draft" as const, content: { t: { text: fr } } } } : {}),
      },
    } as Site["pages"][number],
  ],
});

describe("translation watch", () => {
  it("starts with a snapshot and nothing stale", () => {
    const r = watch({ snap: null, stale: [] }, site("Hi", "Hola"), 1);
    expect(r.fresh).toEqual([]);
    expect(r.state.snap).not.toBeNull();
  });

  it("marks each translated language when the main words change", () => {
    let s: WatchState = watch({ snap: null, stale: [] }, site("Hi", "Hola", "Salut"), 1).state;
    const r = watch(s, site("Hello there", "Hola", "Salut"), 2);
    expect(r.fresh.map((x) => x.lang).sort()).toEqual(["es", "fr"]);
    s = r.state;
    // Running again with no change keeps them, without telling again.
    const again = watch(s, site("Hello there", "Hola", "Salut"), 3);
    expect(again.fresh).toEqual([]);
    expect(again.state.stale).toHaveLength(2);
    // Spanish gets updated: only French is left.
    const fixed = watch(again.state, site("Hello there", "Hola a todos", "Salut"), 4);
    expect(fixed.state.stale.map((x) => x.lang)).toEqual(["fr"]);
  });

  it("doesn't flag a language translated in the same change", () => {
    const s = watch({ snap: null, stale: [] }, site("Hi", "Hola"), 1).state;
    expect(watch(s, site("Hello", "Hola!"), 2).fresh).toEqual([]);
  });

  it("can be marked still right, and summarised per page", () => {
    let s = watch({ snap: null, stale: [] }, site("Hi", "Hola", "Salut"), 1).state;
    s = watch(s, site("Hello", "Hola", "Salut"), 2).state;
    expect(staleSummary(s.stale, site("Hello"))).toEqual(["Home: Spanish, French (1 block)"]);
    s = dismiss(s, [{ pageId: "home", nodeId: "t", lang: "es" }]);
    expect(s.stale.map((x) => x.lang)).toEqual(["fr"]);
  });
});
