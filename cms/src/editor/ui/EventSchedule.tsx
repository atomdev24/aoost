import { useState } from "react";
import { featureInLinks } from "../../model/events";
import type { LinksDoc } from "../../model/links";
import type { Page } from "../../schema";
import { DEMO } from "../demo";
import { docApi } from "../links/links-api";
import { useEditor } from "../store";
import { Button, Select } from "./kit";

/**
 * A campaign page's schedule (AUTOMATIONS.md, piece 4): when it goes live, when it comes down,
 * where visitors go after, and putting it first in the link in bio while it runs. The Worker
 * applies the days to the live site by itself; nothing needs publishing on the day.
 */
export function EventSchedule({ page, patch }: { page: Page; patch: (fields: Partial<Page>, label: string) => void }) {
  const pages = useEditor((s) => s.site.pages);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const targets = pages.filter((p) => p.id !== page.id && p.status !== "draft" && !p.variantOf);

  const feature = async () => {
    setBusy(true);
    setNote(null);
    try {
      const api = docApi<LinksDoc>("links");
      const state = await api.get();
      await api.put(featureInLinks(state.doc, page), state.version);
      setNote(`Added to the top of the link in bio${page.publishAt ? ` from ${page.publishAt}` : ""}${page.unpublishAt ? ` until ${page.unpublishAt}` : ""}. Publish it from Links when you're happy.`);
    } catch (e) {
      setNote(e instanceof Error ? e.message : "That didn't work.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <label className="ed-field">
        <span className="ed-field-label">Goes live on</span>
        <input type="date" className="ed-input" value={page.publishAt ?? ""} max={page.unpublishAt} onChange={(e) => patch({ publishAt: e.target.value || undefined }, "Set the go-live day")} />
        <span className="ed-hint">
          {page.publishAt ? "Before this day the link shows the \"not found\" page. Publish it any time before." : "Leave empty to have it live as soon as it's published. For a trade show, a week before it starts."}
        </span>
      </label>
      <label className="ed-field">
        <span className="ed-field-label">Take it down after</span>
        <input type="date" className="ed-input" value={page.unpublishAt ?? ""} min={page.publishAt} onChange={(e) => patch({ unpublishAt: e.target.value || undefined }, "Set the campaign end date")} />
        <span className="ed-hint">{page.unpublishAt ? (page.afterEnd ? `From the day after, visitors go to ${page.afterEnd}.` : `From the day after, the link shows the "not found" page.`) : "Leave empty to keep it up."}</span>
      </label>
      {page.unpublishAt ? (
        <label className="ed-field">
          <span className="ed-field-label">After it ends, send visitors to</span>
          <Select<string>
            value={page.afterEnd ?? ""}
            options={[{ value: "", label: "Nowhere (\"not found\")" }, ...targets.map((p) => ({ value: p.slug, label: `${p.title} (${p.slug})` }))]}
            onChange={(v) => patch({ afterEnd: v || undefined }, "Set where visitors go after the event")}
          />
          <span className="ed-hint">Printed QR codes and old emails keep working: pick a thank-you or product page.</span>
        </label>
      ) : null}
      {DEMO ? null : (
        <div className="ed-field">
          <span className="ed-field-label">Link in bio</span>
          <Button onClick={() => void feature()} disabled={busy}>
            Feature it while it runs
          </Button>
          <span className="ed-hint">{note ?? "Puts this page first in the link in bio from the day it goes live to the day it ends."}</span>
        </div>
      )}
    </>
  );
}
