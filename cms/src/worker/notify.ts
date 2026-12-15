import { addNotice, cleanSettings, markRead, noticeEmail, type Notice, type NotifySettings } from "../model/notify";
import { draftStub, type Env } from "./env";
import { parseVapidKey, pushEndpointOk, sendPush, vapidPublicKey, type PushSubscriptionJson } from "./webpush";

/**
 * The automations' notifications (AUTOMATIONS.md): an inbox kept with the real draft, a push to
 * every phone that turned them on, and an email once Resend is set up (BLOCKERS.md). The demo
 * editor never notifies anyone.
 */
const INBOX = "notify:inbox";
const SUBS = "notify:push-subs";
const SETTINGS = "notify:settings";
const SITE = "https://alexoostendurp.com";

type Sub = PushSubscriptionJson & { who: string; at: number };
type Draft = ReturnType<typeof draftStub>;

export const getInbox = async (draft: Draft) => ((await draft.kvGet(INBOX)) as Notice[] | null) ?? [];
export const getNotifySettings = async (draft: Draft): Promise<NotifySettings> => cleanSettings(await draft.kvGet(SETTINGS));
const getSubs = async (draft: Draft) => ((await draft.kvGet(SUBS)) as Sub[] | null) ?? [];

export async function putNotifySettings(env: Env, input: unknown) {
  const s = cleanSettings(input);
  await draftStub(env).kvPut(SETTINGS, s, 0);
  return s;
}

export async function readNotices(env: Env, ids?: string[]) {
  const draft = draftStub(env);
  const list = markRead(await getInbox(draft), ids);
  await draft.kvPut(INBOX, list, 0);
  return list;
}

/** What the editor needs to offer phone notifications: the public key, or null when not set up. */
export const pushKey = (env: Env) => {
  const k = parseVapidKey(env.VAPID_KEY);
  return k ? vapidPublicKey(k) : null;
};
export const emailReady = (env: Env) => !!(env.RESEND_API_KEY && env.NOTIFY_EMAIL && env.NOTIFY_FROM);

export async function subscribe(env: Env, body: unknown, who: string): Promise<string | null> {
  const sub = body as PushSubscriptionJson | null;
  if (!pushEndpointOk(sub?.endpoint)) return "That isn't a push subscription this server can use.";
  const draft = draftStub(env);
  const subs = (await getSubs(draft)).filter((s) => s.endpoint !== sub!.endpoint);
  subs.push({ endpoint: sub!.endpoint, who, at: Date.now() });
  await draft.kvPut(SUBS, subs.slice(-30), 0);
  return null;
}

export async function unsubscribe(env: Env, endpoint: unknown) {
  const draft = draftStub(env);
  await draft.kvPut(SUBS, (await getSubs(draft)).filter((s) => s.endpoint !== endpoint), 0);
}

export async function pushCount(env: Env, who: string) {
  const subs = await getSubs(draftStub(env));
  return { all: subs.length, mine: subs.filter((s) => s.who === who).length };
}

async function sendEmail(env: Env, n: Notice): Promise<void> {
  const mail = noticeEmail(n, SITE);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.NOTIFY_FROM, to: env.NOTIFY_EMAIL!.split(",").map((e) => e.trim()).filter(Boolean), subject: mail.subject, html: mail.html, text: mail.text }),
  });
  if (!res.ok) console.error("notify email", res.status, (await res.text()).slice(0, 300));
}

/**
 * Tell the team: into the inbox, then to phones and email as the settings say. Never throws, so
 * an automation keeps going when a channel is down. `skipIfSeen` skips a repeat (the same id
 * already in the inbox) so a nightly check doesn't buzz every night for the same thing.
 */
export async function notify(env: Env, input: Omit<Notice, "at" | "read"> & { at?: number }, opts: { skipIfSeen?: boolean; report?: string[] } = {}): Promise<boolean> {
  if (env.IS_DEMO) return false;
  try {
    const draft = draftStub(env);
    const inbox = await getInbox(draft);
    if (opts.skipIfSeen && inbox.some((x) => x.id === input.id)) return false;
    const n: Notice = { ...input, at: input.at ?? Date.now() };
    await draft.kvPut(INBOX, addNotice(inbox, n), 0);
    const settings = (await getNotifySettings(draft))[n.kind];
    const key = parseVapidKey(env.VAPID_KEY);
    if (settings.push && key) {
      const subs = await getSubs(draft);
      const results = await Promise.all(subs.map((s) => sendPush(s, key, SITE, n.level === "problem" ? "high" : "normal")));
      opts.report?.push(...(results.length ? results.map((r) => r.detail) : ["no phone has notifications turned on"]));
      const gone = new Set(subs.filter((_, i) => results[i]!.result === "gone").map((s) => s.endpoint));
      if (gone.size) await draft.kvPut(SUBS, subs.filter((s) => !gone.has(s.endpoint)), 0);
    }
    if (settings.push && !key) opts.report?.push("phone notifications aren't set up on the server (VAPID_KEY)");
    if (settings.email && emailReady(env)) await sendEmail(env, n).catch((e) => console.error("notify email", e));
    return true;
  } catch (e) {
    console.error("notify", e);
    return false;
  }
}
