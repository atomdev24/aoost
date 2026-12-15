import { reportWeeks, sumCounts, weeklyReport } from "../model/counts";
import { summarise } from "../model/insights";
import { validateLinks } from "../model/links";
import { validateCards } from "../model/cards";
import { draftStub, type Env } from "./env";
import { getInsights } from "./insights";
import { notify } from "./notify";

/**
 * The weekly report (AUTOMATIONS.md, piece 5): Monday 08:00 in Cape Town, last Monday to Sunday
 * against the week before. Visits from Clarity (if set up), clicks, scans and saved contacts from
 * the Worker's own counts. To the inbox, phones and email.
 */
async function names(env: Env) {
  const linkTitles: Record<string, string> = {};
  const cardNames: Record<string, string> = {};
  try {
    const l = await env.ASSETS.fetch("https://assets.local/_links.json");
    const parsed = l.ok ? validateLinks(await l.json()) : null;
    if (parsed?.ok) for (const i of parsed.doc.items) if (i.kind === "link") linkTitles[i.id] = i.title;
    const c = await env.ASSETS.fetch("https://assets.local/_cards.json");
    const cards = c.ok ? validateCards(await c.json()) : null;
    if (cards?.ok) for (const p of cards.doc.people) cardNames[p.slug] = p.name;
  } catch {
    /* names are a nicety: ids still read */
  }
  return { linkTitles, cardNames };
}

export async function sendWeeklyReport(env: Env, now = Date.now(), manual = false) {
  if (env.IS_DEMO) return null;
  const { week, before } = reportWeeks(now);
  const draft = draftStub(env);
  const [counts, countsBefore] = await Promise.all([draft.getCounts(week), draft.getCounts(before)]);
  const insights = await getInsights(env, 21);
  const has = insights.project && insights.days.length;
  const report = weeklyReport({
    week,
    visits: has ? summarise(insights.days.filter((d) => week.includes(d.date))) : null,
    visitsBefore: has ? summarise(insights.days.filter((d) => before.includes(d.date))) : null,
    counts: sumCounts(counts),
    countsBefore: sumCounts(countsBefore),
    ...(await names(env)),
  });
  // Sent once a week; one asked for by hand is extra and doesn't stop Monday's.
  await notify(env, { id: manual ? `report-${week[0]}-${now}` : `report-${week[0]}`, kind: "report", level: "info", title: report.title, body: report.body, url: "/admin/" }, { skipIfSeen: !manual });
  return report;
}
