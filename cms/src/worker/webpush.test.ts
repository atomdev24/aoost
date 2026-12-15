import { describe, expect, it } from "vitest";
import { parseVapidKey, pushEndpointOk, vapidPublicKey, vapidToken } from "./webpush";

async function key() {
  const pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
  return { jwk: await crypto.subtle.exportKey("jwk", pair.privateKey), pub: pair.publicKey };
}

describe("web push", () => {
  it("reads the key and gives a 65-byte public key", async () => {
    const { jwk } = await key();
    const k = parseVapidKey(JSON.stringify(jwk))!;
    expect(k).not.toBeNull();
    expect(vapidPublicKey(k)).toMatch(/^B[A-Za-z0-9_-]{86}$/);
    expect(parseVapidKey("nope")).toBeNull();
    expect(parseVapidKey(undefined)).toBeNull();
  });

  it("signs a token the public key verifies, for the push service's origin", async () => {
    const { jwk, pub } = await key();
    const t = await vapidToken(parseVapidKey(JSON.stringify(jwk))!, "https://fcm.googleapis.com/fcm/send/abc", "https://alexoostendurp.com", 0);
    const [h, c, s] = t.split(".") as [string, string, string];
    const dec = (x: string) => Uint8Array.from(atob(x.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((x.length + 3) % 4)), (ch) => ch.charCodeAt(0));
    expect(JSON.parse(new TextDecoder().decode(dec(c)))).toMatchObject({ aud: "https://fcm.googleapis.com", exp: 12 * 3600 });
    expect(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, dec(s), new TextEncoder().encode(`${h}.${c}`))).toBe(true);
  });

  it("only takes real push services", () => {
    expect(pushEndpointOk("https://fcm.googleapis.com/fcm/send/x")).toBe(true);
    expect(pushEndpointOk("https://web.push.apple.com/abc")).toBe(true);
    expect(pushEndpointOk("http://fcm.googleapis.com/x")).toBe(false);
    expect(pushEndpointOk("https://localhost/x")).toBe(false);
    expect(pushEndpointOk("https://alexoostendurp.com/api")).toBe(false);
    expect(pushEndpointOk(42)).toBe(false);
  });
});
