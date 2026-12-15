// Makes the key for phone notifications (AUTOMATIONS.md) and stores it as the Worker secret
// VAPID_KEY, without printing it. Run once from cms/: node scripts/vapid-key.mjs
// Making a new key later means everyone turns phone notifications on again.
import { spawnSync } from "node:child_process";
import { webcrypto as crypto } from "node:crypto";

const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const jwk = JSON.stringify(await crypto.subtle.exportKey("jwk", pair.privateKey));
const r = spawnSync("npx", ["wrangler", "secret", "put", "VAPID_KEY"], { input: jwk, stdio: ["pipe", "inherit", "inherit"] });
process.exit(r.status ?? 1);
