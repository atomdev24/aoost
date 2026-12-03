import { describe, expect, it } from "vitest";
import { blocked, LIMIT, note } from "./guard";
import { secure } from "./http";
import type { Env } from "./env";

/** A draft store that only does the time-limited key/value part. */
function fakeEnv(): Env {
  const kv = new Map<string, { v: unknown; exp: number }>();
  const stub = {
    kvGet: async (k: string) => {
      const row = kv.get(k);
      return row && (!row.exp || row.exp > Date.now()) ? row.v : null;
    },
    kvPut: async (k: string, v: unknown, ttl: number) => void kv.set(k, { v, exp: ttl ? Date.now() + ttl : 0 }),
  };
  return { DRAFT: { idFromName: () => "id", get: () => stub } } as unknown as Env;
}
const from = (ip: string) => new Request("https://x.dev/api/login", { method: "POST", headers: { "CF-Connecting-IP": ip } });

describe("password-guess throttle", () => {
  it("blocks one address after the limit, not others", async () => {
    const env = fakeEnv();
    for (let i = 0; i < LIMIT; i++) {
      expect(await blocked(from("1.1.1.1"), env)).toBe(false);
      await note(from("1.1.1.1"), env);
    }
    expect(await blocked(from("1.1.1.1"), env)).toBe(true);
    expect(await blocked(from("2.2.2.2"), env)).toBe(false);
    expect(await blocked(from("1.1.1.1"), env, "register", 20)).toBe(false); // separate counters
  });
  it("does nothing without a store (unit tests, local tools)", async () => {
    const env = {} as Env;
    await note(from("1.1.1.1"), env);
    expect(await blocked(from("1.1.1.1"), env, "auth", 0)).toBe(false);
  });
});

describe("safety headers", () => {
  const url = (p: string) => new URL(`https://x.dev${p}`);
  it("adds them, and stops other sites framing the editor", () => {
    const h = secure(new Response("hi"), url("/admin/")).headers;
    expect(h.get("X-Content-Type-Options")).toBe("nosniff");
    expect(h.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(h.get("Strict-Transport-Security")).toContain("max-age=");
    expect(h.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(h.get("Content-Security-Policy")).toBe("frame-ancestors 'self'");
  });
  it("keeps headers a response already set", () => {
    const deny = secure(new Response("x", { headers: { "X-Frame-Options": "DENY" } }), url("/oauth/authorize")).headers;
    expect(deny.get("X-Frame-Options")).toBe("DENY");
    expect(deny.get("Content-Security-Policy")).toBe("frame-ancestors 'none'");
    const svg = secure(new Response("x", { headers: { "Content-Security-Policy": "sandbox" } }), url("/media/a.svg")).headers;
    expect(svg.get("Content-Security-Policy")).toBe("sandbox");
    expect(svg.get("X-Frame-Options")).toBeNull();
  });
  it("leaves redirects working and skips HSTS on plain http", () => {
    const r = secure(Response.redirect("https://x.dev/a", 302), new URL("http://localhost/admin"));
    expect(r.status).toBe(302);
    expect(r.headers.get("Location")).toBe("https://x.dev/a");
    expect(r.headers.get("Strict-Transport-Security")).toBeNull();
  });
});
