import { noteProblem } from "../problems";
import { useSyncExternalStore } from "react";
import type { Site } from "../../schema";
import { api, ApiError } from "../api";
import { flush, getState, setUnpublished, swapSite } from "../store";

/**
 * The publish flow, in the stages it really has:
 *   1. "github"     save the draft, then commit content/ to GitHub (POST /publish)
 *   2. "rebuilding" the deploy Action rebuilds the site (polled from GitHub)
 *   3. "live"       the rebuild finished; the button shows "Live" for ~3s
 * A failure stops at its step, opens the details sheet and offers Retry.
 */
export type Phase = "idle" | "github" | "rebuilding" | "live" | "error";
export type Step = "github" | "rebuild" | "live";
export type PublishState = {
  phase: Phase;
  /** The step that failed, and why (plain words). */
  failed: Step | null;
  error: string | null;
  /** A note under the steps ("Nothing new to publish", "GitHub didn't report the rebuild"). */
  note: string | null;
  sheet: boolean;
  /** What is live, to count and list the unpublished changes. */
  published: Site | null;
  /**
   * Right after a publish: what was live before it, so "Undo publish" can put it back for a few
   * seconds (UNDO_MS). `count` is how many changes went live, for the toast.
   */
  undo: { before: Site; until: number; count: number } | null;
  /**
   * How the publish ended, shown for a few seconds in a toast (NOTICE_MS), since the sheet that
   * holds `note` is closed by then: "Your changes are live", "Nothing new to publish".
   */
  notice: string | null;
};

/** How long "Undo publish" is offered after publishing. */
export const UNDO_MS = 10_000;
/** How long the end-of-publish toast stays. */
export const NOTICE_MS = 8000;

let state: PublishState = { phase: "idle", failed: null, error: null, note: null, sheet: false, published: null, undo: null, notice: null };
const listeners = new Set<() => void>();
const set = (patch: Partial<PublishState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
export const getPublish = () => state;
export function usePublish<T>(sel: (s: PublishState) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => sel(state),
  );
}
export const openSheet = () => set({ sheet: true });

let noticeTimer: ReturnType<typeof setTimeout> | undefined;
/** Say how the publish ended, in the toast, for NOTICE_MS. */
function announce(text: string) {
  clearTimeout(noticeTimer);
  set({ notice: text });
  noticeTimer = setTimeout(() => set({ notice: null }), NOTICE_MS);
}
export const dropNotice = () => {
  clearTimeout(noticeTimer);
  if (state.notice) set({ notice: null });
};
export const closeSheet = () => set({ sheet: false });

/** Load what is live (once, and again after each publish). */
export async function loadPublished() {
  try {
    const res = await fetch("/api/editor/published", { credentials: "same-origin" });
    if (res.ok) set({ published: ((await res.json()) as { site: Site }).site });
  } catch {
    /* the count just won't show */
  }
}

const POLL_MS = 4000;
const UNKNOWN_LIMIT = 6;
const POLL_LIMIT = 75;
const LIVE_MS = 3000;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function watchRebuild(sha: string) {
  let unknown = 0;
  for (let i = 0; i < POLL_LIMIT; i++) {
    await wait(POLL_MS);
    let s = "unknown";
    try {
      const res = await fetch(`/api/editor/publish/status?sha=${sha}`, { credentials: "same-origin" });
      if (res.ok) s = ((await res.json()) as { state: string }).state;
    } catch {
      /* treat as unknown */
    }
    if (s === "success") return finishLive(null);
    if (s === "failure") return set({ phase: "error", failed: "rebuild", error: "The site rebuild failed on GitHub. The content was saved; open the repository's Actions tab to see why, then retry.", sheet: true });
    if (s === "unknown" && ++unknown >= UNKNOWN_LIMIT) return finishLive("GitHub didn't report the rebuild. It usually takes about a minute.");
  }
  const note = "Still rebuilding after five minutes. Check the repository's Actions tab.";
  set({ phase: "idle", note });
  announce(note);
}

function finishLive(note: string | null) {
  set({ phase: "live", note });
  announce(note ? `Published. ${note}` : "Published. The live site is up to date.");
  setTimeout(() => getPublish().phase === "live" && set({ phase: "idle" }), LIVE_MS);
}

