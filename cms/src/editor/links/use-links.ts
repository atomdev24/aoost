import { useCallback, useEffect, useRef, useState } from "react";
import { validateLinks, type LinksDoc } from "../../model/links";
import { LinksError, linksApi, type LinksState } from "./links-api";

export type SaveState = { kind: "idle" } | { kind: "saving" } | { kind: "saved"; at: number } | { kind: "invalid"; message: string } | { kind: "error"; message: string };
export type PublishState = { kind: "idle" } | { kind: "publishing" } | { kind: "rebuilding"; commit: string } | { kind: "live"; at: number } | { kind: "error"; message: string };

const SAVE_AFTER_MS = 500;
/** While nobody types, look for someone else's changes this often (two people can have the page open). */
const REFRESH_MS = 20_000;

/**
 * The link-in-bio page being edited: loaded from the server, saved a moment after each change,
 * published on request. Someone else's newer save wins and is loaded with a note (never merged
 * silently into yours).
 */
export function useLinks() {
  const [state, setStateRaw] = useState<LinksState | null>(null);
  // The latest state, for callbacks (kept beside React's copy so updates have no side effects).
  const current = useRef<LinksState | null>(null);
  const setState = useCallback((next: LinksState | null | ((s: LinksState | null) => LinksState | null)) => {
    current.current = typeof next === "function" ? next(current.current) : next;
    setStateRaw(current.current);
  }, []);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>({ kind: "idle" });
  const [publish, setPublish] = useState<PublishState>({ kind: "idle" });
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<LinksDoc | null>(null);
  const version = useRef(0);
  const inFlight = useRef<Promise<unknown> | null>(null);

  const load = useCallback(async () => {
    try {
      const s = await linksApi.get();
      version.current = s.version;
      setState(s);
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Couldn't load the page.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const flush = useCallback(async (): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (inFlight.current) await inFlight.current.catch(() => undefined);
    const doc = pending.current;
    if (!doc) return true;
    pending.current = null;
    setSave({ kind: "saving" });
    const run = linksApi
      .put(doc, version.current)
      .then((r) => {
        version.current = r.version;
        setState((s) => (s ? { ...s, version: r.version, unpublished: r.unpublished } : s));
        setSave({ kind: "saved", at: Date.now() });
        return true;
      })
      .catch((e: unknown) => {
        if (e instanceof LinksError && e.status === 409 && e.body.doc) {
          version.current = e.body.version as number;
          setState((s) => (s ? { ...s, doc: e.body.doc as LinksDoc, version: version.current } : s));
          setNotice(e.message);
          setSave({ kind: "idle" });
          return false;
        }
        pending.current = pending.current ?? doc; // keep it for the next try
        setSave({ kind: "error", message: e instanceof Error ? e.message : "Couldn't save." });
        return false;
      });
    inFlight.current = run;
    const ok = await run;
    inFlight.current = null;
    return ok;
  }, []);

  /** Change the page: shown at once, saved a moment later (if it's valid). */
  const change = useCallback(
    (fn: (doc: LinksDoc) => LinksDoc) => {
      const s = current.current;
      if (!s) return;
      const doc = fn(s.doc);
      if (doc === s.doc) return;
      const valid = validateLinks(doc);
      if (!valid.ok) {
        setSave({ kind: "invalid", message: valid.issues[0]?.message ?? "Something doesn't fit." });
        pending.current = null;
      } else {
        pending.current = doc;
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => void flush(), SAVE_AFTER_MS);
      }
      setState({ ...s, doc, unpublished: true });
      setPublish((p) => (p.kind === "live" || p.kind === "error" ? { kind: "idle" } : p));
    },
    [flush, setState],
  );

  // Save before leaving, and pick up someone else's changes while idle.
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (!pending.current) return;
      void flush();
      e.preventDefault();
    };
    const refresh = () => {
      if (document.hidden || pending.current || inFlight.current) return;
      void linksApi
        .get()
        .then((s) => {
          if (s.version === version.current || pending.current) return;
          version.current = s.version;
          setState(s);
          if (s.savedBy) setNotice(`${s.savedBy} changed the page. You're seeing their latest version.`);
        })
        .catch(() => undefined);
    };
    addEventListener("beforeunload", leave);
    document.addEventListener("visibilitychange", refresh);
    const every = setInterval(refresh, REFRESH_MS);
    return () => {
      removeEventListener("beforeunload", leave);
      document.removeEventListener("visibilitychange", refresh);
      clearInterval(every);
    };
  }, [flush]);

  // Closing the editor saves what's waiting.
  useEffect(() => () => void (pending.current && flush()), [flush]);

  const doPublish = useCallback(async () => {
    setPublish({ kind: "publishing" });
    if (!(await flush()) || pending.current) {
      setPublish({ kind: "error", message: "Fix the change that couldn't be saved first." });
      return;
    }
    try {
      const r = await linksApi.publish();
      setState((s) => (s ? { ...s, unpublished: false, live: s.doc, publishedAt: Date.now() } : s));
      if (!r.commit) return setPublish({ kind: "live", at: Date.now() });
      setPublish({ kind: "rebuilding", commit: r.commit });
      // The site rebuilds in about a minute; follow it, then say it's live.
      const started = Date.now();
      for (;;) {
        await new Promise((res) => setTimeout(res, 5000));
        const { state: build } = await linksApi.buildState(r.commit).catch(() => ({ state: "unknown" as const }));
        if (build === "failure") return setPublish({ kind: "error", message: "The site's rebuild failed. Your links are saved; try publishing again in a minute." });
        if (build === "success" || (build === "unknown" && Date.now() - started > 25_000)) return setPublish({ kind: "live", at: Date.now() });
        if (Date.now() - started > 5 * 60_000) return setPublish({ kind: "live", at: Date.now() });
      }
    } catch (e) {
      setPublish({ kind: "error", message: e instanceof Error ? e.message : "Publishing failed." });
    }
  }, [flush]);

  const discard = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    pending.current = null;
    try {
      const r = await linksApi.discard();
      version.current = r.version;
      setState((s) => (s ? { ...s, doc: r.doc, version: r.version, unpublished: false } : s));
      setSave({ kind: "saved", at: Date.now() });
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Couldn't go back to the live page.");
    }
  }, []);

  return { state, loadError, save, publish, notice, clearNotice: () => setNotice(null), change, flush, doPublish, discard, reload: load };
}
