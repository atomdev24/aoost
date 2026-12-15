import { validateLinks, type LinksDoc } from "../../model/links";
import { linksApi } from "./links-api";
import { useSeparateDoc } from "./use-doc";

export type { PublishState, SaveState } from "./use-doc";

/** The link-in-bio page being edited (use-doc.ts). */
export const useLinks = () => useSeparateDoc<LinksDoc>(linksApi, validateLinks);
