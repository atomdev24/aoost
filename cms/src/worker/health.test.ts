import { afterEach, describe, expect, it, vi } from "vitest";
import { demoSite } from "../demo/site";
import { createNode, createSection } from "../model/page-ops";
import { siteToFiles, type Site } from "../schema";
import type { Env } from "./env";
import { healthTick } from "./health";

function fakeEnv(site: Site, pages: Record<string, number>) {
  const kv = new Map<string, unknown>();
  const draft = {
    kvGet: async (k: string) => kv.get(k) ?? null,
    kvPut: async (k: string, v: unknown) => void kv.set(k, v),
    deployWaitingSince: async () => null,
  };
  const env = {
    ASSETS: {
      fetch: async (req: Request | string) => {
        const u = new URL(typeof req === "string" ? req : req.url);
        if (u.pathname === "/_published.json") return Response.json(siteToFiles(site));
        if (u.pathname === "/_links.json") return new Response("", { status: 404 });
        return new Response("", { status: pages[u.pathname] ?? 200 });
      },
    },
    DRAFT: { idFromName: () => "x", get: () => draft },
  } as unknown as Env;
  return { env, kv };
}

afterEach(() => vi.unstubAllGlobals());

describe("health tick", () => {
  it("finds a missing page and a dead link, and tells each once", async () => {
    const site: Site = {
      ...demoSite(),
      pages: [...demoSite().pages, { ...demoSite().pages[0]!, id: "chk", slug: "/chk", title: "Check", isHome: false, status: "published", sections: [createSection("flow", { children: [createNode("Text", { id: "t", content: { text: "[x](https://dead.example/a)" } })] })], overlays: [], translations: undefined } as Site["pages"][number]],
    };
    vi.stubGlobal("fetch", async (u: string) => new Response("", { status: String(u).includes("dead.example") ? 404 : 200 }));
    const { env, kv } = fakeEnv(site, { "/chk": 404 });
    const first = await healthTick(env, { newRound: true, now: 1 });
    expect(first.problems.some((p) => p.startsWith("/chk"))).toBe(true);
    // Outside links need a second try before they count.
    expect(first.problems.some((p) => p.includes("dead.example"))).toBe(false);
    const second = await healthTick(env, { newRound: true, now: 2 });
    expect(second.problems.some((p) => p.includes("dead.example"))).toBe(true);
    const state = kv.get("health") as { told: string[] };
    expect(state.told).toContain("link:/chk");
    expect(state.told).toContain("link:https://dead.example/a");
  });

  it("does nothing in the demo", async () => {
    const { env } = fakeEnv(demoSite(), {});
    expect(await healthTick({ ...env, IS_DEMO: "1" })).toEqual({ problems: [] });
  });
});
