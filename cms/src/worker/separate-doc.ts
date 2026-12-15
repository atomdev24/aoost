import type { Role } from "../model/roles";
import type { Identity } from "./auth";
import type { LinksDraft, LinksPub, SeparateKind } from "./draft-store";
import { draftStub, type Env } from "./env";
import { error, json, readJson } from "./http";
import { publishToGitHub } from "./publish";

/**
 * A document published on its own, apart from the site's draft: link in bio (worker/links.ts) and
 * staff cards (worker/cards.ts). Its own draft in the DraftStore and its own file under content/,
 * published in a commit of its own, so it never publishes (or waits on) anything else.
 *
 *   GET    /<kind>           { doc, version, live, unpublished, publishedAt, publishedBy, savedBy, savedAt }
 *   PUT    /<kind>           { doc, version } → { version } (409 with the newer copy if someone saved since)
 *   POST   /<kind>/publish   commit the draft → { commit }
 *   POST   /<kind>/discard   put the draft back to what is live
 */
export type SeparateDoc<D> = {
  kind: SeparateKind;
  /** The file in the repo, e.g. content/links.json. */
  file: string;
  /** The build's copy of the live file among the static assets (not publicly served). */
  built: string;
  validate: (input: unknown) => { ok: true; doc: D } | { ok: false; issues: { path: string; message: string }[] };
  toFile: (doc: D) => string;
  /** The starting document when nothing has been published yet. */
  starter: (env: Env) => Promise<D>;
  /** The demo editor's "live" document. */
  demo: () => D;
  /** For messages: "the link-in-bio page", "the staff cards". */
  what: string;
  commitMessage: string;
};

