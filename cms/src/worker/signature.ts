import { currentBanner, SIGNATURE_FILE, SIGNATURE_IMAGE_PATH, SIGNATURE_LINK_PATH, signatureToFile, starterSignature, validateSignature, type SignatureDoc } from "../model/signature";
import { MEDIA_TYPES } from "./media";
import type { Env } from "./env";
import { separateDoc } from "./separate-doc";

/** /api/editor/signature: the email signature banner (EDITOR-SIGNATURE-BANNER.md), content/signature.json, published on its own. */
const signature = separateDoc<SignatureDoc>({
  kind: "signature",
  file: SIGNATURE_FILE,
  built: "_signature.json",
  validate: validateSignature,
  toFile: signatureToFile,
  starter: async () => starterSignature(),
  demo: starterSignature,
  what: "the signature banner",
  commitMessage: "Update the signature banner",
});

export const signatureApi = signature.api;

/** A 1×1 clear GIF: what a signature shows when there's no banner, instead of a broken picture. */
const CLEAR_GIF = Uint8Array.from(atob("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"), (c) => c.charCodeAt(0));

/**
 * The two fixed addresses every signature uses. Read from what is live, judged on today's Cape
 * Town date at each request, so a scheduled banner starts and ends with no publish. Email services
 * keep copies of pictures, so a change can take a while to show in some inboxes.
 */
export async function signaturePublic(env: Env, path: string): Promise<Response | null> {
  if (path !== SIGNATURE_IMAGE_PATH && path !== SIGNATURE_LINK_PATH) return null;
  const { text } = await signature.live(env);
  let doc = starterSignature();
  if (text) {
    try {
      const parsed = validateSignature(JSON.parse(text));
      if (parsed.ok) doc = parsed.doc;
    } catch {
      // a broken file shows the empty banner rather than an error in everyone's email
    }
  }
  const now = currentBanner(doc);
  const robots = { "X-Robots-Tag": "noindex" };

  if (path === SIGNATURE_LINK_PATH) {
    const to = now.link ?? "/";
    return new Response(null, { status: 302, headers: { ...robots, Location: to, "Cache-Control": "no-store" } });
  }

  // A few minutes in caches: short enough that a new banner shows soon, long enough to spare R2.
  const cache = { ...robots, "Cache-Control": "public, max-age=300" };
  if (!now.image) return new Response(CLEAR_GIF, { headers: { ...cache, "Content-Type": "image/gif" } });
  if (now.image.startsWith("https://")) return new Response(null, { status: 302, headers: { ...cache, Location: now.image } });
  // An upload: the original file itself (never the WebP variants, which Outlook can't show).
  const key = decodeURIComponent(now.image.replace(/^\/media\//, "").split(/[?#]/)[0]!);
  const object = await env.MEDIA.get(key);
  if (!object) return new Response(CLEAR_GIF, { headers: { ...robots, "Cache-Control": "no-store", "Content-Type": "image/gif" } });
  const ext = key.split(".").pop()?.toLowerCase() ?? "";
  return new Response(object.body, { headers: { ...cache, "Content-Type": MEDIA_TYPES[ext]?.mime ?? "image/png" } });
}
