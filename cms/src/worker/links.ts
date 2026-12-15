import { LINKS_FILE, linksToFile, starterLinks, validateLinks, type LinksDoc } from "../model/links";
import { DEMO_LINKS } from "../demo/links";
import { draftStub, type Env } from "./env";
import { separateDoc } from "./separate-doc";

/** The starting page when nothing has been published yet: from the site's name and profiles. */
async function starter(env: Env): Promise<LinksDoc> {
  try {
    const { json: text } = await draftStub(env).getSiteJson();
    const site = JSON.parse(text) as { settings?: { title?: string; socials?: { network: string; url: string }[] } };
    return starterLinks(site.settings?.title ?? "", site.settings?.socials ?? []);
  } catch {
    return starterLinks("", []);
  }
}

/**
 * /api/editor/links: the link-in-bio page (EDITOR-LINK-IN-BIO.md), content/links.json, published
 * on its own (worker/separate-doc.ts) by Alex in the editor's Links sheet or the social media
 * manager at /admin/links.
 */
const links = separateDoc<LinksDoc>({
  kind: "links",
  file: LINKS_FILE,
  built: "_links.json",
  validate: validateLinks,
  toFile: linksToFile,
  starter,
  demo: () => DEMO_LINKS,
  what: "the page",
  commitMessage: "Update the link-in-bio page",
});

export const linksApi = links.api;
export const liveLinks = links.live;