export function separateDoc<D>(cfg: SeparateDoc<D>) {
  async function builtText(env: Env): Promise<string | null> {
    const res = await env.ASSETS.fetch(`https://assets.local/${cfg.built}`).catch(() => null);
    return res?.ok ? await res.text() : null;
  }

  /**
   * What is live: the built file, or what was published from here while the deploy catches up.
   * If the built file moved on to something else (a commit made elsewhere), that wins.
   */
  async function live(env: Env): Promise<{ text: string | null; pub: LinksPub | null }> {
    const draft = draftStub(env);
    if (env.IS_DEMO) {
      const { pub } = await draft.sepGet(cfg.kind);
      return { text: pub?.text ?? cfg.toFile(cfg.demo()), pub };
    }
    const [built, { pub }] = await Promise.all([builtText(env), draft.sepGet(cfg.kind)]);
    if (!pub) return { text: built, pub: null };
    if (built === pub.text || built !== pub.base) {
      if (built !== pub.text) await draft.sepSetPub(cfg.kind, null);
      return { text: built, pub: built === pub.text ? pub : null };
    }
    return { text: pub.text, pub };
  }

  const parse = (text: string | null): D | null => {
    if (!text) return null;
    try {
      const r = cfg.validate(JSON.parse(text));
      return r.ok ? r.doc : null;
    } catch {
      return null;
    }
  };

  async function state(env: Env) {
    const store = draftStub(env);
    // Read the draft and what was last published from here before live() can clear the latter.
    const { draft: saved, pub: lastPub } = await store.sepGet(cfg.kind);
    const l = await live(env);
    const liveDoc = parse(l.text);
    // A draft with no edits of its own (the copy it started from, or what was published from it)
    // gives way when the live file has moved on, e.g. a commit made outside the editor.
    let draft = saved;
    if (saved && l.text !== null && saved.text !== l.text && unedited(saved, lastPub)) {
      // Kept, so it stays settled once what was last published from here is forgotten.
      await store.sepPut(cfg.kind, l.text, saved.version, saved.by, l.text);
      draft = null;
    }
    const doc = parse(draft?.text ?? null) ?? liveDoc ?? (await cfg.starter(env));
    const docText = cfg.toFile(doc);
    return {
      doc,
      version: draft ? draft.version : (await store.sepGet(cfg.kind)).draft?.version ?? 0,
      live: liveDoc,
      unpublished: l.text === null ? true : docText !== cfg.toFile(liveDoc ?? doc),
      publishedAt: l.pub?.at ?? null,
      publishedBy: l.pub?.by ?? null,
      savedAt: draft?.at ?? null,
      savedBy: draft?.by ?? null,
      liveText: l.text,
      /** The live copy this draft was made from, when known (older drafts don't say). */
      draftBase: draft ? draft.base : undefined,
    };
  }

  const unedited = (d: LinksDraft, pub: LinksPub | null) => (d.base !== undefined ? d.text === d.base : !!pub && d.text === pub.text);

  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const name = (who: Identity) => (who.who.includes("@") ? who.who.split("@")[0]!.slice(0, 40) : who.who.slice(0, 40) || "Someone");

  async function api(request: Request, env: Env, url: URL, who: Identity, opts: { role: Role; publishLocked: () => Response | null }): Promise<Response> {
    const store = draftStub(env);
    const base = `/${cfg.kind}`;
    const route = `${request.method} ${url.pathname.replace(/^\/api\/editor/, "")}`;
    switch (route) {
      case `GET ${base}`: {
        const { liveText: _, ...s } = await state(env);
        return json({ ok: true, ...s, role: opts.role, who: who.who });
      }
      case `PUT ${base}`: {
        const body = await readJson<{ doc?: unknown; version?: unknown }>(request);
        if (!body || typeof body.version !== "number") return error(400, "Expected { doc, version } as JSON.");
        const parsed = cfg.validate(body.doc);
        if (!parsed.ok) return error(422, parsed.issues[0]?.message ?? "That doesn't fit.", { issues: parsed.issues });
        const result = await store.sepPut(cfg.kind, cfg.toFile(parsed.doc), body.version, name(who), (await state(env)).liveText);
        if (!result.ok) {
          return error(409, `${result.draft.by} changed ${cfg.what} a moment ago. Their version is loaded; make your change again.`, { doc: parse(result.draft.text), version: result.draft.version });
        }
        const s = await state(env);
        return json({ ok: true, version: result.version, unpublished: s.unpublished });
      }
      case `POST ${base}/discard`: {
        const s = await state(env);
        if (!s.live) return error(409, "Nothing is live yet, so there's nothing to go back to.");
        const result = await store.sepPut(cfg.kind, cfg.toFile(s.live), s.version, name(who), s.liveText);
        if (!result.ok) return error(409, `Someone changed ${cfg.what} a moment ago. Reload and try again.`);
        return json({ ok: true, doc: s.live, version: result.version, unpublished: false });
      }
      case `POST ${base}/publish`: {
        // The demo pretends: what was published becomes its "live" copy, and nothing leaves it.
        if (env.IS_DEMO) {
          const s = await state(env);
          await store.sepSetPub(cfg.kind, { text: cfg.toFile(s.doc), base: s.liveText, at: Date.now(), by: name(who), commit: null });
          return json({ ok: true, commit: null, changed: [], demo: true });
        }
        const locked = opts.publishLocked();
        if (locked) return locked;
        const s = await state(env);
        // The draft was started from a live copy that has since changed elsewhere: publishing it
        // would quietly undo that change.
        if (s.draftBase !== undefined && s.draftBase !== s.liveText) {
          return error(409, `${cap(cfg.what)} changed somewhere else since this draft was started. Use Discard to load the live copy, then make your change again.`);
        }
        const text = cfg.toFile(s.doc);
        // Only this one file: the rest of the site (and its draft) is left exactly as it is.
        const result = await publishToGitHub(
          { [cfg.file]: text },
          {
            repo: env.GITHUB_REPO,
            branch: env.PUBLISH_BRANCH,
            token: env.GITHUB_TOKEN!,
            message: cfg.commitMessage,
            by: who.who.includes("@") ? name(who) : null,
            owns: (p) => p === cfg.file,
            base: s.liveText === null ? {} : { [cfg.file]: s.liveText },
          },
        );
        if (!result.ok) {
          const stale = result.status === 409;
          return error(stale ? 409 : 502, stale ? `The live copy of ${cfg.what} was changed somewhere else since this editor loaded it. Reload, check it, then publish again.` : result.error);
        }
        if (result.commit) await store.sepSetPub(cfg.kind, { text, base: s.liveText, at: Date.now(), by: name(who), commit: result.commit });
        return json({ ok: true, commit: result.commit, changed: result.changed });
      }
    }
    return error(404, `No such route for ${cfg.what}.`);
  }

  return { api, live };
}
