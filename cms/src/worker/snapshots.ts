/**
 * Frozen pages for the Page snapshot block (components/PageSnapshot): never run code, even opened
 * on their own. Styles and pictures are inlined (data: URLs); fonts may still come from https.
 */
export function snapshotResponse(res: Response): Response {
  const out = new Response(res.body, res);
  out.headers.set("Content-Security-Policy", "sandbox; default-src 'none'; img-src data: https:; style-src 'unsafe-inline' https:; font-src data: https:");
  out.headers.set("X-Content-Type-Options", "nosniff");
  return out;
}
