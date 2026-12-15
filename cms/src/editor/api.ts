import type { Release } from "../model/release";
import type { DemoSettings } from "../model/demo-settings";
import type { Role, Team } from "../model/roles";
import type { Op } from "../model/ops";
import type { SyncInfo } from "../model/protocol";
import type { Issue, Site } from "../schema";
import type { RefItem } from "../model/refs";

/** The name this person comments under (comments/author.ts), so edits noted in a comment thread say who. */
const authorName = (): string | undefined => {
  try {
    const a = JSON.parse(localStorage.getItem("ed-comment-author") ?? "null") as { name?: string } | null;
    return a?.name?.slice(0, 40) || undefined;
  } catch {
    return undefined;
  }
};
import { noteProblem } from "./problems";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public issues?: Issue[],
  ) {
    super(message);
  }
}

/** Requests index.html started before the script arrived (the draft): used once, by the first matching GET. */
function early(path: string, init?: RequestInit): Promise<Response> | null {
  const pre = (window as { __aoostPre?: Record<string, Promise<Response>> }).__aoostPre;
  if (init || !pre?.[path]) return null;
  const res = pre[path]!;
  delete pre[path];
  return res;
}

/** Visitor numbers kept by the server (worker/insights.ts). */
export type InsightsReply = { project: string | null; token: boolean; last: { at: number; error?: string } | null; days: import("../model/insights").InsightsDay[]; demo?: boolean };

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = (await early(path, init)) ?? await fetch(path, { credentials: "same-origin", ...init, headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
  } catch (e) {
    noteProblem("request", `${init?.method ?? "GET"} ${path.split("?")[0]} didn't reach the server`, e instanceof Error ? e.message : undefined);
    throw e;
  }
  if (res.status === 401) {
    location.href = "/admin/login";
    throw new ApiError("Signed out.", 401);
  }
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; issues?: Issue[] } & T;
  if (!res.ok || data.ok === false) noteProblem("request", `${init?.method ?? "GET"} ${path.split("?")[0]} failed (${res.status}): ${data.error ?? "no message"}`, data.issues ? JSON.stringify(data.issues).slice(0, 2000) : undefined);
  if (!res.ok || data.ok === false) throw new ApiError(data.error ?? `Request failed (${res.status}).`, res.status, data.issues);
  return data;
}

/** The automations' inbox and how it reaches people (worker/notify.ts). */
export type NotificationsReply = {
  notices: import("../model/notify").Notice[];
  settings: import("../model/notify").NotifySettings | null;
  pushKey: string | null;
  email: boolean;
  devices: { all: number; mine: number };
  demo?: boolean;
};

/** One published version (a commit that changed content/). */
export type Version = { sha: string; at: string; message: string; who: string | null };

/** What is in staging and its share link. */
export type StagingInfo = { at: number; label: string; by: string; url: string };
type StagingPath = Omit<StagingInfo, "url"> & { path: string };
const withUrl = ({ path, ...rest }: StagingPath): StagingInfo => ({ ...rest, url: location.origin + path });

export type DraftState = { version: number; dirty: boolean; editors: number; sync?: SyncInfo };

