// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Site } from "../../schema";

const calls: string[] = [];
const published: Site[] = [];
vi.mock("../api", () => ({
  ApiError: class extends Error {},
  api: {
    ops: vi.fn(async () => ({ version: 1 })),
    publish: vi.fn(async (msg?: string) => {
      calls.push(msg ?? "publish");
      published.push(store.getState().site);
      return { commit: null, url: null, changed: [] };
    }),
  },
}));
vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ site: live }), { status: 200 })));

import * as store from "../store";
import { getPublish, publish, undoPublish, UNDO_MS } from "./publish";

const site = (title: string) => ({ pages: [{ id: "home", title, isHome: true }] }) as unknown as Site;
const live = site("Live before");

describe("undo publish", () => {
  beforeEach(() => {
    calls.length = 0;
    published.length = 0;
    store.initStore(site("Draft"), true);
  });

  it("offers undo after a publish, then puts the old version live and keeps the edits as a draft", async () => {
    const edits = store.getState().site;
    const api = (await import("../api")).api as unknown as { publish: ReturnType<typeof vi.fn> };
    api.publish.mockResolvedValueOnce({ commit: "abc", url: null, changed: [] });
    vi.stubGlobal("fetch", vi.fn(async (u: string) => (String(u).includes("published") ? new Response(JSON.stringify({ site: live })) : new Response(JSON.stringify({ state: "success" })))));
    await publish(2);
    const u = getPublish().undo;
    expect(u?.before).toEqual(live);
    expect(u?.count).toBe(2);
    expect(u!.until - Date.now()).toBeLessThanOrEqual(UNDO_MS);

    const before = store.getState().past.length;
    expect(await undoPublish()).toBe(true);
    expect(published.at(-1)).toEqual(live);
    expect(calls.at(-1)).toMatch(/^Undo publish/);
    expect(store.getState().site).toBe(edits);
    expect(store.getState().unpublished).toBe(true);
    expect(store.getState().past.length).toBe(before);
    expect(getPublish().undo).toBeNull();
    expect(await undoPublish()).toBe(false);
  });
});
