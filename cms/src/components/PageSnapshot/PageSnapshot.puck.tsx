import type { Fields } from "@puckeditor/core";
import type { PageSnapshotContent } from "./PageSnapshot";
import { SNAPSHOTS } from "./snapshots";

export const fields: Fields<PageSnapshotContent> = {
  file: {
    type: "select",
    label: "Snapshot",
    options: [{ label: SNAPSHOTS.length ? "Pick a snapshot…" : "None yet: run npm run snapshot", value: "" }, ...SNAPSHOTS.map((s) => ({ label: `${s.title} (${s.captured})`, value: s.file }))],
  },
  caption: { type: "text", label: "Caption (also what screen readers say)" },
  scrollable: {
    type: "radio",
    label: "Scrolling",
    options: [
      { label: "Still picture", value: false },
      { label: "Visitors can scroll it", value: true },
    ],
  },
};
