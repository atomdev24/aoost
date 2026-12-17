import type { LinksDoc } from "../../model/links";
import type { Role } from "../../model/roles";

/** What the server knows about a document published on its own (worker/separate-doc.ts). */
export type DocState<D> = {
  doc: D;
  version: number;
  live: D | null;
  unpublished: boolean;
  publishedAt: number | null;
  publishedBy: string | null;
  savedAt: number | null;
  savedBy: string | null;
  role: Role;
  who: string;
};
/** The link-in-bio page (worker/links.ts). */
export type LinksState = DocState<LinksDoc>;

export class LinksError extends Error {
  constructor(
    message: string,
    public status: number,
    public body: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/editor${path}`, { credentials: "same-origin", ...init, headers: init?.body ? { "Content-Type": "application/json" } : undefined });
  if (res.status === 401) {
    location.href = "/admin/login";
    throw new LinksError("Signed out.", 401);
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || data.ok === false) throw new LinksError(typeof data.error === "string" ? data.error : `Something went wrong (${res.status}).`, res.status, data);
  return data as T;
}

export type DocApi<D> = {
  get: () => Promise<DocState<D>>;
  put: (doc: D, version: number) => Promise<{ version: number; unpublished: boolean }>;
  publish: () => Promise<{ commit: string | null }>;
  discard: () => Promise<{ doc: D; version: number }>;
  buildState: (sha: string) => Promise<{ state: "queued" | "running" | "success" | "failure" | "unknown" }>;
};

/** The editor API's routes for one kind of separate document: /links, /cards or /signature. */
export function docApi<D>(kind: "links" | "cards" | "signature" | "shapes" | "poses"): DocApi<D> {
  return {
    get: () => call<DocState<D>>(`/${kind}`),
    put: (doc, version) => call<{ version: number; unpublished: boolean }>(`/${kind}`, { method: "PUT", body: JSON.stringify({ doc, version }) }),
    publish: () => call<{ commit: string | null }>(`/${kind}/publish`, { method: "POST" }),
    discard: () => call<{ doc: D; version: number }>(`/${kind}/discard`, { method: "POST" }),
    buildState: (sha) => call<{ state: "queued" | "running" | "success" | "failure" | "unknown" }>(`/publish/status?sha=${encodeURIComponent(sha)}`),
  };
}

export const linksApi = docApi<LinksDoc>("links");
