/**
 * Web push without a payload (RFC 8030 + VAPID, RFC 8292): the push only wakes the editor app's
 * service worker, which then reads the newest notice from the inbox and shows it. Sending no
 * payload means nothing to encrypt, so all this needs is a signed VAPID token.
 *
 * The key is one Worker secret, VAPID_KEY: a P-256 private key as JWK (scripts/vapid-key.mjs makes
 * one). The public half (its x and y) is what the browser subscribes with.
 */
export type PushSubscriptionJson = { endpoint: string; keys?: { p256dh?: string; auth?: string } };
type Jwk = JsonWebKey & { x: string; y: string; d: string };

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

export function parseVapidKey(secret: string | undefined): Jwk | null {
  if (!secret) return null;
  try {
    const k = JSON.parse(secret) as Jwk;
    return k.kty === "EC" && k.crv === "P-256" && k.x && k.y && k.d ? k : null;
  } catch {
    return null;
  }
}

/** The public key the browser needs (uncompressed point, base64url): 0x04 ‖ x ‖ y. */
export function vapidPublicKey(k: Jwk): string {
  const x = fromB64url(k.x);
  const y = fromB64url(k.y);
  const out = new Uint8Array(65);
  out[0] = 4;
  out.set(x, 1);
  out.set(y, 33);
  return b64url(out);
}

/** A VAPID token for one push service (aud = its origin), valid 12 hours. */
export async function vapidToken(k: Jwk, endpoint: string, subject: string, now = Date.now()): Promise<string> {
  const enc = new TextEncoder();
  const header = b64url(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64url(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })));
  const key = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: k.x, y: k.y, d: k.d, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(`${header}.${claims}`)));
  return `${header}.${claims}.${b64url(sig)}`;
}

/** Only real push services: https, and not this site or a private address. */
export const pushEndpointOk = (endpoint: unknown): endpoint is string => {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return false;
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && !/^(localhost|127\.|10\.|192\.168\.|169\.254\.|\[)/.test(u.hostname) && !u.hostname.endsWith("alexoostendurp.com");
  } catch {
    return false;
  }
};

/** Wake one subscription. "gone" means the browser dropped it: forget it. `detail` says what the push service answered. */
export async function sendPush(sub: PushSubscriptionJson, k: Jwk, subject: string, urgency: "normal" | "high" = "normal"): Promise<{ result: "ok" | "gone" | "failed"; detail: string }> {
  try {
    const token = await vapidToken(k, sub.endpoint, subject);
    const res = await fetch(sub.endpoint, { method: "POST", body: "", headers: { Authorization: `vapid t=${token}, k=${vapidPublicKey(k)}`, TTL: "86400", Urgency: urgency } });
    const detail = `${new URL(sub.endpoint).hostname} ${res.status}${res.ok ? "" : ": " + (await res.text()).slice(0, 200)}`;
    if (!res.ok) console.error("push", detail);
    if (res.status === 404 || res.status === 410) return { result: "gone", detail };
    return { result: res.ok ? "ok" : "failed", detail };
  } catch (e) {
    const detail = `couldn't send: ${e instanceof Error ? e.message : String(e)}`;
    console.error("push", detail);
    return { result: "failed", detail };
  }
}