/** Push to production: publish exactly what is in staging (not the draft as it is now). */
export async function pushStaging() {
  if (state.phase === "github" || state.phase === "rebuilding") return;
  set({ phase: "github", failed: null, error: null, note: null });
  try {
    const result = await api.pushStaging();
    void loadPublished();
    if (!result.commit) {
      set({ phase: "idle", note: "Staging matched what is live: nothing new to push." });
      announce("Staging matched what is live: nothing new to push.");
      return;
    }
    set({ phase: "rebuilding" });
    void watchRebuild(result.commit);
  } catch (e) {
    set({ phase: "error", failed: "github", error: e instanceof ApiError || e instanceof Error ? e.message : "Pushing to production failed.", sheet: true });
    noteProblem("publish", `Push to production failed: ${e instanceof Error ? e.message : "unknown"}`);
  }
}

/** The name typed in the publish sheet for the next version ("Shadow over projects"); used once. */
let versionName = "";
export const setVersionName = (name: string) => {
  versionName = name.slice(0, 80);
};
export const getVersionName = () => versionName;

/** Publish the draft. `count` (changes going live) is only for the undo toast's wording. */
export async function publish(count = 0) {
  if (state.phase === "github" || state.phase === "rebuilding") return;
  dropNotice();
  set({ phase: "github", failed: null, error: null, note: null, undo: null });
  try {
    if (!(await flush())) throw new Error(`The draft couldn't be saved${getState().saveError ? `: ${getState().saveError}` : ""}.`);
    const site = getState().site;
    // What was live, so the publish can be undone for a few seconds.
    if (!state.published) await loadPublished();
    const before = state.published;
    const name = versionName.trim();
    // The history panel shows "Publish from the editor: <name>" as "Published <name>".
    const result = await api.publish(name ? `Publish from the editor: ${name}` : undefined);
    versionName = "";
    setUnpublished(false);
    set({ published: site, sheet: false });
    if (!result.commit) {
      set({ phase: "idle", note: "Nothing new to publish." });
      announce("Nothing new to publish: the live site already has these changes.");
      return;
    }
    if (before) set({ undo: { before, until: Date.now() + UNDO_MS, count } });
    set({ phase: "rebuilding" });
    void watchRebuild(result.commit);
  } catch (e) {
    set({ phase: "error", failed: "github", error: e instanceof ApiError || e instanceof Error ? e.message : "Publishing failed.", sheet: true });
    noteProblem("publish", `Publishing failed: ${e instanceof Error ? e.message : "unknown"}`);
  }
}

/**
 * Take a publish back while the toast offers it: publish what was live before it, then put the
 * person's edits back in the draft, unpublished, so nothing they did is lost. (The server publishes
 * the draft, so the draft holds the old version for the moment it takes to publish it.)
 */
export async function undoPublish(): Promise<boolean> {
  const u = state.undo;
  if (!u || Date.now() > u.until || state.phase === "github") return false;
  set({ undo: null, phase: "github", failed: null, error: null, note: null });
  const edits = getState().site;
  swapSite(u.before);
  try {
    if (!(await flush())) throw new Error("The draft couldn't be saved.");
    const result = await api.publish("Undo publish: back to the previous version");
    set({ published: u.before });
    swapSite(edits);
    await flush();
    if (!result.commit) {
      set({ phase: "idle", note: "The live site was already the previous version." });
      return true;
    }
    set({ phase: "rebuilding", note: "Putting the previous version back. Your changes are kept as a draft." });
    void watchRebuild(result.commit);
    return true;
  } catch (e) {
    swapSite(edits);
    set({ phase: "error", failed: "github", error: e instanceof ApiError || e instanceof Error ? `Undo didn't go through: ${e.message}` : "Undo didn't go through.", sheet: true });
    noteProblem("publish", `Undo publish failed: ${e instanceof Error ? e.message : "unknown"}`);
    return false;
  }
}

/** The toast offering Undo is done with (its time ran out, or it was closed). */
export const dropUndo = () => state.undo && set({ undo: null });
