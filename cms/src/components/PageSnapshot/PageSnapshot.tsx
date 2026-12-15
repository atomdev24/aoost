import { z } from "zod";
import { defineComponent } from "../types";
import { css } from "./PageSnapshot.styles";
import { isSnapshotFile, snapshotByFile } from "./snapshots";

export const PageSnapshotContent = z.object({
  /** A file from static/snapshots, made with `npm run snapshot` (scripts/capture-snapshot.ts). */
  file: z.string(),
  caption: z.string().optional(),
  /** Let visitors scroll inside the frozen page (links and forms still do nothing). */
  scrollable: z.boolean().optional(),
});
export type PageSnapshotContent = z.infer<typeof PageSnapshotContent>;

/**
 * Page snapshot: a real page, frozen (rrweb-snapshot), shown scaled to the block's width. Its scripts
 * never run: the file has none, the frame is sandboxed with nothing allowed, and the Worker serves
 * /snapshots/ with a sandbox policy. The first piece of in-site product demos (Storylane replacement).
 */
export const PageSnapshot = defineComponent<PageSnapshotContent>({
  type: "PageSnapshot",
  label: "Page snapshot",
  category: "embed",
  schema: PageSnapshotContent,
  defaults: { content: { file: "" } },
  css,
  Render: ({ content, ctx }) => {
    const snap = isSnapshotFile(content.file) ? snapshotByFile(content.file) : null;
    if (!snap) return ctx.editing ? <div className="frame-empty">{content.file ? "That snapshot isn't in static/snapshots any more" : "Pick a snapshot. Make one with npm run snapshot (see scripts/capture-snapshot.ts)"}</div> : null;
    const vars = { "--snap-w": `${snap.width}px` } as React.CSSProperties;
    return (
      <figure className={`snap${content.scrollable ? " is-live" : ""}`}>
        <div className="snap-view" style={{ ...vars, aspectRatio: `${snap.width} / ${snap.height}` }}>
          <iframe src={snap.file} title={content.caption || snap.title} width={snap.width} height={snap.height} loading="lazy" sandbox="" tabIndex={content.scrollable ? 0 : -1} scrolling={content.scrollable ? "yes" : "no"} />
        </div>
        {content.caption ? <figcaption>{content.caption}</figcaption> : null}
      </figure>
    );
  },
});
