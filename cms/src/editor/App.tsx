import { lazy, Suspense, useEffect, useState } from "react";
import "../components/registry";
import { api } from "./api";
import { Editor } from "./Editor";
import { capturePreview } from "./screenshot";
import { noteVersion, onServerMessage, startSync } from "./socket";
import { startProblemLog } from "./problems";
import { flush, getState, initStore, setOnSaved, subscribe } from "./store";
import { loadPack, loadPacksFor, sitePacks, warmOtherPacks, watchPacks } from "./packs";
import { startSyncNotices } from "./workspace/sync";

/** The phone quick editor (?quick) is its own screen: it loads only when asked for. */
const QuickEdit = lazy(() => import("./QuickEdit").then((m) => ({ default: m.QuickEdit })));

/**
 * Phones get the full editor too (adapted for touch). The older quick-edit
 * form is still there at /admin/?quick for a plain list of fields.
 */
const quick = new URLSearchParams(location.search).has("quick");

/** /admin/links: the link-in-bio editor on its own (no site draft needed, so it starts first). */
const LinksApp = lazy(() => import("./links/LinksApp").then((m) => ({ default: m.LinksApp })));
const linksOnly = /^\/admin\/links\/?$/.test(location.pathname);
/** /admin/cards: the staff cards editor on its own (EDITOR-STAFF-CARDS.md). */
const CardsApp = lazy(() => import("./cards/CardsApp").then((m) => ({ default: m.CardsApp })));
const cardsOnly = /^\/admin\/cards\/?$/.test(location.pathname);
/** /admin/signature: the email signature banner on its own (EDITOR-SIGNATURE-BANNER.md). */
const SignatureApp = lazy(() => import("./signature/SignatureApp").then((m) => ({ default: m.SignatureApp })));
const signatureOnly = /^\/admin\/signature\/?$/.test(location.pathname);
/** /admin/shapes: the shape studio on its own (EDITOR-SHAPES.md). */
const ShapesApp = lazy(() => import("./shapes/ShapesApp").then((m) => ({ default: m.ShapesApp })));
const shapesOnly = /^\/admin\/(shapes|pose)\/?$/.test(location.pathname);

// The open site's block pack downloads alongside the draft, not after it (src/editor/packs.ts).
if (!linksOnly && !cardsOnly && !shapesOnly) for (const id of sitePacks()) void loadPack(id).catch(() => undefined);

export function App() {
  if (linksOnly)
    return (
      <Suspense fallback={<div className="ed-splash">Loading…</div>}>
        <LinksApp />
      </Suspense>
    );
  if (cardsOnly)
    return (
      <Suspense fallback={<div className="ed-splash">Loading…</div>}>
        <CardsApp />
      </Suspense>
    );
  if (signatureOnly)
    return (
      <Suspense fallback={<div className="ed-splash">Loading…</div>}>
        <SignatureApp />
      </Suspense>
    );
  if (shapesOnly)
    return (
      <Suspense fallback={<div className="ed-splash">Loading…</div>}>
        <ShapesApp />
      </Suspense>
    );
  return <SiteEditor />;
}

function SiteEditor() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.site(), api.state()])
      .then(([{ site }, state]) => loadPacksFor(site).then(() => [site, state] as const))
      .then(([site, state]) => {
        performance.mark("aoost:draft");
        initStore(site, state.dirty);
        setOnSaved(noteVersion);
        startSync();
        startProblemLog();
        watchPacks(subscribe, () => getState().site);
        warmOtherPacks();
        // aoostDiag in the console, for Claude and bug reports (EDITOR-DIAGNOSTICS.md); loaded after the editor.
        void import("./diag/diag").then((m) => m.exposeDiag());
        startSyncNotices(state.sync);
        // Claude asked to see a page: capture the draft preview here and send it back.
        onServerMessage((msg) => {
          if (msg.type !== "screenshot-request") return;
          const page = getState().site.pages.find((p) => p.id === msg.pageId);
          void flush()
            .then(() => (page ? capturePreview(page.slug, msg.breakpoint) : Promise.reject(new Error("no such page"))))
            .then((png) => fetch("/api/editor/screenshot", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestId: msg.requestId, png }) }))
            .catch((e) => fetch("/api/editor/screenshot", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestId: msg.requestId, png: null, error: String(e) }) }));
        });
        setReady(true);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <div className="ed-splash">Could not load the draft: {error}</div>;
  if (!ready) return <div className="ed-splash">Loading the draft…</div>;
  return quick ? (
    <Suspense fallback={<div className="ed-splash">Loading…</div>}>
      <QuickEdit />
    </Suspense>
  ) : (
    <Editor />
  );
}
