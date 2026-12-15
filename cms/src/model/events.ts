import type { Page, Site } from "../schema";
import type { LinksDoc } from "./links";
import { isCampaign } from "./page-kinds";

/**
 * Event pages on a schedule (AUTOMATIONS.md, piece 4). A campaign page can go live on a day
 * (`publishAt`), end on a day (`unpublishAt`) and then send visitors on (`afterEnd`) instead of
 * answering "gone". The Worker reads the schedule per request, so nothing waits on a rebuild; the
 * link in bio's own from/until days put the event first while it runs.
 */
export type PageWindow = { from?: string; until?: string; then?: string };

/** Slug → its window, for every live campaign page that has one (the build writes it to _expires.json). */
export function pageSchedule(site: Site): Record<string, PageWindow> {
  const out: Record<string, PageWindow> = {};
  for (const p of site.pages) {
    if (!isCampaign(p) || p.status === "draft" || p.variantOf) continue;
    if (!p.publishAt && !p.unpublishAt) continue;
    out[p.slug] = { ...(p.publishAt ? { from: p.publishAt } : {}), ...(p.unpublishAt ? { until: p.unpublishAt } : {}), ...(p.unpublishAt && p.afterEnd ? { then: p.afterEnd } : {}) };
  }
  return out;
}

/** What a visitor gets today: the page (null), not yet ("early"), sent on, or gone. Older files hold just the end day. */
export function windowAnswer(w: PageWindow | string | undefined, today: string): null | "early" | "gone" | { redirect: string } {
  if (!w) return null;
  const win: PageWindow = typeof w === "string" ? { until: w } : w;
  if (win.from && today < win.from) return "early";
  if (win.until && today > win.until) return win.then ? { redirect: win.then } : "gone";
  return null;
}

/** "2026-12-15" minus n days. */
export const daysBefore = (day: string, n: number) => new Date(Date.parse(day + "T00:00:00Z") - n * 86_400_000).toISOString().slice(0, 10);

/**
 * Put an event's page first in the link in bio while it runs (from its go-live day to its end
 * day). The link keeps its id, so doing it again updates it instead of adding a second one.
 */
export function featureInLinks(doc: LinksDoc, page: Pick<Page, "id" | "title" | "slug" | "publishAt" | "unpublishAt">): LinksDoc {
  const id = `event-${page.id}`.slice(0, 40).replace(/[^\w-]/g, "-");
  const old = doc.items.find((i) => i.id === id);
  const item = {
    ...(old?.kind === "link" ? old : {}),
    id,
    kind: "link" as const,
    title: old?.kind === "link" ? old.title : page.title,
    url: page.slug,
    ...(page.publishAt ? { from: page.publishAt } : {}),
    ...(page.unpublishAt ? { until: page.unpublishAt } : {}),
  };
  if (!page.publishAt) delete (item as { from?: string }).from;
  if (!page.unpublishAt) delete (item as { until?: string }).until;
  return { ...doc, items: [item, ...doc.items.filter((i) => i.id !== id)] };
}

/** Today's event news: pages that went live today, and pages that ended yesterday. */
export function eventNews(site: Site, today: string): { id: string; title: string; body: string; url: string }[] {
  const out: { id: string; title: string; body: string; url: string }[] = [];
  const yesterday = daysBefore(today, 1);
  for (const [slug, w] of Object.entries(pageSchedule(site))) {
    const title = site.pages.find((p) => p.slug === slug)?.title ?? slug;
    if (w.from === today) out.push({ id: `event-live-${slug}-${today}`, title: `${title} is live`, body: w.until ? `It runs until ${w.until}.` : "It stays up until you set an end day.", url: slug });
    if (w.until === yesterday) out.push({ id: `event-ended-${slug}-${today}`, title: `${title} has ended`, body: w.then ? `Its link now sends visitors to ${w.then}.` : "Its link now shows the \"not found\" page.", url: w.then ?? "/admin/" });
  }
  return out;
}
