import { describe, expect, it } from "vitest";
import { allowedRedirect, CLIENT_PENDING_TTL, CLIENT_TTL, oauthRoute, resourceMetadataUrl, sha256 } from "./oauth";
import type { Env } from "./env";

describe("oauth helpers", () => {
  it("accepts https redirects and local http ones only", () => {
    expect(allowedRedirect("https://claude.ai/api/mcp/auth_callback")).toBe(true);
    expect(allowedRedirect("http://localhost:6274/callback")).toBe(true);
    expect(allowedRedirect("http://127.0.0.1/cb")).toBe(true);
    expect(allowedRedirect("http://evil.example/cb")).toBe(false);
    expect(allowedRedirect("javascript:alert(1)")).toBe(false);
    expect(allowedRedirect("not a url")).toBe(false);
  });

  it("hashes like PKCE S256 (RFC 7636 example)", async () => {
    expect(await sha256("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });

  it("points clients at the protected-resource metadata", () => {
    expect(resourceMetadataUrl("https://alexoostendurp.com")).toBe("https://alexoostendurp.com/.well-known/oauth-protected-resource");
  });
});

describe("connector registrations", () => {
  function storeEnv() {
    const kv = new Map<string, { v: unknown; exp: number }>();
    const stub = {
      kvGet: async (k: string) => {
        const row = kv.get(k);
        return row && (!row.exp || row.exp > Date.now()) ? row.v : null;
      },
      kvPut: async (k: string, v: unknown, ttl: number) => void kv.set(k, { v, exp: ttl ? Date.now() + ttl : 0 }),
      kvDelete: async (k: string) => void kv.delete(k),
    };
    const env = { AUTH_MODE: "password", EDITOR_PASSWORD: "howdy", ACCESS_TEAM_DOMAIN: "", ACCESS_AUD: "", DRAFT: { idFromName: () => "id", get: () => stub } } as unknown as Env;
    return { env, kv };
  }
  const left = (kv: Map<string, { exp: number }>, id: string) => kv.get(`oauth:client:${id}`)!.exp - Date.now();
  const DAY = 86400_000;

  it("forgets an app nobody approves after a day, and keeps an approved one while it's used", async () => {
    const { env, kv } = storeEnv();
    const origin = "https://x.dev";
    const reg = await oauthRoute(new Request(`${origin}/oauth/register`, { method: "POST", body: JSON.stringify({ redirect_uris: ["https://claude.ai/cb"], client_name: "Claude" }) }), env, new URL(`${origin}/oauth/register`));
    const { client_id } = (await reg!.json()) as { client_id: string };
    expect(left(kv, client_id)).toBeLessThanOrEqual(CLIENT_PENDING_TTL);
    expect(left(kv, client_id)).toBeGreaterThan(CLIENT_PENDING_TTL - 5000);

    // Alex approves it with the editor password.
    const verifier = "v".repeat(50);
    const form = new URLSearchParams({ client_id, redirect_uri: "https://claude.ai/cb", response_type: "code", code_challenge: await sha256(verifier), code_challenge_method: "S256", password: "howdy", decision: "allow" });
    const authUrl = `${origin}/admin/oauth/authorize`;
    const approved = await oauthRoute(new Request(authUrl, { method: "POST", body: form }), env, new URL(authUrl));
    expect(approved!.status).toBe(302);
    expect(left(kv, client_id)).toBeGreaterThan(CLIENT_PENDING_TTL);
    expect(left(kv, client_id)).toBeLessThanOrEqual(CLIENT_TTL);

    // Its token exchange keeps the registration for another CLIENT_TTL.
    kv.get(`oauth:client:${client_id}`)!.exp = Date.now() + DAY;
    const code = new URL(approved!.headers.get("Location")!).searchParams.get("code")!;
    const tokUrl = `${origin}/oauth/token`;
    const tok = await oauthRoute(new Request(tokUrl, { method: "POST", body: new URLSearchParams({ grant_type: "authorization_code", code, client_id, redirect_uri: "https://claude.ai/cb", code_verifier: verifier }) }), env, new URL(tokUrl));
    expect(tok!.status).toBe(200);
    expect(left(kv, client_id)).toBeGreaterThan(CLIENT_TTL - 5000);
  });
});
