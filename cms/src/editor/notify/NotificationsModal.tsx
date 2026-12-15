import { useEffect, useState } from "react";
import { NOTICE_KINDS, NOTICE_LABEL, type Notice, type NotifySettings } from "../../model/notify";
import { api, type NotificationsReply } from "../api";
import { DEMO } from "../demo";
import { useCan } from "../team/role";
import { Button, Modal } from "../ui/kit";
import "./notify.css";

const when = (at: number) =>
  new Date(at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const toKey = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4)), (c) => c.charCodeAt(0));

/** This device's push subscription, if it has one (the editor's service worker holds it). */
async function currentSub(): Promise<PushSubscription | null> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return null;
  const reg = await navigator.serviceWorker.getRegistration("/admin/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/**
 * Notifications from the automations (AUTOMATIONS.md): the inbox, phone notifications for this
 * device, and which kinds go to phones and email. Managers and Owners.
 */
export function NotificationsModal({ onClose }: { onClose: () => void }) {
  const manager = useCan("promote");
  const [data, setData] = useState<NotificationsReply | null>(null);
  const [sub, setSub] = useState<PushSubscription | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [health, setHealth] = useState<string | null>(null);

  useEffect(() => {
    api.notifications().then(setData).catch((e: Error) => setNote(e.message));
    void currentSub().then(setSub);
  }, []);
  // Opening the inbox reads it.
  useEffect(() => {
    if (manager && data?.notices.some((n) => !n.read)) void api.readNotifications().catch(() => undefined);
  }, [manager, data]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setNote(null);
    try {
      await fn();
    } catch (e) {
      setNote(e instanceof Error ? e.message : "That didn't work.");
    } finally {
      setBusy(false);
    }
  };

  const turnOn = () =>
    run(async () => {
      if (!data?.pushKey) return;
      if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications are blocked for this site. Allow them in the browser's site settings, then try again.");
      const reg = await navigator.serviceWorker.getRegistration("/admin/");
      if (!reg) throw new Error("Install the editor as an app first (Share or ⋮ → Add to Home Screen), then turn this on from the app.");
      const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(data.pushKey) });
      const { devices } = await api.pushSubscribe(s.toJSON());
      setSub(s);
      setData({ ...data, devices });
    });
  const turnOff = () =>
    run(async () => {
      if (!sub || !data) return;
      const { devices } = await api.pushUnsubscribe(sub.endpoint);
      await sub.unsubscribe();
      setSub(null);
      setData({ ...data, devices });
    });
  const setChannel = (kind: (typeof NOTICE_KINDS)[number], ch: "push" | "email", on: boolean) =>
    run(async () => {
      if (!data?.settings) return;
      const next: NotifySettings = { ...data.settings, [kind]: { ...data.settings[kind], [ch]: on } };
      setData({ ...data, settings: next });
      await api.putNotifySettings(next);
    });

  const pushSupported = typeof window !== "undefined" && "PushManager" in window;

  return (
    <Modal title="Notifications" onClose={onClose} wide>
      <div className="ed-ntf">
        {DEMO || data?.demo ? <p className="ed-hint">Notifications from the automations go to the real team, so they're off in the demo.</p> : null}
        {!manager && !DEMO ? <p className="ed-hint">Managers and Owners get these. Ask an owner if you need them.</p> : null}
        {note ? <p className="ed-hint ed-ntf-warn" role="alert">{note}</p> : null}

        {manager && data && !data.demo ? (
          <section className="ed-ntf-setup">
            <div className="ed-ntf-row">
              <span>
                <b>On this phone or computer</b>
                <small>
                  {!data.pushKey
                    ? "Not set up on the server yet (BLOCKERS.md, phone notifications)."
                    : !pushSupported
                      ? "This browser can't receive notifications. On an iPhone, add the editor to the Home Screen and open it from there."
                      : sub
                        ? `On. ${data.devices.all} device${data.devices.all === 1 ? "" : "s"} in the team get them.`
                        : "Off. Alerts still collect in the list below."}
                </small>
              </span>
              <span className="ed-ntf-inline">
                {sub ? (
                  <>
                    <Button onClick={() => void run(async () => setNote(`Sent. ${(await api.testNotification()).report.join(" · ")}`))} disabled={busy}>Send a test</Button>
                    <Button onClick={() => void turnOff()} disabled={busy}>Turn off</Button>
                  </>
                ) : (
                  <Button variant="primary" onClick={() => void turnOn()} disabled={busy || !data.pushKey || !pushSupported}>Turn on</Button>
                )}
              </span>
            </div>
            <div className="ed-ntf-row">
              <span>
                <b>Email</b>
                <small>{data.email ? "On: alerts are emailed as set below." : "Not set up yet (BLOCKERS.md, email notifications)."}</small>
              </span>
            </div>
            <div className="ed-ntf-row">
              <span>
                <b>Site health</b>
                <small>{health ?? "Checked every night: pages, links out, deploys, ended campaigns."}</small>
              </span>
              <span className="ed-ntf-inline">
                <Button
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const r = await api.runHealth();
                      setHealth(r.problems.length ? `${r.problems.length} to look at: ${r.problems.slice(0, 3).join(" · ")}${r.problems.length > 3 ? " …" : ""}` : "All fine just now. Outside links are tried in batches, so a full check takes a few runs.");
                    })
                  }
                >
                  Check now
                </Button>
              </span>
            </div>
            <div className="ed-ntf-row">
              <span>
                <b>Weekly report</b>
                <small>Mondays at 08:00: visits, link-in-bio clicks, QR scans and saved contacts, against the week before.</small>
              </span>
              <span className="ed-ntf-inline">
                <Button disabled={busy} onClick={() =>
                    void run(async () => {
                      await api.sendReport();
                      setData({ ...data, notices: (await api.notifications()).notices });
                    })
                  }>
                  Send last week's now
                </Button>
              </span>
            </div>
            {data.settings ? (
              <div className="ed-ntf-kinds" role="table" aria-label="What goes where">
                <div className="ed-ntf-kind ed-ntf-th" role="row">
                  <span role="columnheader">Alert</span>
                  <span role="columnheader">Phone</span>
                  <span role="columnheader">Email</span>
                </div>
                {NOTICE_KINDS.map((k) => (
                  <div className="ed-ntf-kind" role="row" key={k}>
                    <span role="cell">{NOTICE_LABEL[k]}</span>
                    <span role="cell"><input type="checkbox" aria-label={`${NOTICE_LABEL[k]} on phones`} checked={data.settings![k].push} onChange={(e) => void setChannel(k, "push", e.target.checked)} /></span>
                    <span role="cell"><input type="checkbox" aria-label={`${NOTICE_LABEL[k]} by email`} checked={data.settings![k].email} onChange={(e) => void setChannel(k, "email", e.target.checked)} disabled={!data.email} /></span>
                  </div>
                ))}
              </div>
            ) : null}
          </section>
        ) : null}

        <section className="ed-ntf-list" aria-label="Recent">
          {!data ? <p className="ed-hint">Loading…</p> : data.notices.length === 0 ? <p className="ed-ntf-empty">Nothing yet. Releases, health checks, translations, events and the weekly report will show up here.</p> : data.notices.map((n) => <NoticeRow key={n.id} n={n} />)}
        </section>
      </div>
    </Modal>
  );
}

function NoticeRow({ n }: { n: Notice }) {
  const body = (
    <>
      <span className="ed-ntf-title">
        {n.level === "problem" ? <span className="ed-ntf-dot" aria-label="Needs a look" /> : null}
        {n.title}
      </span>
      {n.body ? <span className="ed-ntf-body">{n.body}</span> : null}
      <small>{when(n.at)}</small>
    </>
  );
  return n.url ? (
    <a className={`ed-ntf-item${n.read ? "" : " is-new"}`} href={n.url} target={n.url.startsWith("/admin") ? undefined : "_blank"} rel="noreferrer">
      {body}
    </a>
  ) : (
    <div className={`ed-ntf-item${n.read ? "" : " is-new"}`}>{body}</div>
  );
}
