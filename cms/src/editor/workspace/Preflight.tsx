import { useEffect, useMemo, useState } from "react";
import { publishChecks, type Check } from "../../model/checks";
import { languageName } from "../../model/i18n";
import { api } from "../api";
import { selectBlock } from "../board/bridge";
import { getState, setLang, setPage, useEditor } from "../store";
import { anchorOf, Popover, type Anchor } from "../ui/Popover";
import { openPageSettings } from "../ui/page-settings-open";
import { openPanel } from "./rail-store";

/**
 * Pre-flight: a number left of Preview counting what's worth checking before it goes live (model/
 * checks.ts); click it for the list, with Fix on each. It never stops a publish. Hidden when there
 * is nothing to check.
 */
type Stale = { pageId: string; nodeId: string; lang: string };

/** Translations whose main words changed since (the server's translation watch), every 5 minutes. */
function useStale(): [Stale[], (s: Stale[]) => void] {
  const [stale, setStale] = useState<Stale[]>([]);
  useEffect(() => {
    const load = () => void api.staleTranslations().then(setStale).catch(() => undefined);
    load();
    const t = setInterval(load, 5 * 60_000);
    return () => clearInterval(t);
  }, []);
  return [stale, setStale];
}

export function Preflight() {
  const site = useEditor((s) => s.site);
  const [at, setAt] = useState<Anchor | null>(null);
  const [stale, setStale] = useStale();
  const checks = useMemo(() => {
    const ids = new Set(site.pages.map((p) => p.id));
    const watched: Check[] = stale
      .filter((s) => ids.has(s.pageId))
      .map((s) => ({ id: `stale:${s.pageId}:${s.nodeId}:${s.lang}`, kind: "translate", level: "fix", text: `${languageName(s.lang)}: the main words changed after this was translated`, pageId: s.pageId, nodeId: s.nodeId, lang: s.lang }));
    return [...watched, ...publishChecks(site)].sort((a, b) => (a.level === b.level ? 0 : a.level === "fix" ? -1 : 1));
  }, [site, stale]);
  if (!checks.length) return null;
  const pages = new Map(site.pages.map((p) => [p.id, p.title]));
  const fix = (c: Check) => {
    setAt(null);
    if (getState().pageId !== c.pageId) setPage(c.pageId);
    if (c.lang) setLang(c.lang);
    if (c.kind === "address") {
      openPanel("theme");
      return;
    }
    if (c.kind === "seo" || c.kind === "campaign") {
      openPanel("pages");
      setTimeout(() => openPageSettings(c.pageId), 0);
      return;
    }
    if (c.nodeId) setTimeout(() => selectBlock(c.nodeId!), 60);
  };
  const toFix = checks.filter((c) => c.level === "fix").length;
  // The badge counts what's worth fixing (orange); with nothing to fix, the quieter checks (grey).
  // It used to count everything in orange, so 2 warnings and 9 missing descriptions read as 11 errors.
  const shown = toFix || checks.length;
  const ordered = [...checks].sort((a, b) => Number(b.level === "fix") - Number(a.level === "fix"));
  return (
    <>
      <button
        type="button"
        className={`ed-preflight${toFix ? "" : " is-soft"}`}
        aria-label={toFix ? `${toFix} to fix and ${checks.length - toFix} to check before publishing` : `${checks.length} ${checks.length === 1 ? "thing" : "things"} to check before publishing`}
        title="Pre-flight: things to check before publishing"
        aria-haspopup="dialog"
        aria-expanded={!!at}
        onClick={(e) => setAt(at ? null : anchorOf(e.currentTarget))}
      >
        {toFix ? <span aria-hidden="true">!</span> : null}
        {shown}
      </button>
      {at ? (
        <Popover anchor={at} onClose={() => setAt(null)} label="Pre-flight checks" width={340} className="ed-preflight-pop">
          <b>Pre-flight</b>
          <p className="ed-preflight-sub">Worth checking before it goes live. Nothing here stops you publishing.</p>
          <ul>
            {ordered.map((c) => (
              <li key={c.id} className={`is-${c.level}`}>
                <span>
                  {c.text}
                  <small>{pages.get(c.pageId)}</small>
                </span>
                {c.id.startsWith("stale:") ? (
                  <button type="button" title="The translation still fits: stop flagging it" onClick={() => void api.stillRight([{ pageId: c.pageId, nodeId: c.nodeId!, lang: c.lang! }]).then(setStale).catch(() => undefined)}>
                    Still right
                  </button>
                ) : null}
                <button type="button" onClick={() => fix(c)}>
                  Fix
                </button>
              </li>
            ))}
          </ul>
        </Popover>
      ) : null}
    </>
  );
}
