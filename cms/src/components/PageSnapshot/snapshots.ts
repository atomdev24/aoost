import list from "../../../static/snapshots/index.json";

/** A page frozen by `npm run snapshot` (scripts/capture-snapshot.ts), served from /snapshots/. */
export type SnapshotEntry = { name: string; file: string; title: string; width: number; height: number; captured: string };

export const SNAPSHOTS = list as SnapshotEntry[];
export const snapshotByFile = (file: string) => SNAPSHOTS.find((s) => s.file === file) ?? null;

/** Only our own snapshot files: "/snapshots/<name>" (static/snapshots/<name>.html, served without the .html). */
export const isSnapshotFile = (file: string) => /^\/snapshots\/[a-z0-9-]{2,60}$/.test(file);

/**
 * What the capture keeps: rrweb-snapshot already leaves scripts out (as <noscript>); this also drops
 * inline event handlers, javascript: links and <base>, so the file can't run code even outside the
 * block's sandbox. The Worker serves /snapshots/ with a sandbox policy too.
 */
export function cleanSnapshotHtml(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, "")
    .replace(/<base\b[^>]*>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src|action)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"');
}
