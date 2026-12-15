import { describe, expect, it } from "vitest";
import { authenticate, createSession, logout, safeEqual, sessionCookie, verifySession } from "./auth";
import type { Env } from "./env";

const env = (over: Partial<Env> = {}) => ({ AUTH_MODE: "password", EDITOR_PASSWORD: "howdy", ACCESS_TEAM_DOMAIN: "", ACCESS_AUD: "", ...over }) as Env;
const req = (headers: Record<string, string> = {}) => new Request("https://x.workers.dev/api/editor/site", { headers });

describe("editor auth", () => {
  it("compares strings safely", async () => {
    expect(await safeEqual("a", "a")).toBe(true);
    expect(await safeEqual("a", "b")).toBe(false);
    expect(await safeEqual("a", "aa")).toBe(false);
  });
  it("issues sessions that verify, expire and can't be forged", async () => {
    const token = await createSession("howdy", 1000);
    expect(await verifySession(token, "howdy", 2000)).toBe(true);
    expect(await verifySession(token, "other", 2000)).toBe(false);
    expect(await verifySession(token, "howdy", 1000 + 31 * 86400_000)).toBe(false);
    const [v, exp, sig] = token.split(".");
    expect(await verifySession(`${v}.${Number(exp) + 1}.${sig}`, "howdy", 2000)).toBe(false);
  });
  it("sets an HTTP-only, same-site cookie", () => {
    expect(sessionCookie("t", true)).toMatch(/HttpOnly; SameSite=Strict; Path=\/; Max-Age=\d+; Secure$/);
    expect(sessionCookie("t", false)).not.toContain("Secure");
  });
  it("accepts the session cookie for the editor and the bearer token for /mcp", async () => {
    const token = await createSession("howdy");
    expect(await authenticate(req({ Cookie: `a=b; aoost_session=${token}` }), env())).toMatchObject({ via: "session" });
    expect(await authenticate(req({ Authorization: "Bearer howdy" }), env())).toMatchObject({ via: "bearer" });
  });
  it("rejects everything else", async () => {
    expect(await authenticate(req(), env())).toBeNull();
    expect(await authenticate(req({ Authorization: "Bearer nope" }), env())).toBeNull();
    expect(await authenticate(req({ Cookie: "aoost_session=v1.9999999999999.bad" }), env())).toBeNull();
    expect(await authenticate(req({ Authorization: "Bearer " }), env({ EDITOR_PASSWORD: undefined }))).toBeNull();
  });
  it("in access mode ignores the password and requires an Access JWT", async () => {
    const access = env({ AUTH_MODE: "access", ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com", ACCESS_AUD: "aud" });
    expect(await authenticate(req({ Authorization: "Bearer howdy" }), access)).toBeNull();
    expect(await authenticate(req({ "Cf-Access-Jwt-Assertion": "a.b.c" }), access)).toBeNull();
  });
});

describe("signing out", () => {
  /** A draft store that only does the time-limited key/value part. */
  function storeEnv(): Env {
    const kv = new Map<string, { v: unknown; exp: number }>();
    const stub = {
      kvGet: async (k: string) => {
        const row = kv.get(k);
        return row && (!row.exp || row.exp > Date.now()) ? row.v : null;
      },
      kvPut: async (k: string, v: unknown, ttl: number) => void kv.set(k, { v, exp: ttl ? Date.now() + ttl : 0 }),
    };
    return env({ DRAFT: { idFromName: () => "id", get: () => stub } as unknown as Env["DRAFT"] });
  }

  it("stops that session working anywhere, and leaves other sessions alone", async () => {
    const e = storeEnv();
    const mine = await createSession("howdy");
    const other = await createSession("howdy", Date.now() + 1);
    const withCookie = (t: string) => req({ Cookie: `aoost_session=${t}` });
    expect(await authenticate(withCookie(mine), e)).toMatchObject({ via: "session" });
    const res = await logout(new Request("https://x.workers.dev/api/logout", { method: "POST", headers: { Cookie: `aoost_session=${mine}` } }), e);
    expect(res.headers.get("Set-Cookie")).toContain("Max-Age=0");
    // The same cookie, replayed from somewhere else, no longer signs in.
    expect(await authenticate(withCookie(mine), e)).toBeNull();
    expect(await authenticate(withCookie(other), e)).toMatchObject({ via: "session" });
  });

  it("ignores a forged cookie (nothing is recorded for it)", async () => {
    const e = storeEnv();
    const res = await logout(new Request("https://x.workers.dev/api/logout", { method: "POST", headers: { Cookie: "aoost_session=v1.9999999999999.bad" } }), e);
    expect(res.status).toBe(200);
  });
});
