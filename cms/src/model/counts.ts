import type { PageInsights } from "./insights";

/**
 * Counting for the weekly report (AUTOMATIONS.md, piece 5). The Worker keeps a count per day for
 * each of: a link-in-bio link clicked (l:<link id>), a card's contact saved (c:<card slug>), and a
 * page opened from a QR code or an NFC tag (q:<path> / n:<path>, from ?src=qr or ?src=nfc).
 * Nothing about the visitor is kept: only the number.
 */
export type DayCounts = Record<string, number>;

/** A key the browser may send, or null. */
export function hitKey(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const k = raw.trim();
  return /^(l:[\w-]{1,40}|c:[a-z0-9-]{1,60})$/.test(k) ? k : null;
}

/** The key for a page opened with ?src=qr or ?src=nfc, or null. */
export function scanKey(path: string, src: string | null): string | null {
  if (src !== "qr" && src !== "nfc") return null;
  const p = path.replace(/\/+$/, "").replace(/\.html$/, "") || "/";
  return /^\/[\w\-/]{0,80}$/.test(p) ? `${src === "qr" ? "q" : "n"}:${p}` : null;
}

/** Cape Town's day for a moment (UTC+2, no daylight saving). */
export const capeDay = (ms: number) => new Date(ms + 2 * 3600_000).toISOString().slice(0, 10);
/** The seven days before `today`'s week started (Monday to Sunday), and the seven before those. */
export function reportWeeks(now: number): { week: string[]; before: string[] } {
  const today = capeDay(now);
  const dow = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7; // Monday 0
  const monday = Date.parse(today + "T00:00:00Z") - dow * 86_400_000;
  const days = (from: number) => Array.from({ length: 7 }, (_, i) => new Date(from + i * 86_400_000).toISOString().slice(0, 10));
  return { week: days(monday - 7 * 86_400_000), before: days(monday - 14 * 86_400_000) };
}

export const sumCounts = (days: DayCounts[]): DayCounts => {
  const out: DayCounts = {};
  for (const d of days) for (const [k, n] of Object.entries(d)) out[k] = (out[k] ?? 0) + n;
  return out;
};

const fmt = (n: number) => n.toLocaleString("en-GB");
const change = (now: number, then: number) => (!then ? (now ? " (new)" : "") : ` (${now >= then ? "+" : "−"}${Math.round((Math.abs(now - then) / then) * 100)}%)`);
const top = (c: DayCounts, prefix: string, n = 5) =>
  Object.entries(c)
    .filter(([k]) => k.startsWith(prefix))
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);

export type ReportInput = {
  week: string[];
  visits: PageInsights[] | null;
  visitsBefore: PageInsights[] | null;
  counts: DayCounts;
  countsBefore: DayCounts;
  linkTitles: Record<string, string>;
  cardNames: Record<string, string>;
};

/** The Monday report: a title with the headline number, and short sections. */
export function weeklyReport(r: ReportInput): { title: string; body: string } {
  const range = `${r.week[0]!.slice(8)}–${r.week[6]!.slice(8)} ${new Date(r.week[6]! + "T00:00:00Z").toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}`;
  const lines: string[] = [];
  const total = (v: PageInsights[] | null) => (v ? v.reduce((s, p) => s + p.sessions, 0) : 0);
  const visits = total(r.visits);
  if (r.visits) {
    lines.push(`Visits: ${fmt(visits)}${change(visits, total(r.visitsBefore))}`);
    for (const p of r.visits.slice(0, 3)) lines.push(`  ${p.path}  ${fmt(p.sessions)}`);
  } else lines.push("Visits: not set up (⋯ → Visitor insights).");
  const sum = (prefix: string, c: DayCounts) => Object.entries(c).reduce((s, [k, n]) => s + (k.startsWith(prefix) ? n : 0), 0);
  const section = (label: string, prefix: string, name: (id: string) => string) => {
    const n = sum(prefix, r.counts);
    if (!n && !sum(prefix, r.countsBefore)) return;
    lines.push(`${label}: ${fmt(n)}${change(n, sum(prefix, r.countsBefore))}`);
    for (const [k, v] of top(r.counts, prefix, 3)) lines.push(`  ${name(k.slice(2))}  ${fmt(v)}`);
  };
  section("Link-in-bio clicks", "l:", (id) => r.linkTitles[id] ?? id);
  section("QR scans", "q:", (p) => p);
  section("NFC taps", "n:", (p) => p);
  section("Contacts saved from cards", "c:", (s) => r.cardNames[s] ?? s);
  const headline = r.visits ? `${fmt(visits)} visits` : `${fmt(sum("l:", r.counts))} link clicks`;
  return { title: `Week of ${range}: ${headline}`, body: lines.join("\n") };
}
