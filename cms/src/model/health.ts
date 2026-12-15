import type { Node, Page, Site } from "../schema";
import { translatedSlug } from "./i18n";
import type { LinksDoc } from "./links";
import { expiries } from "./page-kinds";

/**
 * Site health checks (AUTOMATIONS.md, piece 2): what on the live site has broken since it was
 * published. Pure parts: which addresses to try, how to read an answer, and what counts as a new
 * problem. The server side (worker/health.ts) fetches a small batch every 15 minutes, since a free
 * Worker run can make only 50 outside requests.
 */
export type Target = { url: string; /** Where it's linked from, for the notice. */ from: string; internal: boolean };

/** The state kept between runs. */
export type HealthState = {
  /** Addresses still to try this round. */
  queue: Target[];
  /** Last answer per address: ok, broken (with why), or unsure (blocked us, timed out once). */
  results: Record<string, { state: "ok" | "broken" | "unsure"; why?: string; at: number; fails: number; from: string }>;
  /** Problems already told about, so each is told once until it's fixed. */
  told: string[];
  roundAt: number;
};

export const EMPTY_HEALTH: HealthState = { queue: [], results: {}, told: [], roundAt: 0 };
export const BATCH = 35;

const allNodes = (page: Page): Node[] => [...page.sections.flatMap((s) => s.children), ...page.overlays.map((o) => o.node)];
const isLive = (p: Page) => p.status !== "draft" && (p as { variantOf?: string }).variantOf === undefined;

/** Outside addresses in a block's content: buttons, links in words, embeds. */
export function externalLinks(n: Node): string[] {
  const out: string[] = [];
  const visit = (v: unknown) => {
    if (typeof v === "string") {
      for (const m of v.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) out.push(m[1]!);
    } else if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (o.kind === "url" && typeof o.url === "string" && /^https?:\/\//.test(o.url)) out.push(o.url);
      else Object.values(o).forEach(visit);
    }
  };
  visit(n.content);
  return out;
}

/** Everything to try: each live page (every language) on this site, and every outside link. */
export function healthTargets(site: Site, links: LinksDoc | null, today: string): Target[] {
  const out = new Map<string, Target>();
  const ended = expiries(site);
  const add = (t: Target) => !out.has(t.url) && out.set(t.url, t);
  for (const p of site.pages.filter(isLive)) {
    if (ended[p.slug] && today > ended[p.slug]!) continue; // ended on purpose
    add({ url: p.slug, from: p.title, internal: true });
    for (const [lang, t] of Object.entries(p.translations ?? {})) if ((t as { status?: string }).status === "published") add({ url: translatedSlug(p, lang), from: `${p.title} (${lang.toUpperCase()})`, internal: true });
    for (const n of allNodes(p)) for (const u of externalLinks(n)) add({ url: u, from: p.title, internal: false });
  }
  if (links) {
    add({ url: "/links", from: "Link in bio", internal: true });
    for (const item of links.items) if (item.kind === "link" && !item.hidden && /^https?:\/\//.test(item.url)) add({ url: item.url, from: "Link in bio", internal: false });
  }
  return [...out.values()];
}

/**
 * Read an answer. Many big sites (Instagram, LinkedIn) refuse servers with 403, 429 or 999 even
 * when the page is fine, so those are "unsure", never broken.
 */
export function judge(status: number | "timeout" | "error"): { state: "ok" | "broken" | "unsure"; why?: string } {
  if (status === "timeout") return { state: "unsure", why: "took too long to answer" };
  if (status === "error") return { state: "broken", why: "the address doesn't answer at all" };
  if (status < 400) return { state: "ok" };
  if (status === 404 || status === 410) return { state: "broken", why: status === 404 ? "page not found (404)" : "page gone (410)" };
  if (status >= 500 && status < 600) return { state: "broken", why: `the server failed (${status})` };
  return { state: "unsure", why: `refused to answer a check (${status})` };
}

/** Record one answer. Broken counts only after two tries in a row, so a blip isn't an alert. */
export function record(state: HealthState, t: Target, status: Parameters<typeof judge>[0], now: number): HealthState {
  const j = judge(status);
  const prev = state.results[t.url];
  const fails = j.state === "broken" ? (prev?.fails ?? 0) + 1 : 0;
  return { ...state, results: { ...state.results, [t.url]: { state: j.state, why: j.why, at: now, fails, from: t.from } } };
}

/** Addresses broken twice in a row (an internal page: once is enough, it's our own site). */
export function brokenNow(state: HealthState, targets: Target[]): { url: string; why: string; from: string }[] {
  const internal = new Set(targets.filter((t) => t.internal).map((t) => t.url));
  return Object.entries(state.results)
    .filter(([url, r]) => r.state === "broken" && (r.fails >= 2 || internal.has(url)))
    .map(([url, r]) => ({ url, why: r.why ?? "broken", from: r.from }));
}

/** Link-in-bio links and page links to a campaign page that has ended. */
export function endedCampaignLinks(site: Site, links: LinksDoc | null, today: string, origin: string): { from: string; to: string }[] {
  // Pages that send visitors on after they end (events) aren't dead ends.
  const ended = Object.entries(expiries(site)).filter(([slug, day]) => today > day && !site.pages.find((p) => p.slug === slug)?.afterEnd).map(([slug]) => slug);
  if (!ended.length) return [];
  const local = (u: string) => (u.startsWith(origin) ? u.slice(origin.length) || "/" : u).split(/[?#]/)[0]!.replace(/\/$/, "") || "/";
  const out: { from: string; to: string }[] = [];
  if (links)
    for (const item of links.items)
      if (item.kind === "link" && !item.hidden && !(item.until && today > item.until) && ended.includes(local(item.url))) out.push({ from: `Link in bio: “${item.title}”`, to: local(item.url) });
  for (const p of site.pages.filter(isLive)) {
    if (ended.includes(p.slug)) continue;
    const json = JSON.stringify(p.sections);
    for (const slug of ended) if (json.includes(`"url":"${slug}"`) || json.includes(`](${slug})`)) out.push({ from: p.title, to: slug });
  }
  return out;
}

/** Problems not told about yet, and the told list without the ones that are fixed. */
export function newProblems(told: string[], now: string[]): { fresh: string[]; told: string[] } {
  const current = new Set(now);
  return { fresh: now.filter((k) => !told.includes(k)), told: told.filter((k) => current.has(k)).concat(now.filter((k) => !told.includes(k))) };
}
