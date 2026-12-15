import { CARDS_FILE, cardsToFile, starterCards, validateCards, type CardsDoc } from "../model/cards";
import { draftStub, type Env } from "./env";
import { separateDoc } from "./separate-doc";
import { DEMO_CARDS } from "../demo/cards";
import { validateCards as check } from "../model/cards";
import { renderCardPage } from "../render/card-page";
import { toVCard } from "../model/cards";

async function starter(env: Env): Promise<CardsDoc> {
  try {
    const { json: text } = await draftStub(env).getSiteJson();
    const site = JSON.parse(text) as { settings?: { title?: string } };
    return starterCards(site.settings?.title ?? "");
  } catch {
    return starterCards();
  }
}

/** /api/editor/cards: staff cards (EDITOR-STAFF-CARDS.md), content/cards.json, published on its own. */
const cards = separateDoc<CardsDoc>({
  kind: "cards",
  file: CARDS_FILE,
  built: "_cards.json",
  validate: validateCards,
  toFile: cardsToFile,
  starter,
  demo: () => DEMO_CARDS,
  what: "the staff cards",
  commitMessage: "Update the staff cards",
});

export const cardsApi = cards.api;

/**
 * The demo's cards as visitors see them, at /demo/card/<slug> (and .vcf): drawn from whatever the
 * demo last pretend-published, so a sample card can be shared without touching the real site.
 */
export async function demoCard(env: Env, url: URL, rest: string): Promise<Response | null> {
  const m = /^\/card\/([a-z0-9-]+)(\.vcf)?\/?$/.exec(rest);
  if (!m) return null;
  const { text } = await cards.live(env);
  const parsed = text ? check(JSON.parse(text)) : null;
  const doc = parsed?.ok ? parsed.doc : DEMO_CARDS;
  const p = doc.people.find((x) => x.slug === m[1] && !x.hidden);
  if (!p) return new Response("No such card.", { status: 404 });
  const origin = url.origin;
  const headers = { "X-Robots-Tag": "noindex", "Cache-Control": "no-store" };
  if (m[2]) return new Response(toVCard(doc, p, { origin: origin + "/demo" }), { headers: { ...headers, "Content-Type": "text/vcard; charset=utf-8", "Content-Disposition": `attachment; filename="${p.slug}.vcf"` } });
  return new Response(renderCardPage(doc, p, { origin, base: "/demo" }), { headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } });
}
