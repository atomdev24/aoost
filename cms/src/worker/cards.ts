import { CARDS_FILE, cardsToFile, starterCards, validateCards, type CardsDoc } from "../model/cards";
import { draftStub, type Env } from "./env";
import { separateDoc } from "./separate-doc";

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
  demo: () => starterCards("Aerobotics"),
  what: "the staff cards",
  commitMessage: "Update the staff cards",
});

export const cardsApi = cards.api;
