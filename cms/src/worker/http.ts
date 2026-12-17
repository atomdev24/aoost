export const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });

/** What a server error says to the person: no error text, just a reference to find it in the log. */
export const somethingWrong = (ref: string) => `Something went wrong on the server (ref ${ref}). Try again, and if it keeps happening, report it with that ref.`;

export const error = (status: number, message: string, extra: Record<string, unknown> = {}) => json({ ok: false, error: message, ...extra }, status);

export async function readJson<T>(request: Request): Promise<T | null> {
  if (!(request.headers.get("Content-Type") ?? "").includes("application/json")) return null;
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export const html = (body: string, status = 200) =>
  new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

/**
 * Safety headers for everything the worker answers itself (the editor, demo, previews, API,
 * sign-in). Browsers mustn't guess file types, links out don't carry the full address, the site
 * is https-only, and other websites can't show the editor inside a frame (where a hidden overlay
 * could trick a click). A header a response already set (the connector's approval page forbids
 * all framing; uploaded SVGs carry their own lock-down rules) is left as it is. The public pages
 * don't come through here.
 */
export function secure(res: Response, url: URL): Response {
  if (res.status === 101 || res.webSocket) return res; // live-editing connection: must pass through untouched
  const out = new Response(res.body, res);
  const h = out.headers;
  const set = (k: string, v: string) => {
    if (!h.has(k)) h.set(k, v);
  };
  set("X-Content-Type-Options", "nosniff");
  set("Referrer-Policy", "strict-origin-when-cross-origin");
  if (url.protocol === "https:") set("Strict-Transport-Security", "max-age=31536000");
  if (!url.pathname.startsWith("/media/")) {
    set("X-Frame-Options", "SAMEORIGIN");
    if (!h.has("Content-Security-Policy")) h.set("Content-Security-Policy", `frame-ancestors ${h.get("X-Frame-Options") === "DENY" ? "'none'" : "'self'"}`);
  }
  return out;
}
