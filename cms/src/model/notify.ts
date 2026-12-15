/**
 * Notifications from the automations (AUTOMATIONS.md): one inbox per site, kept with the draft,
 * and sent on to phones (web push to the installed editor app) and, once it's set up, email.
 * Pure parts only: the server side is worker/notify.ts.
 */
export const NOTICE_KINDS = ["release", "health", "translation", "event", "report"] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number];

export const NOTICE_LABEL: Record<NoticeKind, string> = {
  release: "Scheduled releases",
  health: "Site health checks",
  translation: "Translations out of date",
  event: "Events going live and ending",
  report: "Weekly report",
};

export type Notice = {
  id: string;
  at: number;
  kind: NoticeKind;
  /** One short line: what happened. */
  title: string;
  /** A sentence or two more, plain words. */
  body?: string;
  /** Where to look: a path in the editor or on the site. */
  url?: string;
  /** "problem" when something needs fixing; everything else is "info". */
  level: "info" | "problem";
  read?: boolean;
};

export type NoticeChannels = { push: boolean; email: boolean };
export type NotifySettings = Record<NoticeKind, NoticeChannels>;

/** Everything on, so nothing is missed until someone turns a kind off. */
export const DEFAULT_SETTINGS: NotifySettings = Object.fromEntries(NOTICE_KINDS.map((k) => [k, { push: true, email: true }])) as NotifySettings;

export const MAX_NOTICES = 100;

/** Add a notice at the top; the oldest drop off past MAX_NOTICES. */
export function addNotice(list: Notice[], n: Notice): Notice[] {
  return [n, ...list.filter((x) => x.id !== n.id)].slice(0, MAX_NOTICES);
}

/** Mark some (or, with no ids, all) as read. */
export function markRead(list: Notice[], ids?: string[]): Notice[] {
  const set = ids ? new Set(ids) : null;
  return list.map((n) => (!set || set.has(n.id) ? { ...n, read: true } : n));
}

export const unreadCount = (list: Notice[]) => list.reduce((c, n) => c + (n.read ? 0 : 1), 0);

/** Settings from the editor, made safe: known kinds, booleans, missing ones on. */
export function cleanSettings(input: unknown): NotifySettings {
  const out = structuredClone(DEFAULT_SETTINGS);
  if (!input || typeof input !== "object") return out;
  for (const k of NOTICE_KINDS) {
    const v = (input as Record<string, unknown>)[k];
    if (v && typeof v === "object") {
      const c = v as Record<string, unknown>;
      out[k] = { push: c.push !== false, email: c.email !== false };
    }
  }
  return out;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** One line of a notice in an email: indented lines ("  /about  12") become a quiet row with the number at the end. */
function line(l: string): string {
  const row = /^\s{2,}(.+?)\s{2,}(\S+)$/.exec(l);
  if (row) return `<div style="display:flex;justify-content:space-between;max-width:320px;padding:2px 0 2px 16px;color:#555"><span>${esc(row[1]!)}</span><span style="font-variant-numeric:tabular-nums">${esc(row[2]!)}</span></div>`;
  return l.trim() ? `<div style="margin-top:8px">${esc(l)}</div>` : "";
}

/** A plain email for a notice: a heading, the words and a link, nothing that needs images. */
export function noticeEmail(n: Pick<Notice, "title" | "body" | "url">, origin: string): { subject: string; html: string; text: string } {
  const link = n.url ? (n.url.startsWith("http") ? n.url : origin + n.url) : origin + "/admin/";
  const body = n.body ?? "";
  return {
    subject: n.title,
    text: `${n.title}\n\n${body}\n\n${link}`.trim(),
    html: `<div style="font:15px/1.5 -apple-system,Segoe UI,sans-serif;color:#141516;max-width:560px"><p style="font-weight:600;font-size:17px;margin:0 0 8px">${esc(n.title)}</p>${body ? `<div style="margin:0 0 16px">${body.split("\n").map(line).join("")}</div>` : ""}<p style="margin:0"><a href="${esc(link)}" style="color:#2236F2">Open</a></p></div>`,
  };
}
