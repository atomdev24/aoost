import { draftStub, type Env } from "./env";

/**
 * Slows down password guessing: wrong passwords (the sign-in form, a bearer token on the API or
 * /mcp, the connector's approval page) are counted per network address. Past LIMIT in WINDOW that
 * address gets "try again later" without the password being checked at all, so guesses stop
 * counting. The count lives in the draft store with a time limit, so it clears itself.
 */
export const LIMIT = 10;
export const WINDOW = 15 * 60_000;

const hex = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const keyFor = async (request: Request, kind: string) => `guard:${kind}:${(await hex(request.headers.get("CF-Connecting-IP") ?? "local")).slice(0, 32)}`;

/** Too many recent failures from this address? */
export async function blocked(request: Request, env: Env, kind = "auth", limit = LIMIT): Promise<boolean> {
  if (!env.DRAFT) return false; // unit tests without a store
  const n = (await draftStub(env).kvGet(await keyFor(request, kind))) as number | null;
  return (n ?? 0) >= limit;
}

/** Count one failure (or one registration) from this address. */
export async function note(request: Request, env: Env, kind = "auth", windowMs = WINDOW): Promise<void> {
  if (!env.DRAFT) return;
  const store = draftStub(env);
  const key = await keyFor(request, kind);
  const n = ((await store.kvGet(key)) as number | null) ?? 0;
  await store.kvPut(key, n + 1, windowMs);
}

export const TOO_MANY = "Too many wrong passwords from this network. Try again in 15 minutes.";