export const api = {
  site: () => call<{ site: Site; version: number }>("/api/editor/site"),
  state: () => call<DraftState>("/api/editor/state"),
  ops: (ops: Op[], clientId: string, summary?: string) => call<{ version: number }>("/api/editor/ops", { method: "POST", body: JSON.stringify({ ops, clientId, summary, author: authorName() }) }),
  reset: () => call<{ version: number }>("/api/editor/reset", { method: "POST" }),
  publish: (message?: string) => call<{ commit: string | null; url: string | null; changed: string[] }>("/api/editor/publish", { method: "POST", body: JSON.stringify({ message }) }),
  resolveConflict: (id: string, choice: "live" | "mine") => call<{ version: number }>("/api/editor/conflict", { method: "POST", body: JSON.stringify({ id, choice }) }),
  keepDraft: () => call("/api/editor/sync/keep", { method: "POST" }),
  claude: () => call<{ connected: boolean; seenAt: number | null }>("/api/editor/claude"),
  staging: () => call<{ staging: StagingPath | null }>("/api/editor/staging").then((r) => (r.staging ? withUrl(r.staging) : null)),
  sendToStaging: (label: string) => call<{ staging: StagingPath }>("/api/editor/staging", { method: "POST", body: JSON.stringify({ label }) }).then((r) => withUrl(r.staging)),
  clearStaging: () => call("/api/editor/staging", { method: "DELETE" }),
  pushStaging: (message?: string) => call<{ commit: string | null; url: string | null; changed: string[] }>("/api/editor/staging/push", { method: "POST", body: JSON.stringify({ message }) }),
  me: () => call<{ who: string; via: string; role: Role }>("/api/editor/me"),
  team: () => call<{ team: Team; owners: string[]; signIn: "access" | "password" }>("/api/editor/team"),
  release: () => call<{ release: Release | null }>("/api/editor/release").then((r) => r.release),
  scheduleRelease: (body: { label: string; goLiveAt: number; endAt?: number }) => call<{ release: Release }>("/api/editor/release", { method: "PUT", body: JSON.stringify(body) }).then((r) => r.release),
  cancelRelease: () => call<{ release: Release | null }>("/api/editor/release", { method: "DELETE" }).then((r) => r.release),
  undoRelease: () => call<{ release: Release }>("/api/editor/release/undo", { method: "POST" }).then((r) => r.release),
  demoSettings: () => call<{ settings: DemoSettings }>("/api/editor/demo/settings"),
  putDemoSettings: (settings: DemoSettings) => call<{ settings: DemoSettings }>("/api/editor/demo/settings", { method: "PUT", body: JSON.stringify(settings) }),
  insights: (days = 30) => call<InsightsReply>(`/api/editor/insights?days=${days}`),
  fetchInsights: () => call<InsightsReply & { error?: string }>("/api/editor/insights/fetch", { method: "POST" }),
  putInsightsProject: (project: string | null) => call<{ project: string | null }>("/api/editor/insights/project", { method: "PUT", body: JSON.stringify({ project }) }),
  notifications: () => call<NotificationsReply>("/api/editor/notifications"),
  readNotifications: (ids?: string[]) => call<{ notices: NotificationsReply["notices"] }>("/api/editor/notifications/read", { method: "POST", body: JSON.stringify({ ids }) }),
  putNotifySettings: (settings: NonNullable<NotificationsReply["settings"]>) => call<{ settings: NonNullable<NotificationsReply["settings"]> }>("/api/editor/notifications/settings", { method: "PUT", body: JSON.stringify(settings) }),
  driveConfig: () => call<{ drive: import("./drive").DriveConfig | null }>("/api/editor/google").then((r) => r.drive),
  sendReport: () => call<{ report: { title: string; body: string } }>("/api/editor/report/send", { method: "POST" }),
  runHealth: () => call<{ problems: string[] }>("/api/editor/health/run", { method: "POST" }),
  staleTranslations: () => call<{ stale: { pageId: string; nodeId: string; lang: string; at: number }[] }>("/api/editor/translations/stale").then((r) => r.stale),
  stillRight: (items: { pageId: string; nodeId: string; lang: string }[]) => call<{ stale: { pageId: string; nodeId: string; lang: string; at: number }[] }>("/api/editor/translations/still-right", { method: "POST", body: JSON.stringify({ items }) }).then((r) => r.stale),
  testNotification: () => call<{ report: string[] }>("/api/editor/notifications/test", { method: "POST" }),
  pushSubscribe: (sub: PushSubscriptionJSON) => call<{ devices: NotificationsReply["devices"] }>("/api/editor/push/subscription", { method: "PUT", body: JSON.stringify(sub) }),
  pushUnsubscribe: (endpoint: string) => call<{ devices: NotificationsReply["devices"] }>("/api/editor/push/subscription", { method: "DELETE", body: JSON.stringify({ endpoint }) }),
  resetDemo: () => call<{ ok: boolean }>("/api/editor/demo/reset-now", { method: "POST" }),
  putTeam: (team: Team) => call<{ team: Team }>("/api/editor/team", { method: "PUT", body: JSON.stringify({ team }) }),
  history: () => call<{ versions: Version[]; unavailable?: string }>("/api/editor/history"),
  version: (sha: string) => call<{ site: Site }>(`/api/editor/history/version?sha=${encodeURIComponent(sha)}`),
  logout: () => call("/api/logout", { method: "POST" }),
  refs: (page: string) => call<{ items: RefItem[] }>(`/api/editor/refs?page=${encodeURIComponent(page)}`),
  putRefs: (page: string, items: RefItem[]) => call<{ items: RefItem[] }>("/api/editor/refs", { method: "PUT", body: JSON.stringify({ page, items }) }),
};
