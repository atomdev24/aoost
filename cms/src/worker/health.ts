import { brokenNow, BATCH, EMPTY_HEALTH, endedCampaignLinks, healthTargets, newProblems, record, type HealthState, type Target } from "../model/health";
import { publishChecks } from "../model/checks";
import { validateLinks, type LinksDoc } from "../model/links";
import { filesToSite, validateSite, type ContentFiles, type Site } from "../schema";
import { draftStub, type Env } from "./env";
import { notify } from "./notify";

/**
 * Site health checks (AUTOMATIONS.md, piece 2). Every 15 minutes a batch of addresses is tried
 * (a free Worker run can make 50 outside requests); a new round starts each night. Each run also
 * looks at the whole live site: a publish whose deploy never landed, links to ended campaigns,
 * and the ready-to-publish "fix" checks. New problems are told once, in one notice.
 */
const KEY = "health";
const ORIGIN = "https://alexoostendurp.com";
const DEPLOY_LATE_MS = 30 * 60_000;
const capeDay = (ms: number) => new Date(ms + 2 * 3600_000).toISOString().slice(0, 10);

type Draft = ReturnType<typeof draftStub>;
export const getHealth = async (draft: Draft) => ({ ...EMPTY_HEALTH, ...(((await draft.kvGet(KEY)) as HealthState | null) ?? {}) });

export async function liveSite(env: Env): Promise<{ site: Site; links: LinksDoc | null } | null> {
  try {
    const res = await env.ASSETS.fetch("https://assets.local/_published.json");
    if (!res.ok) return null;
    const parsed = validateSite(filesToSite((await res.json()) as ContentFiles));
    if (!parsed.ok) return null;
    const l = await env.ASSETS.fetch("https://assets.local/_links.json").catch(() => null);
    const links = l?.ok ? validateLinks(await l.json()) : null;
    return { site: parsed.site, links: links?.ok ? links.doc : null };
  } catch {
    return null;
  }
}

/** Try one address: our own pages through the site's files, outside ones over the network. */
async function probe(env: Env, t: Target): Promise<number | "timeout" | "error"> {
  try {
    if (t.internal) return (await env.ASSETS.fetch(new Request(ORIGIN + t.url, { method: "GET" }))).status;
    const go = (method: string) => fetch(t.url, { method, redirect: "follow", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "aoost-health-check/1 (+https://alexoostendurp.com)" } });
    let res = await go("HEAD");
    // Some servers don't do HEAD, or refuse it where a GET is fine.
    if (res.status === 405 || res.status === 403 || res.status === 501) res = await go("GET");
    return res.status;
  } catch (e) {
    return e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError") ? "timeout" : "error";
  }
}

const short = (u: string) => (u.length > 70 ? u.slice(0, 67) + "…" : u);

/** One run. `newRound` (the nightly job, or a manual run) starts the address list again. */
export async function healthTick(env: Env, opts: { newRound?: boolean; now?: number } = {}): Promise<{ problems: string[] }> {
  if (env.IS_DEMO) return { problems: [] };
  const now = opts.now ?? Date.now();
  const draft = draftStub(env);
  const live = await liveSite(env);
  if (!live) return { problems: [] };
  let state = await getHealth(draft);
  const targets = healthTargets(live.site, live.links, capeDay(now));

  if (opts.newRound || (!state.queue.length && now - state.roundAt > 23 * 3600_000)) {
    const known = new Set(targets.map((t) => t.url));
    // Forget addresses no longer linked anywhere.
    state = { ...state, queue: targets, roundAt: now, results: Object.fromEntries(Object.entries(state.results).filter(([u]) => known.has(u))) };
  }
  const batch = state.queue.slice(0, BATCH);
  const answers = await Promise.all(batch.map((t) => probe(env, t)));
  batch.forEach((t, i) => (state = record(state, t, answers[i]!, now)));
  state = { ...state, queue: state.queue.slice(batch.length) };

  // What's wrong right now, each with a stable key and one line.
  const lines = new Map<string, string>();
  for (const b of brokenNow(state, targets)) lines.set(`link:${b.url}`, `${short(b.url)} (on ${b.from}): ${b.why}`);
  for (const e of endedCampaignLinks(live.site, live.links, capeDay(now), ORIGIN)) lines.set(`ended:${e.from}:${e.to}`, `${e.from} still links to ${e.to}, which has ended`);
  const waiting = await draft.deployWaitingSince();
  if (waiting && now - waiting > DEPLOY_LATE_MS) lines.set(`deploy:${waiting}`, "The last publish hasn't reached the live site. The deploy may have failed: check GitHub Actions.");
  const titles = new Map(live.site.pages.map((p) => [p.id, p.title]));
  for (const c of publishChecks(live.site).filter((c) => c.level === "fix")) lines.set(`check:${c.id}`, `${titles.get(c.pageId) ?? "A page"}: ${c.text}`);

  const { fresh, told } = newProblems(state.told, [...lines.keys()]);
  state = { ...state, told };
  await draft.kvPut(KEY, state, 0);
  if (fresh.length) {
    const body = fresh.slice(0, 6).map((k) => `• ${lines.get(k)}`).join("\n") + (fresh.length > 6 ? `\n…and ${fresh.length - 6} more.` : "");
    await notify(env, { id: `health-${now}`, kind: "health", level: "problem", title: fresh.length === 1 ? "Something on the site needs a look" : `${fresh.length} things on the site need a look`, body, url: "/admin/" });
  }
  return { problems: [...lines.values()] };
}
