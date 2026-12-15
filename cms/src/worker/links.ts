import { LINKS_FILE, linksToFile, starterLinks, validateLinks, type LinksDoc } from "../model/links";
import type { Role } from "../model/roles";
import type { Identity } from "./auth";
import type { LinksPub } from "./draft-store";
import { draftStub, type Env } from "./env";
import { DEMO_LINKS } from "../demo/links";
import { error, json, readJson } from "./http";
import { publishToGitHub } from "./publish";

/**
 * /api/editor/links: the link-in-bio page (EDITOR-LINK-IN-BIO.md). Its own draft in the DraftStore
 * and its own file, content/links.json, published in a commit of its own: so whoever looks after
 * it (Alex in the editor's Links sheet, or the social media manager at /admin/links) never
 * publishes, or waits on, anything else in the site's draft.
 *
 *   GET    /links           { doc, version, live, unpublished, publishedAt, publishedBy, savedBy, savedAt }
 *   PUT    /links           { doc, version } → { version } (409 with the newer copy if someone saved since)
 *   POST   /links/publish   commit the draft → { commit }
 *   POST   /links/discard   put the draft back to what is live
 */
const BUILT_URL = "https://assets.local/_links.json";

async function builtText(env: Env): Promise<string | null> {
  const res = await env.ASSETS.fetch(BUILT_URL).catch(() => null);
  return res?.ok ? await res.text() : null;
}

/**
 * What is live: the built file, or what was published from here while the deploy catches up.
 * If the built file moved on to something else (a commit made elsewhere), that wins.
 */
export async function liveLinks(env: Env): Promise<{ text: string | null; pub: LinksPub | null }> {
  const draft = draftStub(env);
  // The demo's "live" page is its sample, or whatever was last pretend-published there.
  if (env.IS_DEMO) {
    const { pub } = await draft.linksGet();
    return { text: pub?.text ?? linksToFile(DEMO_LINKS), pub };
  }
  const [built, { pub }] = await Promise.all([builtText(env), draft.linksGet()]);
  if (!pub) return { text: built, pub: null };
  if (built === pub.text || built !== pub.base) {
    if (built !== pub.text) await draft.linksSetPub(null);
    return { text: built, pub: built === pub.text ? pub : null };
  }
  return { text: pub.text, pub };
}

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

const parse = (text: string | null): LinksDoc | null => {
  if (!text) return null;
  try {
    const r = validateLinks(JSON.parse(text));
    return r.ok ? r.doc : null;
  } catch {
    return null;
  }
};

async function state(env: Env) {
  const store = draftStub(env);
  const [{ draft }, live] = await Promise.all([store.linksGet(), liveLinks(env)]);
  const liveDoc = parse(live.text);
  const doc = parse(draft?.text ?? null) ?? liveDoc ?? (await starter(env));
  const docText = linksToFile(doc);
  return {
    doc,
    version: draft?.version ?? 0,
    live: liveDoc,
    unpublished: live.text === null ? true : docText !== linksToFile(liveDoc ?? doc),
    publishedAt: live.pub?.at ?? null,
    publishedBy: live.pub?.by ?? null,
    savedAt: draft?.at ?? null,
    savedBy: draft?.by ?? null,
    liveText: live.text,
  };
}

const name = (who: Identity) => (who.who.includes("@") ? who.who.split("@")[0]!.slice(0, 40) : who.who.slice(0, 40) || "Someone");

export async function linksApi(request: Request, env: Env, url: URL, who: Identity, opts: { role: Role; publishLocked: () => Response | null }): Promise<Response> {
  const store = draftStub(env);
  const route = `${request.method} ${url.pathname.replace(/^\/api\/editor/, "")}`;
  switch (route) {
    case "GET /links": {
      const { liveText: _, ...s } = await state(env);
      return json({ ok: true, ...s, role: opts.role, who: who.who });
    }
    case "PUT /links": {
      const body = await readJson<{ doc?: unknown; version?: unknown }>(request);
      if (!body || typeof body.version !== "number") return error(400, "Expected { doc, version } as JSON.");
      const parsed = validateLinks(body.doc);
      if (!parsed.ok) return error(422, parsed.issues[0]?.message ?? "That doesn't fit the page.", { issues: parsed.issues });
      const result = await store.linksPut(linksToFile(parsed.doc), body.version, name(who));
      if (!result.ok) {
        return error(409, `${result.draft.by} changed the page a moment ago. Their version is loaded; make your change again.`, { doc: parse(result.draft.text), version: result.draft.version });
      }
      const s = await state(env);
      return json({ ok: true, version: result.version, unpublished: s.unpublished });
    }
    case "POST /links/discard": {
      const s = await state(env);
      if (!s.live) return error(409, "Nothing is live yet, so there's nothing to go back to.");
      const result = await store.linksPut(linksToFile(s.live), s.version, name(who));
      if (!result.ok) return error(409, "Someone changed the page a moment ago. Reload and try again.");
      return json({ ok: true, doc: s.live, version: result.version, unpublished: false });
    }
    case "POST /links/publish": {
      // The demo pretends: what was published becomes its "live" page, and nothing leaves it.
      if (env.IS_DEMO) {
        const s = await state(env);
        await store.linksSetPub({ text: linksToFile(s.doc), base: s.liveText, at: Date.now(), by: name(who), commit: null });
        return json({ ok: true, commit: null, changed: [], demo: true });
      }
      const locked = opts.publishLocked();
      if (locked) return locked;
      const s = await state(env);
      const text = linksToFile(s.doc);
      // Only content/links.json: the rest of the site (and its draft) is left exactly as it is.
      const result = await publishToGitHub(
        { [LINKS_FILE]: text },
        {
          repo: env.GITHUB_REPO,
          branch: env.PUBLISH_BRANCH,
          token: env.GITHUB_TOKEN!,
          message: "Update the link-in-bio page",
          by: who.who.includes("@") ? name(who) : null,
          owns: (p) => p === LINKS_FILE,
          base: s.liveText === null ? {} : { [LINKS_FILE]: s.liveText },
        },
      );
      if (!result.ok) {
        const stale = result.status === 409;
        return error(stale ? 409 : 502, stale ? "The live page was changed somewhere else since this editor loaded it. Reload, check the links, then publish again." : result.error);
      }
      if (result.commit) await store.linksSetPub({ text, base: s.liveText, at: Date.now(), by: name(who), commit: result.commit });
      return json({ ok: true, commit: result.commit, changed: result.changed });
    }
  }
  return error(404, "No such link-in-bio route.");
}

