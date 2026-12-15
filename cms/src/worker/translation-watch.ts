import { languageName } from "../model/i18n";
import { dismiss, staleSummary, watch, type Stale, type WatchState } from "../model/translation-watch";
import { draftStub, readDraft, type Env } from "./env";
import { notify } from "./notify";

/**
 * Translation watch (AUTOMATIONS.md, piece 3): every 15 minutes the draft is compared with the
 * last snapshot. Blocks whose main words changed since they were translated are listed in
 * Pre-flight, told about once, and handed to Claude in a comment on the block.
 */
const KEY = "translation-watch";
const AUTHOR = { name: "Automations", color: "#2236F2" };

type Draft = ReturnType<typeof draftStub>;
export const getWatch = async (draft: Draft): Promise<WatchState> => ((await draft.kvGet(KEY)) as WatchState | null) ?? { snap: null, stale: [] };

export async function dismissStale(env: Env, items: unknown): Promise<Stale[]> {
  const list = Array.isArray(items) ? items.filter((x): x is Stale => !!x && typeof x.pageId === "string" && typeof x.nodeId === "string" && typeof x.lang === "string") : [];
  const draft = draftStub(env);
  const next = dismiss(await getWatch(draft), list);
  await draft.kvPut(KEY, next, 0);
  return next.stale;
}

export async function translationTick(env: Env, now = Date.now()): Promise<Stale[]> {
  if (env.IS_DEMO) return [];
  const draft = draftStub(env);
  const { site } = await readDraft(env);
  const { state, fresh } = watch(await getWatch(draft), site, now);
  await draft.kvPut(KEY, state, 0);
  if (!fresh.length) return fresh;

  // One @Claude comment per page, on its first out-of-date block.
  const byPage = new Map<string, Stale[]>();
  for (const s of fresh) byPage.set(s.pageId, [...(byPage.get(s.pageId) ?? []), s]);
  for (const [pageId, items] of byPage) {
    const langs = [...new Set(items.map((s) => s.lang))].map(languageName).join(", ");
    const blocks = new Set(items.map((s) => s.nodeId)).size;
    const op = {
      op: "create",
      id: `tw-${now.toString(36)}-${pageId}`.slice(0, 40).replace(/[^\w-]/g, "-"),
      pageId,
      nodeId: items[0]!.nodeId,
      bp: "desktop",
      fx: 0.95,
      fy: 0.05,
      label: "Translations out of date",
      by: AUTHOR,
      text: `@Claude the main-language words on ${blocks === 1 ? "this block" : `${blocks} blocks on this page`} changed after they were translated. Please update ${langs} to match (keep each language's own wording where it still fits), then resolve this.`,
    };
    await draft.commentOp(JSON.stringify(op), "automations").catch((e) => console.error("translation watch comment", e));
  }
  await notify(env, {
    id: `translation-${now}`,
    kind: "translation",
    level: "info",
    title: fresh.length === 1 ? "A translation is out of date" : `${fresh.length} translations are out of date`,
    body: `${staleSummary(fresh, site).join("\n")}\nClaude has a comment on each page to update them.`,
    url: "/admin/",
  });
  return fresh;
}
