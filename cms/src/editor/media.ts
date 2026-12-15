
export { isCancelled } from "./uploads";

export type MediaItem = { key: string; url: string; name: string; kind: string; size: number; uploaded: string; width?: number; height?: number; variants: number[] };

/** The Worker's limit (worker/media.ts MAX_UPLOAD), checked before sending too. */
export const MAX_UPLOAD = 95 * 1024 * 1024;

/**
 * Upload one file, with progress and a Cancel button in the upload tray (media-upload.ts, loaded
 * on first use). A cancelled upload rejects with UploadCancelled (see isCancelled).
 */
export async function uploadFile(file: File): Promise<MediaItem> {
  // Load the module first, then upload outside the import: a cancelled or failed upload must not
  // look like a failed download of the editor's code (the load guard reloads the page for those).
  const m = await import("./media-upload");
  return m.uploadFile(file);
}

export async function listMedia(): Promise<MediaItem[]> {
  const res = await fetch("/api/editor/media", { credentials: "same-origin" });
  if (!res.ok) throw new Error(`Could not load the media library (${res.status}).`);
  return ((await res.json()) as { items: MediaItem[] }).items;
}

/** Make resized copies for pictures that have none (media-upload.ts), loaded on first use. */
export async function fillMissingSizes(items: MediaItem[]): Promise<MediaItem[]> {
  const m = await import("./media-upload");
  return m.fillMissingSizes(items);
}

export async function deleteMedia(key: string): Promise<void> {
  const res = await fetch(`/api/editor/media?key=${encodeURIComponent(key)}`, { method: "DELETE", credentials: "same-origin" });
  if (!res.ok) throw new Error(`Could not delete (${res.status}).`);
}

/** The real pictures shown in the demo editor's library (picked here, in the real editor). */
export async function demoPicks(): Promise<string[]> {
  const res = await fetch("/api/editor/media/demo", { credentials: "same-origin" });
  return res.ok ? ((await res.json()) as { keys: string[] }).keys : [];
}
export async function setDemoPick(key: string, on: boolean): Promise<string[]> {
  const res = await fetch("/api/editor/media/demo", { method: "PUT", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, on }) });
  const data = (await res.json().catch(() => ({}))) as { keys?: string[]; error?: string };
  if (!res.ok || !data.keys) throw new Error(data.error ?? `Couldn't change the demo's pictures (${res.status}).`);
  return data.keys;
}

export const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/** Where to download a library item from: always the original file, saved under its uploaded name. */
export const downloadUrl = (item: Pick<MediaItem, "url">) => `${item.url.split(/[?#]/)[0]}?download`;

/** Save a library item to this device (the browser's usual download). */
export function downloadMedia(item: Pick<MediaItem, "url" | "name">): void {
  const a = document.createElement("a");
  a.href = downloadUrl(item);
  a.download = item.name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
