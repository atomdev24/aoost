import type { CardsDoc } from "../../model/cards";
import { docApi } from "../links/links-api";

export const cardsApi = docApi<CardsDoc>("cards");
